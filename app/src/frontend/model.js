// What the screens show, worked out from the plan view. Pure functions, so the tests can check them without a browser.
import { KINDS } from '../engine/model.js';

export const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;
export const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || 'They';

/* ---------------------------------------------------------------- steps -- */

export const STEPS = ['Plan', 'Schedule', 'Hand over', 'Manual checks', 'Close'];

/** The step a handover is on (index into STEPS), or null when there is nothing to follow. */
export function currentStep(v) {
  const c = v.counts || {};
  switch (v.state) {
    case 'preparing':
    case 'unknown-person':
      return 0;
    case 'ready':
      return c.needsOwner ? 0 : 1;
    case 'scheduled':
    case 'running':
    case 'needs-attention':
      return 2;
    case 'handed-over':
      return 3;
    case 'done':
      return 4;
    default:
      return null;
  }
}

/** Items for UI Kit's ProgressTracker. */
export function stepsFor(v) {
  const at = currentStep(v);
  if (at === null) return null;
  return STEPS.map((label, n) => ({
    id: `step-${n}`,
    label,
    percentageComplete: n < at ? 100 : 0,
    status: n < at ? 'visited' : n === at ? 'current' : 'unvisited',
  }));
}

/* ------------------------------------------------------------- headline -- */

/** One short line beside the lozenge: what happens next, or when. */
export function headline(v) {
  const c = v.counts || {};
  switch (v.state) {
    case 'preparing':
      return `Finding what ${v.leaver ? v.leaver.name : 'this person'} owns`;
    case 'unknown-person':
      return 'Choose the person to start the handover.';
    case 'ready':
      if (c.needsOwner) return `${plural(c.needsOwner, 'thing')} need${c.needsOwner === 1 ? 's' : ''} a new owner before you can schedule.`;
      if (v.admin && !v.plannedRunText) return 'Add the last working day to the request to schedule.';
      if (v.plannedInPast) return 'The last working day has passed. Runs within 5 minutes of scheduling.';
      return v.plannedRunText ? `Runs ${v.plannedRunText} once scheduled.` : 'Not scheduled yet.';
    case 'scheduled':
      return `Runs ${v.runText}${v.approvedBy ? `, scheduled by ${v.approvedBy}` : ''}.`;
    case 'running':
      return v.progress || 'Handing over…';
    case 'handed-over':
      return `Handed over and verified. ${plural(c.manualOpen, 'manual check')} left.`;
    case 'done':
      return 'Everything has a new owner. The request can be closed.';
    case 'needs-attention': {
      const n = (c.failed || 0) + (c.needsOwner || 0);
      return n > 0 ? `${plural(n, 'thing')} need${n === 1 ? 's' : ''} attention.` : `More to hand over: the next ${v.moreWords || 'things'}.`;
    }
    case 'canceled':
      return 'The request was canceled or declined. Nothing will run.';
    default:
      return '';
  }
}

/* --------------------------------------------------------------- action -- */

/** The one primary action, or null: 'choose' | 'schedule' | 'now'. */
export function primaryAction(v) {
  const c = v.counts || {};
  if (['running', 'preparing', 'canceled', 'done', 'unknown-person'].includes(v.state)) return null;
  if (c.needsOwner > 0) return 'choose';
  if (v.state === 'ready') return 'schedule';
  if (v.state !== 'scheduled' && canRunNow(v)) return 'now';
  return null;
}

export function canRunNow(v) {
  const c = v.counts || {};
  const more = v.state === 'needs-attention' && Boolean(v.moreWords);
  return ['scheduled', 'needs-attention', 'handed-over'].includes(v.state) && !c.needsOwner && (c.planned > 0 || c.failed > 0 || more);
}

/* ------------------------------------------------------------------ map -- */

const KIND_WORDS = {
  'project-lead': ['project lead', 'project leads'],
  'component-lead': ['component', 'components'],
  approval: ['approval', 'approvals'],
  filter: ['filter', 'filters'],
  dashboard: ['dashboard', 'dashboards'],
  'project-admin': ['project admin role', 'project admin roles'],
  'space-admin': ['space admin role', 'space admin roles'],
  page: ['page', 'pages'],
  automation: ['automation flows', 'automation flows'],
  hardware: ['device', 'devices'],
};

/** "1 project lead, 2 filters, 3 pages" */
export function kindSummary(items) {
  const n = new Map();
  for (const i of items) n.set(i.kind, (n.get(i.kind) || 0) + 1);
  return [...n]
    .sort((a, b) => (KINDS[a[0]]?.order ?? 99) - (KINDS[b[0]]?.order ?? 99))
    .map(([kind, count]) => {
      const [one, many] = KIND_WORDS[kind] || [kind, kind];
      return kind === 'automation' ? one : `${count} ${count === 1 ? one : many}`;
    })
    .join(', ');
}

export const MAP_OWNERS = 6;
export const NEEDS = 'needs-owner';
export const MANUAL = 'manual';
export const OTHERS = 'others';

/** What the handover map draws: the leaver, and one destination per new owner with its share of the things. */
export function mapData(v) {
  if (!v || !v.leaver || !v.groups) return null;
  const targets = [];
  if (v.needsOwner && v.needsOwner.length) {
    targets.push({ id: NEEDS, name: 'Needs a new owner', count: v.needsOwner.length, done: 0, tone: 'warning', detail: kindSummary(v.needsOwner) });
  }
  const owner = (id, name, items, detail) => {
    const done = items.filter((i) => i.status === 'done').length;
    const failed = items.filter((i) => i.status === 'failed').length;
    return { id, name, count: items.length, done, tone: failed ? 'danger' : done === items.length ? 'success' : 'planned', detail };
  };
  const shown = v.groups.length > MAP_OWNERS ? v.groups.slice(0, MAP_OWNERS - 1) : v.groups;
  for (const g of shown) targets.push(owner(g.accountId, g.name, g.items, kindSummary(g.items)));
  const rest = v.groups.slice(shown.length);
  if (rest.length) targets.push(owner(OTHERS, `${rest.length} more people`, rest.flatMap((g) => g.items), kindSummary(rest.flatMap((g) => g.items))));
  if (v.manual && v.manual.length) {
    const done = v.manual.filter((i) => i.status === 'checked').length;
    targets.push({ id: MANUAL, name: 'Manual checks', count: v.manual.length, done, tone: done === v.manual.length ? 'success' : 'neutral', detail: kindSummary(v.manual) });
  }
  if (!targets.length) return null;
  return { leaver: v.leaver.name, total: targets.reduce((n, t) => n + t.count, 0), targets };
}

export const MAP_ROW = 48;
export const mapHeight = (data) => Math.max(2, data.targets.length) * MAP_ROW + 8;

/* ---------------------------------------------------------------- table -- */

const ORDER = { 'needs-owner': 0, failed: 1, planned: 2, done: 2, gone: 3 }; // a handed-over row stays where it was

/** Everything that hands over automatically, what needs a person first. `owner` narrows it to one map destination. */
export function tableItems(v, owner = null) {
  const groups = v.groups || [];
  const top = new Set(groups.slice(0, MAP_OWNERS - 1).map((g) => g.accountId));
  const all = [...(v.needsOwner || []), ...groups.flatMap((g) => g.items), ...(v.gone || [])];
  return all
    .filter((i) => {
      if (!owner) return true;
      if (owner === NEEDS) return !i.successor && i.status !== 'gone';
      if (!i.successor || i.status === 'gone') return false;
      return owner === OTHERS ? !top.has(i.successor.accountId) : i.successor.accountId === owner;
    })
    .map((i, n) => [i, n])
    .sort((a, b) => (ORDER[a[0].status] ?? 2) - (ORDER[b[0].status] ?? 2) || a[1] - b[1])
    .map(([i]) => i);
}

/** "20 open work items are still assigned to Ryan." Null when there are none. */
export function openWorkLine(v) {
  const n = v.openWork ? v.openWork.count : 0;
  return n ? `${plural(n, 'open work item')} ${n === 1 ? 'is' : 'are'} still assigned to ${firstName(v.leaver.name)}.` : null;
}
