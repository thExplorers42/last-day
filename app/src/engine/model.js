// What Last Day hands over, in the words the product uses on screen.
// Pure data and helpers, shared by the backend, the panel and the agent actions.

/**
 * Kinds of things a person can own that other people depend on.
 * auto: Last Day can hand it over and verify it. manual: a person does it and ticks it.
 * order: how the plan lists them (what breaks first comes first).
 */
export const KINDS = {
  'project-lead': { label: 'Project lead', auto: true, order: 1 },
  'component-lead': { label: 'Component lead', auto: true, order: 2 },
  approval: { label: 'Waiting for their approval', auto: true, order: 3 },
  filter: { label: 'Filter', auto: true, order: 4 },
  dashboard: { label: 'Dashboard', auto: true, order: 5 },
  'project-admin': { label: 'Only project admin', auto: true, order: 6 },
  'space-admin': { label: 'Only space admin', auto: true, order: 7 },
  page: { label: 'Page', auto: true, order: 8 },
  automation: { label: 'Automation flows', manual: true, order: 9 },
  hardware: { label: 'Hardware to return', manual: true, order: 10 },
};

export const isManual = (item) => Boolean(KINDS[item.kind] && KINDS[item.kind].manual);
export const isAuto = (item) => Boolean(KINDS[item.kind] && KINDS[item.kind].auto);

/** Item statuses. */
export const STATUS = {
  planned: 'planned', // has a new owner, waiting for the run
  needsOwner: 'needs-owner', // nobody suitable found: a person must choose
  done: 'done', // handed over and verified
  failed: 'failed', // the change or its check failed
  gone: 'gone', // no longer theirs when we checked again (someone else changed it, or it was deleted)
  open: 'open', // manual check not ticked yet
  checked: 'checked', // manual check ticked by a person
};

/** Plan states, shown as the panel's lozenge. */
export const STATE = {
  preparing: 'preparing',
  ready: 'ready',
  scheduled: 'scheduled',
  running: 'running',
  handedOver: 'handed-over',
  done: 'done',
  attention: 'needs-attention',
  canceled: 'canceled',
  unknownPerson: 'unknown-person',
};

export const STATE_LABEL = {
  preparing: 'Preparing',
  ready: 'Ready to schedule',
  scheduled: 'Scheduled',
  running: 'Handing over',
  'handed-over': 'Handed over',
  done: 'Done',
  'needs-attention': 'Needs attention',
  canceled: 'Canceled',
  'unknown-person': 'Who is leaving?',
};

/** Atlassian lozenge appearance for each state. */
export const STATE_APPEARANCE = {
  preparing: 'default',
  ready: 'new',
  scheduled: 'inprogress',
  running: 'inprogress',
  'handed-over': 'success',
  done: 'success',
  'needs-attention': 'removed',
  canceled: 'default',
  'unknown-person': 'moved',
};

/** Counts for the admin page: what runs by itself, what waits for an admin, what is finished. Canceled requests are left out. */
export function overview(rows) {
  const n = (...states) => rows.filter((r) => states.includes(r.state)).length;
  return {
    needsAdmin: n(STATE.unknownPerson, STATE.ready, STATE.attention, STATE.handedOver),
    scheduled: n(STATE.scheduled, STATE.running, STATE.preparing),
    done: n(STATE.done),
  };
}

/** Where evidence for a new owner came from, strongest first. "person" is a human's choice. */
export const SOURCE_RANK = {
  person: 0,
  'other-admin': 1,
  'linked-team': 1,
  activity: 1,
  contributor: 1,
  related: 2,
  manager: 3,
};

export const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/** Stable item id: one per thing, so re-scans can be merged. */
export const itemId = (kind, objectId) => `${kind}:${objectId}`;

export function sortItems(items) {
  return [...items].sort(
    (a, b) =>
      (KINDS[a.kind]?.order ?? 99) - (KINDS[b.kind]?.order ?? 99) ||
      String(a.container?.name || '').localeCompare(String(b.container?.name || '')) ||
      String(a.title || '').localeCompare(String(b.title || '')),
  );
}
