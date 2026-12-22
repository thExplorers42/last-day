// The "Ownership handover" panel on an offboarding request.
// Jira admins see the whole plan and can act; everyone else sees a summary (DECISIONS 17).
import { getConfig, getPlan, savePlan } from './store.js';
import { readRequest, isJiraAdmin, getUser } from './people.js';
import { baseUrl, jira, route } from './api.js';
import { pushJob } from './jobs.js';
import * as flow from './flow.js';
import { counts, doneCheck, groupBySuccessor, itemPhrase, moreLine, moreWords } from '../engine/plan.js';
import { formatWhenWithZone, formatDay, zoneLabel, runAtFor } from '../engine/schedule.js';
import { STATE, STATE_LABEL, STATE_APPEARANCE, STATUS, KINDS, isAuto, isManual } from '../engine/model.js';

const abs = (base, url) => (!url ? null : /^https?:/.test(url) ? url : `${base}${url}`);

/** "Chosen by Alex Admin" reads "Chosen by you" for Alex. */
const mine = (text, who, accountId) => (text && who && who.byId && who.byId === accountId && who.by ? text.split(who.by).join('you') : text);

/** "Ticked by Alex Admin" reads "Ticked by you" for Alex. */
function resultFor(r, accountId) {
  if (!r || !r.byId || r.byId !== accountId || !r.by) return r || null;
  return { ...r, text: r.text.split(r.by).join('you') };
}

function row(i, base, accountId, manager = null) {
  return {
    id: i.id,
    kind: i.kind,
    kindLabel: KINDS[i.kind] ? KINDS[i.kind].label : i.kind,
    title: i.title,
    phrase: itemPhrase(i),
    url: abs(base, i.url),
    container: i.container ? { name: i.container.name, key: i.container.key, type: i.container.type } : null,
    why: i.why || '',
    status: i.status,
    result: resultFor(i.result, accountId),
    isNew: Boolean(i.isNew),
    successor: i.successor ? { accountId: i.successor.accountId, name: i.successor.name, reason: mine(i.successor.reason, i.successor, accountId), source: i.successor.source } : null,
    candidates: (i.candidates || []).slice(0, 3).map((c) => ({ accountId: c.accountId, name: c.name, reason: c.reason })),
    noOwner: i.successor ? '' : noOwnerWhy(i, manager),
  };
}

/** Why the usual fallback did not apply: Jira Service Management never lets the person who raised a request approve it. */
function noOwnerWhy(i, manager) {
  const excluded = (i.facts && i.facts.excludeIds) || [];
  if (i.kind === 'approval' && manager && excluded.includes(manager.accountId)) return `${manager.name} raised this request, so cannot approve it.`;
  return '';
}

/** "Alex Admin changed…" reads "You changed…" for Alex. */
function personal(h, accountId) {
  if (!h.byId || h.byId !== accountId || !h.by) return h;
  const text = h.text.split(h.by).join('you');
  return { ...h, text: text.charAt(0).toUpperCase() + text.slice(1) };
}

/**
 * How many open work items are still assigned to the leaver, with a Jira search for them. Last Day only
 * points at these: who picks up the work is the team's decision. It counts as the person looking, because the
 * app can see restricted work items they can't, and the number must match the search. A failed count just hides the line.
 */
async function openWork(leaver, base, viewer) {
  const jql = `assignee = "${leaver.accountId}" AND statusCategory != Done ORDER BY updated DESC`;
  const r = await jira('POST', route`/rest/api/3/search/approximate-count`, { jql }, { as: viewer }).catch((e) => console.warn('open work count', e.message));
  return r && r.count ? { count: r.count, url: `${base}/issues/?jql=${encodeURIComponent(jql)}` } : null;
}

/** What the panel shows. */
export async function view(plan, { admin, accountId = null }) {
  const base = await baseUrl().catch(() => '');
  const c = counts(plan);
  const tz = plan.runTimeZone || (plan.leaver && plan.leaver.timeZone) || null;
  const v = {
    admin,
    state: plan.state,
    stateLabel: STATE_LABEL[plan.state] || plan.state,
    appearance: STATE_APPEARANCE[plan.state] || 'default',
    request: { key: plan.request.key, lastDay: plan.request.lastDay, lastDayText: plan.request.lastDay ? formatDay(plan.request.lastDay) : null },
    leaver: plan.leaver ? { name: plan.leaver.name, accountId: plan.leaver.accountId, zone: plan.leaver.timeZone ? zoneLabel(plan.leaver.timeZone) : null } : null,
    leaverHow: mine(plan.leaverHow, plan.leaverChosen, accountId) || null,
    manager: plan.manager ? { name: plan.manager.name, source: plan.manager.source } : null,
    record: plan.record || null,
    runAt: plan.runAt || null,
    runText: plan.runAt ? formatWhenWithZone(plan.runAt, tz) : null,
    plannedRunText: null,
    approvedBy: plan.approvedBy ? (plan.approvedBy.accountId === accountId ? 'you' : plan.approvedBy.name) : null,
    counts: c,
    doneCheck: doneCheck(plan).message,
    progress: plan.progress || null,
    lastRun: plan.lastRun ? { at: plan.lastRun.at, by: plan.lastRun.by && plan.lastRun.by.name } : null,
    history: [...(plan.history || [])].reverse().slice(0, admin ? 10 : 3).map((h) => personal(h, accountId)),
    scannedAt: plan.scannedAt || null,
  };
  if (!admin) return v;
  const items = plan.items || [];
  const auto = items.filter((i) => isAuto(i) && i.status !== STATUS.gone);
  v.groups = groupBySuccessor(auto).map((g) => ({ accountId: g.accountId, name: g.name, items: g.items.map((i) => row(i, base, accountId)) }));
  v.needsOwner = auto.filter((i) => !i.successor).map((i) => row(i, base, accountId, plan.manager));
  v.manual = items.filter(isManual).map((i) => row(i, base, accountId));
  v.gone = items.filter((i) => i.status === STATUS.gone).map((i) => row(i, base, accountId));
  v.notes = plan.notes || [];
  v.openWork = plan.leaver && accountId && ![STATE.preparing, STATE.running].includes(plan.state) ? await openWork(plan.leaver, base, accountId) : null;
  v.teams = plan.teams || [];
  v.stats = plan.stats || null;
  v.more = moreLine(plan);
  v.moreWords = moreWords(plan);
  v.leaverCandidates = (plan.leaverCandidates || []).map((u) => ({ accountId: u.accountId, name: u.name }));
  if (plan.state === STATE.ready && plan.leaver && plan.request.lastDay) {
    const cfg = await getConfig();
    const zone = plan.leaver.timeZone || (plan.manager && plan.manager.timeZone) || 'UTC';
    const at = runAtFor(plan.request.lastDay, zone, cfg.runTime);
    v.plannedRunText = formatWhenWithZone(at, zone);
    v.plannedInPast = Date.parse(at) < Date.now();
  }
  return v;
}

async function me(accountId) {
  const u = await getUser(accountId);
  return { accountId, name: (u && u.name) || 'A Jira admin' };
}

async function requireAdmin(accountId) {
  if (!(await isJiraAdmin(accountId))) throw new Error('Only Jira admins can change a handover.');
  return me(accountId);
}

/* -------------------------------------------------------------- resolvers -- */

export async function getPanel({ issueId, accountId }) {
  const admin = await isJiraAdmin(accountId);
  let plan = await getPlan(issueId);
  if (!plan) {
    const cfg = await getConfig();
    const req = await readRequest(issueId);
    if (!flow.watches(cfg, req)) return { untracked: true, admin, requestTypeName: req.requestTypeName };
    plan = await flow.startPlan(issueId, { reason: 'Request opened before Last Day heard about it' });
  }
  return view(plan, { admin, accountId });
}

export async function schedule({ issueId, accountId }) {
  const who = await requireAdmin(accountId);
  return view(await flow.schedule(issueId, who), { admin: true, accountId });
}

export async function unschedule({ issueId, accountId }) {
  const who = await requireAdmin(accountId);
  return view(await flow.unschedule(issueId, who), { admin: true, accountId });
}

export async function runNow({ issueId, accountId }) {
  const who = await requireAdmin(accountId);
  const plan = await getPlan(issueId);
  if (!plan || ![STATE.ready, STATE.scheduled, STATE.attention, STATE.handedOver].includes(plan.state)) throw new Error('This handover cannot run right now.');
  const c = counts(plan);
  if (c.needsOwner) throw new Error('Choose a new owner for everything first.');
  plan.progress = 'Starting…';
  await savePlan(plan);
  await pushJob({ type: 'run', issueId: String(issueId), trigger: 'now', by: who });
  return view(plan, { admin: true, accountId });
}

export async function recheck({ issueId, accountId }) {
  await requireAdmin(accountId);
  const plan = await getPlan(issueId);
  if (plan && plan.state === STATE.running) throw new Error('A handover is running. Wait for it to finish.');
  // Save the progress note before queueing, so the scan's own save always comes last.
  if (plan) {
    plan.progress = 'Checking again…';
    await savePlan(plan);
  }
  await pushJob({ type: 'scan', issueId: String(issueId) });
  return plan ? view(plan, { admin: true, accountId }) : null;
}

export async function changeOwner({ issueId, accountId, payload }) {
  const who = await requireAdmin(accountId);
  return view(await flow.changeOwner(issueId, payload.itemId, payload.accountId, who), { admin: true, accountId });
}

export async function tick({ issueId, accountId, payload }) {
  const who = await requireAdmin(accountId);
  return view(await flow.tick(issueId, payload.itemId, Boolean(payload.checked), who), { admin: true, accountId });
}

export async function chooseLeaver({ issueId, accountId, payload }) {
  const who = await requireAdmin(accountId);
  await flow.chooseLeaver(issueId, payload.accountId, who);
  const plan = await getPlan(issueId);
  return plan ? view(plan, { admin: true, accountId }) : null;
}
