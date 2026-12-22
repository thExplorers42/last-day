// The handover plan: who takes over each thing, merged with fresh scans, and what is still open.
// Pure functions (no Forge APIs), unit-tested in test/plan.test.mjs.
import { KINDS, STATUS, STATE, SOURCE_RANK, isManual, isAuto, itemId, sortItems, plural } from './model.js';
import { formatWhenWithZone } from './schedule.js';

export const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || 'They';

const usable = (person, leaverId) =>
  Boolean(person && person.accountId && person.accountId !== leaverId && person.active !== false);

const rank = (source) => SOURCE_RANK[source] ?? 9;

/** The manager as a candidate, with the reason shown on screen. */
function managerCandidate(manager, leaver) {
  if (!usable(manager, leaver.accountId)) return null;
  const where = manager.source === 'assets' ? 'in Assets' : 'on the request';
  return {
    accountId: manager.accountId,
    name: manager.name,
    source: 'manager',
    reason: `${firstName(leaver.name)}'s manager (${where})`,
  };
}

/** Items whose new owner follows another item's (a filter follows its project, a page follows its space). */
function relatedItemId(item) {
  const f = item.facts || {};
  switch (item.kind) {
    case 'filter':
    case 'dashboard':
      return (f.projectIds || []).map((p) => itemId('project-lead', p));
    case 'project-admin':
    case 'component-lead':
      return item.container && item.container.id ? [itemId('project-lead', item.container.id)] : [];
    case 'page':
      return item.container && item.container.id ? [itemId('space-admin', item.container.id)] : [];
    default:
      return [];
  }
}

/** Kinds that others follow are decided first. */
const PRIMARY = new Set(['project-lead', 'space-admin']);

/**
 * Pick the new owner for one item.
 * Order: a person's earlier choice; the strongest evidence; the owner of the related thing; the manager.
 */
export function chooseSuccessor(item, { leaver, manager, byId, fixed }) {
  // Some things cannot go to certain people (an approval excludes the person who raised the request).
  const excluded = new Set((item.facts && item.facts.excludeIds) || []);
  const ok = (p) => usable(p, leaver.accountId) && !excluded.has(p.accountId);
  const keep = item.successor;
  // In an approved plan the owner shown is the owner used. If that person can no longer take it,
  // a person chooses again: Last Day never picks someone new for something already approved.
  if (fixed && fixed.has(item.id)) return keep && ok(keep) ? keep : null;
  if (keep && keep.source === 'person' && ok(keep)) return keep;
  if (isManual(item)) return null;
  const seen = new Set();
  const candidates = (item.candidates || [])
    .filter(ok)
    .filter((c) => (seen.has(c.accountId) ? false : seen.add(c.accountId)))
    .sort((a, b) => rank(a.source) - rank(b.source));
  const best = candidates[0];
  if (best && rank(best.source) <= SOURCE_RANK['other-admin']) return pick(best);
  for (const rid of relatedItemId(item)) {
    const rel = byId.get(rid);
    if (rel && rel.successor && ok(rel.successor)) {
      const what = rel.kind === 'space-admin' ? `the ${rel.container?.name || rel.title} space` : rel.title;
      return { accountId: rel.successor.accountId, name: rel.successor.name, source: 'related', reason: `Takes over ${what}` };
    }
  }
  if (best) return pick(best);
  const m = managerCandidate(manager, leaver);
  return m && ok(m) ? m : null;
}

const pick = (c) => ({ accountId: c.accountId, name: c.name, source: c.source, reason: c.reason, ...(c.graph ? { graph: true } : {}) });

/**
 * Who changed a page's text, from its versions (newest first, with bodies). Changing only the owner or title
 * also makes a version; it does not count as an edit. The oldest version seen counts for its author.
 */
export function contentEdits(versions) {
  const body = (v) => v && v.page && v.page.body && v.page.body.storage && v.page.body.storage.value;
  const edits = new Map();
  const authors = new Set();
  versions.forEach((v, n) => {
    if (!v.authorId) return;
    authors.add(v.authorId);
    const before = versions[n + 1];
    if (before && body(v) !== undefined && body(v) === body(before)) return;
    edits.set(v.authorId, (edits.get(v.authorId) || 0) + 1);
  });
  return { edits, authors };
}

/**
 * Sorts the errors of one Teamwork Graph answer. A list entry the graph cannot show (its node is null) comes back
 * as an error next to a complete answer: that entry is hidden, the rest is good. Anything else failed, and a
 * temporary failure is worth one retry.
 */
export function graphErrors(errors) {
  const isHidden = (e) => /\/edges\[\d+\]\/node' was declared as a non null type/.test((e && e.message) || '');
  const failed = (errors || []).filter((e) => !isHidden(e));
  return { hidden: (errors || []).length - failed.length, failed, retry: failed.some((e) => /temporarily unavailable|please retry/i.test(e.message || '')) };
}

/** People active in a project, from the Teamwork Graph, as candidates: at least 3 work items, most first, top 3. */
export function rankActive(people, projectName) {
  return people
    .filter((p) => p.n >= 3)
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
    .slice(0, 3)
    .map((p) => ({ accountId: p.accountId, name: p.name, source: 'activity', graph: true, reason: `Assigned ${p.n} ${projectName} work items in the last 90 days (Teamwork Graph)` }));
}

/** Assign new owners and statuses to a list of items. */
export function assignSuccessors(items, ctx) {
  const byId = new Map(items.map((i) => [i.id, i]));
  const out = new Map();
  const ordered = [...items.filter((i) => PRIMARY.has(i.kind)), ...items.filter((i) => !PRIMARY.has(i.kind))];
  for (const item of ordered) {
    if (isManual(item)) {
      out.set(item.id, { ...item, successor: null, status: item.status === STATUS.checked ? STATUS.checked : STATUS.open });
      continue;
    }
    if ([STATUS.done, STATUS.gone].includes(item.status)) {
      out.set(item.id, item);
      continue;
    }
    const successor = chooseSuccessor(item, { ...ctx, byId: new Map([...byId, ...out]) });
    const status = successor ? (item.status === STATUS.failed ? STATUS.failed : STATUS.planned) : STATUS.needsOwner;
    out.set(item.id, { ...item, successor, status });
  }
  return sortItems(items.map((i) => out.get(i.id)));
}

/** States in which a Jira admin has approved the plan (or it is running): its owners no longer change by rule. */
const APPROVED = new Set([STATE.scheduled, STATE.running, STATE.attention, STATE.handedOver, STATE.done]);

/** A new plan from a first scan. */
export function buildPlan({ request, leaver, manager, items, scannedAt, notes = [] }) {
  const ctx = { leaver, manager };
  return {
    v: 1,
    request,
    leaver,
    manager: manager || null,
    state: STATE.ready,
    items: assignSuccessors(items.map((i) => ({ ...i, status: i.status || null })), ctx),
    scannedAt,
    notes,
    history: [{ at: scannedAt, what: 'checked', text: `Found ${plural(items.length, 'thing')} ${leaver.name} owns` }],
  };
}

/**
 * Merge a fresh scan into an existing plan, keeping people's choices and finished work.
 * - Same thing: refresh its facts. A person's choice always stays. Once the plan is approved (scheduled,
 *   running, or run before), every owner stays as shown; before that, owners chosen by rule may follow
 *   newer evidence, and the history says which changed.
 * - New thing: add it, mark it new, choose a new owner by the same rules.
 * - Missing thing that was not done yet: mark it gone (someone else changed it, or it was deleted).
 */
export function mergeScan(plan, freshItems, { scannedAt }) {
  const old = new Map(plan.items.map((i) => [i.id, i]));
  const fresh = new Map(freshItems.map((i) => [i.id, i]));
  const merged = [];
  const added = [];
  for (const f of freshItems) {
    const o = old.get(f.id);
    if (!o) {
      const n = { ...f, isNew: true, foundAt: scannedAt, status: null };
      merged.push(n);
      added.push(n);
      continue;
    }
    const keepSuccessor = o.successor && usable(o.successor, plan.leaver.accountId) ? o.successor : null;
    merged.push({
      ...f,
      successor: keepSuccessor,
      status: o.status === STATUS.gone ? null : o.status,
      result: o.result,
      isNew: o.isNew,
      foundAt: o.foundAt,
    });
  }
  const goneIds = [];
  for (const o of plan.items) {
    if (fresh.has(o.id)) continue;
    if (o.status === STATUS.done || o.status === STATUS.checked) {
      merged.push(o);
    } else if (o.status === STATUS.failed && o.successor) {
      // A change that failed may have half-worked (a role added, a check that was stale). The run tries it
      // again: each step re-reads the thing, so it is verified or marked gone there, never dropped here.
      merged.push(o);
    } else if (isManual(o)) {
      merged.push(o);
    } else {
      merged.push({ ...o, status: STATUS.gone, result: { at: scannedAt, ok: true, text: `No longer ${firstName(plan.leaver.name)}'s when checked again` } });
      if (o.status !== STATUS.gone) goneIds.push(o.id);
    }
  }
  const addedIds = new Set(added.map((a) => a.id));
  const fixed = APPROVED.has(plan.state) ? new Set(merged.filter((i) => !addedIds.has(i.id)).map((i) => i.id)) : null;
  const items = assignSuccessors(merged, { leaver: plan.leaver, manager: plan.manager, fixed });
  const history = [...(plan.history || [])];
  history.push({
    at: scannedAt,
    what: 'rechecked',
    text: added.length
      ? `Checked again: ${plural(added.length, 'new thing')} found (${added.map((a) => a.title).slice(0, 3).join(', ')})`
      : 'Checked again: nothing new',
  });
  // Say when a check changed who takes something over, so nobody is surprised by it.
  const was = new Map(plan.items.map((i) => [i.id, i.successor]));
  const moved = items.filter((i) => isAuto(i) && i.status !== STATUS.gone && was.get(i.id) && i.successor && i.successor.accountId !== was.get(i.id).accountId);
  const lost = items.filter((i) => isAuto(i) && i.status === STATUS.needsOwner && was.get(i.id));
  if (moved.length) {
    const list = moved.slice(0, 3).map((i) => `${itemPhrase(i)} now goes to ${i.successor.name}, not ${was.get(i.id).name}`);
    if (moved.length > 3) list.push(`${moved.length - 3} more`);
    history.push({ at: scannedAt, what: 'rechecked', text: `Suggested a different new owner after checking again: ${list.join('; ')}` });
  }
  if (lost.length) {
    const list = lost.slice(0, 3).map((i) => `${itemPhrase(i)} (${was.get(i.id).name} can no longer take it)`);
    if (lost.length > 3) list.push(`${lost.length - 3} more`);
    history.push({ at: scannedAt, what: 'rechecked', text: `Choose a new owner for ${list.join('; ')}` });
  }
  return { ...plan, items, scannedAt, history, lastAdded: added.map((a) => a.id), lastGone: goneIds };
}

/** Counts for the panel, the agent and the Done check. */
export function counts(plan) {
  const items = plan.items || [];
  const auto = items.filter(isAuto).filter((i) => i.status !== STATUS.gone);
  const manual = items.filter(isManual);
  const c = {
    total: auto.length + manual.length,
    auto: auto.length,
    manual: manual.length,
    planned: auto.filter((i) => i.status === STATUS.planned).length,
    needsOwner: auto.filter((i) => i.status === STATUS.needsOwner).length,
    failed: auto.filter((i) => i.status === STATUS.failed).length,
    done: auto.filter((i) => i.status === STATUS.done).length,
    manualOpen: manual.filter((i) => i.status !== STATUS.checked).length,
    gone: items.filter((i) => i.status === STATUS.gone).length,
    isNew: auto.filter((i) => i.isNew).length,
  };
  c.open = c.planned + c.needsOwner + c.failed + c.manualOpen;
  return c;
}

/** Group handed-over or planned items by their new owner, biggest group first. */
export function groupBySuccessor(items) {
  const groups = new Map();
  for (const i of items) {
    if (!isAuto(i) || i.status === STATUS.gone || !i.successor) continue;
    const k = i.successor.accountId;
    if (!groups.has(k)) groups.set(k, { accountId: k, name: i.successor.name, items: [] });
    groups.get(k).items.push(i);
  }
  return [...groups.values()].sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name));
}

const itemPhrase = (i) => {
  switch (i.kind) {
    case 'project-lead':
      return `project lead of ${i.title}`;
    case 'component-lead':
      return `component ${i.title}`;
    case 'project-admin':
      return `admin of ${i.title}`;
    case 'space-admin':
      return `admin of the ${i.title} space`;
    case 'approval':
      return `approval on ${i.title}`;
    case 'automation':
      return 'automation flows';
    case 'hardware':
      return `return of ${i.title}`;
    default:
      return `${i.kind} ${i.title}`;
  }
};

function listPhrases(items, max = 3) {
  const names = items.slice(0, max).map(itemPhrase);
  const more = items.length - names.length;
  if (more > 0) return `${names.join(', ')} and ${more} more`;
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/**
 * The value of the request's "lastday.handover" issue property. The Done check (a Jira expression
 * validator) reads it: open must be 0, otherwise Jira shows the message.
 */
export function doneCheck(plan) {
  if (!plan) return { v: 1, state: STATE.preparing, open: 1, message: 'Last Day is still checking what this person owns. Try again in a minute.' };
  const name = plan.leaver?.name || 'This person';
  const first = firstName(plan.leaver?.name);
  const c = counts(plan);
  const base = { v: 1, state: plan.state, open: c.open, total: c.total, done: c.done, checkedAt: plan.scannedAt || null };
  switch (plan.state) {
    case STATE.preparing:
      return { ...base, open: Math.max(1, c.open), message: `Last Day is still checking what ${name} owns. Try again in a minute.` };
    case STATE.unknownPerson:
      return { ...base, open: Math.max(1, c.open), message: 'Last Day does not know who is leaving yet. Choose the person in the Ownership handover panel.' };
    case STATE.canceled:
      return { ...base, open: 0, message: '' };
    default:
      break;
  }
  const more = plan.lastRun ? moreLine(plan) : '';
  if (c.open === 0 && !more) return { ...base, open: 0, message: '' };
  const pendingAuto = plan.items.filter((i) => isAuto(i) && [STATUS.planned, STATUS.needsOwner].includes(i.status));
  const failed = plan.items.filter((i) => isAuto(i) && i.status === STATUS.failed);
  const manual = plan.items.filter((i) => isManual(i) && i.status !== STATUS.checked);
  const parts = [];
  if (pendingAuto.length) {
    const when = plan.state === STATE.scheduled && plan.runAt ? ` It runs ${formatWhenWithZone(plan.runAt, plan.runTimeZone)}.` : ' Schedule it in the Ownership handover panel.';
    parts.push(`${name}'s handover has not run yet: ${plural(pendingAuto.length, 'thing')} still belong${pendingAuto.length === 1 ? 's' : ''} to ${first} (${listPhrases(pendingAuto)}).${when}`);
  }
  if (failed.length) parts.push(`${plural(failed.length, 'thing')} could not be handed over: ${listPhrases(failed)}. See the Ownership handover panel.`);
  if (manual.length) parts.push(`Still to tick: ${listPhrases(manual)}.`);
  if (more) parts.push(more);
  return { ...base, open: c.open + (more ? 1 : 0), message: parts.join(' ') };
}

/** Owned things whose search stopped at its limit. Handing over the first ones lets the next search find the rest. */
const MORE_WORDS = { filter: 'filters', dashboard: 'dashboards', page: 'pages' };

export const moreWords = (plan) => moreKinds(plan).map((k) => MORE_WORDS[k]).join(' and ');

export function moreKinds(plan) {
  const capped = (plan && plan.stats && plan.stats.capped) || [];
  return capped.filter((k) => MORE_WORDS[k]);
}

/** One sentence about lists that stopped at their limit, before or after a run; '' when nothing was cut short. */
export function moreLine(plan) {
  const kinds = moreKinds(plan);
  if (!kinds.length) return '';
  const limits = (plan.stats && plan.stats.limits) || {};
  const first = firstName(plan.leaver && plan.leaver.name);
  const what = kinds.map((k) => `more than ${limits[k] || 100} ${MORE_WORDS[k]}`).join(' and ');
  return plan.lastRun
    ? `${first} owned ${what}, so this run handed over the first ones. Choose Hand over now in the Ownership handover panel to hand over the next ones.`
    : `${first} owns ${what}. Last Day lists the first ones; each run then finds the next ones, and the request stays open until none are left.`;
}

/** The plan state after a run, from its items. */
export function stateAfterRun(plan) {
  const c = counts(plan);
  if (c.failed > 0 || c.needsOwner > 0 || moreKinds(plan).length) return STATE.attention;
  if (c.manualOpen > 0) return STATE.handedOver;
  return STATE.done;
}

export { itemPhrase, listPhrases, KINDS };
