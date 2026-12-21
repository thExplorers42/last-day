// Rovo actions, also served as the tools of the "Last Day" MCP server. All three only read.
// They answer Jira admins only, because what a person owns can reveal private work.
import { getConfig, getPlan, recentPlans, allDue } from './store.js';
import { getUser, usersNamed, isJiraAdmin } from './people.js';
import { scanPerson } from './scan.js';
import { counts, doneCheck, groupBySuccessor } from '../engine/plan.js';
import { formatWhenWithZone, formatDay } from '../engine/schedule.js';
import { STATE, STATE_LABEL, STATUS, KINDS, isAuto, isManual, plural } from '../engine/model.js';

const accountOf = (payload, context) =>
  (payload && payload.context && payload.context.accountId) || (context && (context.accountId || (context.principal && context.principal.accountId))) || null;

/** Admin check, logging and friendly errors for every action. */
function action(name, fn) {
  return async (payload, context) => {
    const t0 = Date.now();
    try {
      const accountId = accountOf(payload, context);
      if (!accountId || !(await isJiraAdmin(accountId))) {
        console.log(`action ${name}: refused (not a Jira admin)`);
        return { error: 'Only Jira admins can ask Last Day what a person owns.' };
      }
      const out = await fn(payload || {}, accountId);
      console.log(`action ${name}: ${out && out.error ? `error: ${out.error}` : 'ok'} (${Date.now() - t0} ms)`);
      return out;
    } catch (e) {
      console.error(`action ${name} failed`, e);
      return { error: `Last Day could not answer: ${e.message}` };
    }
  };
}

async function findPerson(text) {
  const q = String(text || '').trim();
  if (!q) return { error: 'Say who: a name, for example "Ryan Lee".' };
  if (/^[0-9a-f]{24}$|^\d+:[0-9a-f-]{36}$/i.test(q)) {
    const u = await getUser(q);
    return u ? { user: u } : { error: 'No person has that account id.' };
  }
  const found = await usersNamed(q);
  if (!found.length) return { error: `No active person is named "${q}". Check the spelling or give the full name.` };
  if (found.length > 1) return { error: `${found.length} active people are named "${q}". Open their offboarding request and use the Ownership handover panel instead.` };
  return { user: found[0] };
}

async function planFor(accountId) {
  const row = (await recentPlans()).find((r) => r.leaver && r.leaver.accountId === accountId && r.state !== STATE.canceled);
  return row ? getPlan(row.issueId) : null;
}

const thing = (i) => ({ type: KINDS[i.kind] ? KINDS[i.kind].label : i.kind, name: i.title, whyItMatters: i.why || undefined });

/** A check only a person can do (Last Day cannot): who ticked it, never the person who is leaving. */
function personCheck(i) {
  const what = i.kind === 'hardware' ? `Return ${i.title}` : i.kind === 'automation' ? `${i.title} (moved with Jira's Transfer User)` : i.title;
  if (i.status !== STATUS.checked) return `${what}: not ticked yet. A Jira admin or IT does this and ticks it in the panel; Last Day cannot.`;
  return `${what}: ticked in the panel by ${(i.result && i.result.by) || 'a Jira admin'}.`;
}

function planSummary(plan) {
  const c = counts(plan);
  const check = doneCheck(plan);
  const tz = plan.runTimeZone || (plan.leaver && plan.leaver.timeZone) || 'UTC';
  const done = plan.items.filter((i) => isAuto(i) && i.status === STATUS.done);
  const pending = plan.items.filter((i) => isAuto(i) && [STATUS.planned, STATUS.needsOwner, STATUS.failed].includes(i.status));
  return {
    request: plan.request.key,
    person: plan.leaver && plan.leaver.name,
    status: STATE_LABEL[plan.state] || plan.state,
    lastWorkingDay: plan.request.lastDay ? formatDay(plan.request.lastDay) : null,
    handoverRuns: plan.state === STATE.scheduled && plan.runAt ? formatWhenWithZone(plan.runAt, tz) : null,
    lastRun: plan.lastRun ? formatWhenWithZone(plan.lastRun.at, tz) : null,
    safeToDeactivate: check.open === 0 && [STATE.done].includes(plan.state),
    stillOpen: check.open ? check.message : 'Nothing is open.',
    handedOver: groupBySuccessor(done).map((g) => ({ newOwner: g.name, things: g.items.map((i) => `${KINDS[i.kind].label}: ${i.title}. ${(i.result && i.result.text) || ''}`.trim()) })),
    planned: groupBySuccessor(pending).map((g) => ({ newOwner: g.name, things: g.items.map((i) => `${KINDS[i.kind].label}: ${i.title} (${i.successor.reason})`) })),
    needsAnOwner: pending.filter((i) => !i.successor).map((i) => `${KINDS[i.kind].label}: ${i.title}`),
    checksForAPerson: plan.items.filter(isManual).map(personCheck),
    counts: { total: c.total, handedOver: c.done, open: c.open },
  };
}

/** "Is it safe to deactivate Ryan Lee?" / "What would break if Alana Grant left today?" */
export const checkPerson = action('check-person', async (input) => {
  const who = await findPerson(input.person);
  if (who.error) return who;
  const u = who.user;
  const plan = await planFor(u.accountId);
  if (plan) return { answer: 'From the offboarding request Last Day is tracking.', ...planSummary(plan) };

  // No request yet: a read-only check across the site, nothing is changed.
  const cfg = await getConfig();
  const scan = await scanPerson({ leaver: u, record: null, cloudId: cfg.cloudId, graphAs: 'user', quick: true, scoped: false });
  const auto = scan.items.filter(isAuto);
  const capped = new Set(scan.stats.capped || []);
  const byKind = {};
  for (const i of auto) byKind[KINDS[i.kind].label] = (byKind[KINDS[i.kind].label] || 0) + 1;
  for (const kind of capped) if (KINDS[kind] && byKind[KINDS[kind].label]) byKind[KINDS[kind].label] = `${byKind[KINDS[kind].label]} or more`;
  const atLeast = capped.size ? 'at least ' : '';
  return {
    answer: auto.length
      ? `Not yet: ${u.name} owns ${atLeast}${plural(auto.length, 'thing')} other people depend on. Switching the account off now would leave them without an owner.`
      : `${u.name} owns nothing Last Day can see that other people depend on. Automation flows still need a check by a person.`,
    person: u.name,
    safeToDeactivate: false,
    owns: byKind,
    things: auto.slice(0, 25).map(thing),
    notChecked: 'Automation flows (apps cannot see them). In Jira admin settings > System > Global automation, filter Owned by this person, then use ••• > Transfer User.',
    note: 'Read-only check: nothing was changed. To hand these over, raise an offboarding request; Last Day plans it there.',
    privateItemsLeftAsIs: { filters: scan.stats.privateFilters || 0, dashboards: scan.stats.privateDashboards || 0, personalPages: scan.stats.personalPages || 0 },
  };
});

/** Which handovers a filter asks for: upcoming, needs attention, done, canceled, or a person's name or a request key. */
function handoverFilter(text) {
  const f = String(text || '').trim().toLowerCase();
  if (!f || f === 'all') return { label: 'all recent', test: () => true };
  const among = (label, states) => ({ label, test: (r) => states.includes(r.state) });
  if (/^(upcoming|coming|due|next|scheduled|planned|open)\b/.test(f)) return among('upcoming', [STATE.preparing, STATE.unknownPerson, STATE.ready, STATE.scheduled, STATE.running]);
  if (/attention|fail|stuck|problem|not done/.test(f)) return among('needing attention', [STATE.attention, STATE.handedOver]);
  if (/^(done|finished|closed|complete)/.test(f)) return among('done', [STATE.done]);
  if (/cancel/.test(f)) return among('canceled', [STATE.canceled]);
  return { label: `matching "${String(text).trim()}"`, test: (r) => (r.issueKey || '').toLowerCase() === f || Boolean(r.leaver && r.leaver.name && r.leaver.name.toLowerCase().includes(f)) };
}

/** Upcoming and recent handovers. */
export const listHandovers = action('list-handovers', async (input) => {
  const which = handoverFilter(input.filter);
  const rows = (await recentPlans()).filter(which.test);
  const due = await allDue();
  const out = [];
  for (const r of rows.slice(0, 20)) {
    const plan = await getPlan(r.issueId);
    if (!plan) continue;
    const c = counts(plan);
    const tz = plan.runTimeZone || (plan.leaver && plan.leaver.timeZone) || 'UTC';
    out.push({
      request: plan.request.key,
      person: plan.leaver ? plan.leaver.name : 'not known yet',
      status: STATE_LABEL[plan.state] || plan.state,
      lastWorkingDay: plan.request.lastDay ? formatDay(plan.request.lastDay) : null,
      runs: plan.state === STATE.scheduled && plan.runAt ? formatWhenWithZone(plan.runAt, tz) : null,
      open: c.open,
      total: c.total,
    });
  }
  return { showing: which.label, scheduledCount: due.length, handovers: out, note: out.length ? undefined : `No ${which.label} handovers.` };
});

/** One handover in detail, by request key. */
export const getHandover = action('get-handover', async (input) => {
  const key = String(input.request || (input.context && input.context.jira && input.context.jira.issueKey) || '').trim().toUpperCase();
  if (!key) return { error: 'Give the request key, for example LVG-12.' };
  const row = (await recentPlans()).find((r) => r.issueKey === key);
  const plan = row ? await getPlan(row.issueId) : null;
  if (!plan) return { error: `Last Day has no handover for ${key}.` };
  return planSummary(plan);
});
