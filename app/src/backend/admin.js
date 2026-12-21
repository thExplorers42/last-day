// The Last Day settings page (Jira admins only): which requests to watch, the Done check, run time.
import { getConfig, updateConfig, recentPlans } from './store.js';
import { getUser, isJiraAdmin } from './people.js';
import { jira, route, qs, mapLimit } from './api.js';
import { isValidTime, formatDay, formatWhenWithZone } from '../engine/schedule.js';
import { STATE, STATE_LABEL, STATE_APPEARANCE, overview } from '../engine/model.js';

const OFFBOARDING = /offboard|leaver|leaving|departure|depart|terminat|separation|exit/i;
const NOT_OFFBOARDING = /interview|survey|onboard/i;
const VALIDATOR_KEY = 'handover-done-check';
const RULE_KEY = 'forge:expression-validator';
const NOT_DONE = /cancel|declin|reject|withdr|won'?t/i;

async function requireAdmin(accountId) {
  if (!(await isJiraAdmin(accountId))) throw new Error('Only Jira admins can change Last Day settings.');
  const u = await getUser(accountId);
  return { accountId, name: (u && u.name) || 'A Jira admin' };
}

/** Offboarding-like request types in every service desk. */
async function findRequestTypes() {
  const desks = [];
  let start = 0;
  for (;;) {
    const r = await jira('GET', route`/rest/servicedeskapi/servicedesk?${qs({ start, limit: 50 })}`);
    desks.push(...(r.values || []));
    if (r.isLastPage || !(r.values || []).length || desks.length >= 200) break;
    start += r.values.length;
  }
  const out = [];
  await mapLimit(desks, 5, async (d) => {
    const r = await jira('GET', route`/rest/servicedeskapi/servicedesk/${d.id}/requesttype?${qs({ limit: 100 })}`).catch(() => ({ values: [] }));
    for (const t of r.values || []) {
      if (!OFFBOARDING.test(t.name) || NOT_OFFBOARDING.test(t.name)) continue;
      out.push({ serviceDeskId: String(d.id), projectId: String(d.projectId), projectKey: d.projectKey, projectName: d.projectName, requestTypeId: String(t.id), name: t.name, issueTypeId: String(t.issueTypeId) });
    }
  });
  return out.sort((a, b) => a.projectName.localeCompare(b.projectName) || a.name.localeCompare(b.name));
}

/* ------------------------------------------------------------ Done check -- */

/** The workflow a request type's work items use. */
async function workflowFor(projectId, issueTypeId) {
  const r = await jira('GET', route`/rest/api/3/workflowscheme/project?${qs({ projectId })}`);
  const scheme = r.values && r.values[0] && r.values[0].workflowScheme;
  if (!scheme) return null;
  const name = (scheme.issueTypeMappings && scheme.issueTypeMappings[issueTypeId]) || scheme.defaultWorkflow;
  if (!name) return null;
  const wf = await jira('POST', route`/rest/api/3/workflows?${qs({ expand: 'workflows.usages,statuses.usages' })}`, { workflowNames: [name] });
  const workflow = wf.workflows && wf.workflows[0];
  return workflow ? { workflow, statuses: wf.statuses || [] } : null;
}

const isOurs = (v) => v && v.ruleKey === RULE_KEY && String((v.parameters && v.parameters.key) || '').endsWith(`/static/${VALIDATOR_KEY}`);
// The rule id names the app's environment. A Done check from another environment or an earlier install is "stale":
// Jira can no longer find it and refuses every transition it sits on, so the admin page offers to repair it.
const isCurrent = (v, ruleId) => isOurs(v) && (!ruleId || v.parameters.key === ruleId);
const isStale = (v, ruleId) => isOurs(v) && Boolean(ruleId) && v.parameters.key !== ruleId;

/** This installation's id for the Done check rule in a workflow, or null if Jira does not offer it yet. */
async function currentRuleId(workflowId) {
  const caps = await jira('GET', route`/rest/api/3/workflows/capabilities?${qs({ workflowId })}`);
  const rule = (caps.forgeRules || []).find((r) => String(r.id).endsWith(`/static/${VALIDATOR_KEY}`));
  return rule ? rule.id : null;
}

/** Transitions that finish the request successfully (into a done status that is not canceled/declined). */
function doneTransitions({ workflow, statuses }) {
  const byRef = new Map(statuses.map((s) => [s.statusReference || s.id, s]));
  return (workflow.transitions || []).filter((t) => {
    const s = byRef.get(t.toStatusReference);
    return s && s.statusCategory === 'DONE' && !NOT_DONE.test(s.name) && !NOT_DONE.test(t.name) && t.type !== 'INITIAL';
  });
}

async function doneCheckStatus(w) {
  try {
    const found = await workflowFor(w.projectId, w.issueTypeId);
    if (!found) return { state: 'unknown', text: 'Workflow not found' };
    const ruleId = await currentRuleId(found.workflow.id).catch(() => null);
    const ts = doneTransitions(found);
    const stale = (found.workflow.transitions || []).some((t) => (t.validators || []).some((v) => isStale(v, ruleId)));
    const missing = ts.filter((t) => !(t.validators || []).some((v) => isCurrent(v, ruleId)));
    return {
      state: stale ? 'stale' : !ts.length ? 'none' : missing.length ? 'missing' : 'on',
      workflowName: found.workflow.name,
      editable: found.workflow.isEditable !== false,
      transitions: ts.map((t) => ({ id: t.id, name: t.name, on: (t.validators || []).some((v) => isCurrent(v, ruleId)) })),
    };
  } catch (e) {
    return { state: 'unknown', text: e.message.slice(0, 160) };
  }
}

/** Write new validators to a workflow: Jira checks the change first, then applies it. */
async function updateValidators({ workflow, statuses }, validatorsFor) {
  const payloadBody = {
    statuses: statuses.map((s) => ({ id: s.id, name: s.name, statusReference: s.statusReference, statusCategory: s.statusCategory, description: s.description || '' })),
    workflows: [
      {
        id: workflow.id,
        version: workflow.version,
        description: workflow.description || '',
        startPointLayout: workflow.startPointLayout,
        statuses: workflow.statuses,
        transitions: workflow.transitions.map((t) => ({ ...t, validators: validatorsFor(t) })),
      },
    ],
  };
  const check = await jira('POST', route`/rest/api/3/workflows/update/validation`, { payload: payloadBody });
  const errors = ((check && check.errors) || []).filter((e) => e.level === 'ERROR' || !e.level);
  if (errors.length) throw new Error(`Jira would not accept the change: ${errors.map((e) => e.message).join(' ').slice(0, 300)}`);
  await jira('POST', route`/rest/api/3/workflows/update`, payloadBody);
}

/** Add Last Day's Done check to the transitions that complete a watched request. */
export async function addDoneCheck({ accountId, payload }) {
  await requireAdmin(accountId);
  const cfg = await getConfig();
  const w = cfg.watched.find((x) => x.requestTypeId === String(payload.requestTypeId) && x.projectId === String(payload.projectId));
  if (!w) throw new Error('Watch this request type first.');
  const found = await workflowFor(w.projectId, w.issueTypeId);
  if (!found) throw new Error('Could not find the workflow for this request type.');
  const ruleId = await currentRuleId(found.workflow.id);
  if (!ruleId) throw new Error('Jira does not offer Last Day\'s Done check for this workflow yet. Try again in a minute.');
  // Add it where it is missing, and replace any stale copy left by another environment or an earlier install.
  const targets = new Set(doneTransitions(found).filter((t) => !(t.validators || []).some((v) => isCurrent(v, ruleId))).map((t) => t.id));
  const stale = (found.workflow.transitions || []).some((t) => (t.validators || []).some((v) => isStale(v, ruleId)));
  if (!targets.size && !stale) return adminStatus({ accountId });
  await updateValidators(found, (t) => {
    const keep = (t.validators || []).filter((v) => !isStale(v, ruleId));
    return targets.has(t.id) ? [...keep, { ruleKey: RULE_KEY, parameters: { key: ruleId } }] : keep;
  });
  return adminStatus({ accountId });
}

/** Take Last Day's Done check off every transition of a request type's workflow. Returns whether it was there. */
async function takeOffDoneCheck(t) {
  const found = await workflowFor(t.projectId, t.issueTypeId);
  if (!found || !(found.workflow.transitions || []).some((x) => (x.validators || []).some(isOurs))) return false;
  await updateValidators(found, (x) => (x.validators || []).filter((v) => !isOurs(v)));
  return true;
}

export async function removeDoneCheck({ accountId, payload }) {
  await requireAdmin(accountId);
  const t = (await findRequestTypes()).find((x) => x.requestTypeId === String(payload.requestTypeId) && x.projectId === String(payload.projectId));
  if (!t) throw new Error('That request type was not found.');
  await takeOffDoneCheck(t);
  return adminStatus({ accountId });
}

/* ------------------------------------------------------------- resolvers -- */

export async function adminStatus({ accountId }) {
  await requireAdmin(accountId);
  const cfg = await getConfig();
  const types = await findRequestTypes();
  const watchedKey = (w) => `${w.projectId}:${w.requestTypeId}`;
  const watched = new Set(cfg.watched.map(watchedKey));
  // Unwatched types are checked too, so a Done check left behind (for example by an earlier install) can be removed here.
  const rows = await mapLimit(types, 3, async (t) => ({ ...t, watched: watched.has(watchedKey(t)), doneCheck: await doneCheckStatus(t) }));
  const all = await recentPlans();
  const recent = all.map((r) => ({ ...r, runText: r.state === STATE.scheduled && r.runAt ? formatWhenWithZone(r.runAt, 'UTC') : null, lastDayText: r.lastDay ? formatDay(r.lastDay) : null, stateLabel: STATE_LABEL[r.state] || r.state, appearance: STATE_APPEARANCE[r.state] || 'default' }));
  return {
    requestTypes: rows,
    runTime: cfg.runTime,
    actingAdmin: cfg.actingAdmin ? cfg.actingAdmin.name : null,
    recent,
    overview: overview(all),
  };
}

export async function setWatched({ accountId, payload }) {
  const who = await requireAdmin(accountId);
  const types = await findRequestTypes();
  const t = types.find((x) => x.requestTypeId === String(payload.requestTypeId) && x.projectId === String(payload.projectId));
  if (!t) throw new Error('That request type was not found.');
  let still = [];
  await updateConfig((cfg) => {
    const others = cfg.watched.filter((w) => !(w.requestTypeId === t.requestTypeId && w.projectId === t.projectId));
    still = others;
    return { ...cfg, watched: payload.on ? [...others, t] : others, actingAdmin: { accountId: who.accountId, name: who.name } };
  });
  // Turning Watch off also takes the Done check off, unless another watched request type uses the same workflow.
  if (!payload.on) {
    const mine = await workflowFor(t.projectId, t.issueTypeId).catch(() => null);
    const shared = mine && (await mapLimit(still, 3, async (w) => (await workflowFor(w.projectId, w.issueTypeId).catch(() => null))?.workflow.id)).includes(mine.workflow.id);
    if (mine && !shared) await takeOffDoneCheck(t);
  }
  return adminStatus({ accountId });
}

export async function setRunTime({ accountId, payload }) {
  await requireAdmin(accountId);
  if (!isValidTime(payload.time)) throw new Error('Use a time like 17:30.');
  await updateConfig({ runTime: payload.time });
  return adminStatus({ accountId });
}
