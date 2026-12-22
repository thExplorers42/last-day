import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan, mergeScan, counts, doneCheck, groupBySuccessor, stateAfterRun, chooseSuccessor, moreLine, graphErrors, rankActive, contentEdits } from '../src/engine/plan.js';
import { STATUS, STATE } from '../src/engine/model.js';

const RYAN = { accountId: 'ryan', name: 'Ryan Lee', timeZone: 'America/New_York', active: true };
const MITCH = { accountId: 'mitch', name: 'Mitch Davis', source: 'request' };
const CASSI = { accountId: 'cassi', name: 'Cassi Owens' };
const KEVIN = { accountId: 'kevin', name: 'Kevin Campbell' };

const project = { id: 'project-lead:10236', kind: 'project-lead', title: 'Payments Platform', container: { type: 'project', id: '10236', name: 'Payments Platform' }, candidates: [] };
const component = { id: 'component-lead:10217', kind: 'component-lead', title: 'Card payments', container: { type: 'project', id: '10236', name: 'Payments Platform' }, candidates: [{ ...CASSI, source: 'activity', reason: 'Resolved 9 of the last 12 Card payments work items' }] };
const filter = { id: 'filter:10300', kind: 'filter', title: 'Payments triage', facts: { projectIds: ['10236'] }, candidates: [] };
const space = { id: 'space-admin:4358147', kind: 'space-admin', title: 'Payments runbooks', container: { type: 'space', id: '4358147', name: 'Payments runbooks' }, candidates: [{ ...KEVIN, source: 'linked-team', reason: 'In the Payments team, which is linked to this space' }] };
const page = { id: 'page:1', kind: 'page', title: 'Card payments runbook', container: { type: 'space', id: '4358147', name: 'Payments runbooks' }, candidates: [{ ...CASSI, source: 'contributor', reason: 'Edited this page 4 times' }] };
const page2 = { id: 'page:2', kind: 'page', title: 'Refunds escalation', container: { type: 'space', id: '4358147', name: 'Payments runbooks' }, candidates: [] };
const automation = { id: 'automation:all', kind: 'automation', title: 'Automation flows', candidates: [] };

const plan0 = () =>
  buildPlan({
    request: { key: 'LVG-12', lastDay: '2026-12-23' },
    leaver: RYAN,
    manager: MITCH,
    items: [filter, page2, project, component, space, page, automation],
    scannedAt: '2026-12-21T10:00:00.000Z',
  });

test('strong evidence wins; related things follow their project or space; the manager is the fallback', () => {
  const p = plan0();
  const by = Object.fromEntries(p.items.map((i) => [i.id, i]));
  assert.equal(by['component-lead:10217'].successor.accountId, 'cassi');
  assert.equal(by['component-lead:10217'].successor.source, 'activity');
  assert.equal(by['project-lead:10236'].successor.accountId, 'mitch');
  assert.match(by['project-lead:10236'].successor.reason, /Ryan's manager \(on the request\)/);
  assert.equal(by['filter:10300'].successor.accountId, 'mitch');
  assert.equal(by['filter:10300'].successor.source, 'related');
  assert.equal(by['filter:10300'].successor.reason, 'Takes over Payments Platform');
  assert.equal(by['space-admin:4358147'].successor.accountId, 'kevin');
  assert.equal(by['page:1'].successor.accountId, 'cassi');
  assert.equal(by['page:2'].successor.accountId, 'kevin');
  assert.equal(by['page:2'].successor.reason, 'Takes over the Payments runbooks space');
  assert.equal(by['automation:all'].status, STATUS.open);
  // What breaks first is listed first.
  assert.deepEqual(p.items.map((i) => i.kind).slice(0, 3), ['project-lead', 'component-lead', 'filter']);
});

test('the leaver and inactive people are never chosen', () => {
  const item = { id: 'filter:1', kind: 'filter', title: 'X', candidates: [{ accountId: 'ryan', name: 'Ryan Lee', source: 'other-admin' }, { accountId: 'gone', name: 'Old', source: 'other-admin', active: false }] };
  const s = chooseSuccessor(item, { leaver: RYAN, manager: MITCH, byId: new Map() });
  assert.equal(s.accountId, 'mitch');
});

test('an approval never goes to the person who raised the request', () => {
  const item = { id: 'approval:1-2', kind: 'approval', title: 'LVG-9 Laptop', facts: { excludeIds: ['mitch'] }, candidates: [] };
  assert.equal(chooseSuccessor(item, { leaver: RYAN, manager: MITCH, byId: new Map() }), null);
  const chosen = { ...item, successor: { accountId: 'mitch', name: 'Mitch Davis', source: 'person' } };
  assert.equal(chooseSuccessor(chosen, { leaver: RYAN, manager: { accountId: 'kevin', name: 'Kevin Campbell' }, byId: new Map() }).accountId, 'kevin');
});

test('no manager and no evidence: someone must choose', () => {
  const p = buildPlan({ request: { key: 'LVG-1' }, leaver: RYAN, manager: null, items: [filter], scannedAt: '2026-12-21T10:00:00Z' });
  assert.equal(p.items[0].status, STATUS.needsOwner);
  assert.equal(counts(p).needsOwner, 1);
});

test('a person\'s choice survives a re-scan; new things are added; vanished things are marked gone', () => {
  let p = plan0();
  p = { ...p, items: p.items.map((i) => (i.id === 'filter:10300' ? { ...i, successor: { ...CASSI, source: 'person', reason: 'Chosen by Sam' } } : i)) };
  const dashboard = { id: 'dashboard:10500', kind: 'dashboard', title: 'Q1 refunds', facts: { projectIds: ['10236'] }, candidates: [] };
  const fresh = [filter, project, component, space, page, automation, dashboard]; // page2 is gone
  const m = mergeScan(p, fresh, { scannedAt: '2026-12-23T22:30:00Z' });
  const by = Object.fromEntries(m.items.map((i) => [i.id, i]));
  assert.equal(by['filter:10300'].successor.accountId, 'cassi');
  assert.equal(by['filter:10300'].successor.source, 'person');
  assert.equal(by['dashboard:10500'].isNew, true);
  assert.equal(by['dashboard:10500'].successor.accountId, 'mitch');
  assert.equal(by['page:2'].status, STATUS.gone);
  assert.deepEqual(m.lastAdded, ['dashboard:10500']);
  assert.deepEqual(m.lastGone, ['page:2']);
  assert.match(m.history.at(-1).text, /1 new thing found \(Q1 refunds\)/);
});

test('once approved, a re-check never changes an owner the admin saw; new things follow the kept owners', () => {
  const p = { ...plan0(), state: STATE.scheduled };
  // The last check finds stronger evidence for Cassi on the space, and a new page in it.
  const freshSpace = { ...space, candidates: [{ ...CASSI, source: 'other-admin', reason: 'Also an admin of this space' }] };
  const page3 = { id: 'page:3', kind: 'page', title: 'Chargeback playbook', container: space.container, candidates: [] };
  const m = mergeScan(p, [filter, page2, project, component, freshSpace, page, automation, page3], { scannedAt: '2026-12-23T22:30:00Z' });
  const by = Object.fromEntries(m.items.map((i) => [i.id, i]));
  assert.equal(by['space-admin:4358147'].successor.accountId, 'kevin');
  assert.equal(by['page:2'].successor.accountId, 'kevin');
  assert.equal(by['page:3'].successor.accountId, 'kevin');
  assert.equal(by['page:3'].successor.reason, 'Takes over the Payments runbooks space');
  assert.ok(!m.history.some((h) => /different new owner/.test(h.text)));
});

test('before approval, a re-check may suggest a better owner, and the history says which changed', () => {
  const freshSpace = { ...space, candidates: [{ ...CASSI, source: 'other-admin', reason: 'Also an admin of this space' }] };
  const m = mergeScan(plan0(), [filter, page2, project, component, freshSpace, page, automation], { scannedAt: '2026-12-22T09:00:00Z' });
  const by = Object.fromEntries(m.items.map((i) => [i.id, i]));
  assert.equal(by['space-admin:4358147'].successor.accountId, 'cassi');
  assert.equal(by['page:2'].successor.accountId, 'cassi');
  assert.match(m.history.at(-1).text, /admin of the Payments runbooks space now goes to Cassi Owens, not Kevin Campbell/);
});

test('in an approved plan, an owner who can no longer take something leaves it for a person to choose', () => {
  const p = { ...plan0(), state: STATE.scheduled };
  const blocked = { ...filter, facts: { ...filter.facts, excludeIds: ['mitch'] } };
  const m = mergeScan(p, [blocked, page2, project, component, space, page, automation], { scannedAt: '2026-12-23T22:30:00Z' });
  const f = m.items.find((i) => i.id === 'filter:10300');
  assert.equal(f.successor, null);
  assert.equal(f.status, STATUS.needsOwner);
  assert.equal(counts(m).needsOwner, 1);
  assert.match(m.history.at(-1).text, /Choose a new owner for filter Payments triage \(Mitch Davis can no longer take it\)/);
});

test('a failed change is retried, not dropped, when the scan no longer sees it', () => {
  const p = plan0();
  p.items = p.items.map((i) => (i.id === 'filter:10300' ? { ...i, status: STATUS.failed, result: { ok: false, text: 'stale' } } : i));
  const m = mergeScan(p, p.items.filter((i) => i.id !== 'filter:10300'), { scannedAt: '2026-12-22T10:00:00Z' });
  const f = m.items.find((i) => i.id === 'filter:10300');
  assert.equal(f.status, STATUS.failed);
  assert.equal(f.successor.accountId, 'mitch');
});

test('done items are kept even if the scan no longer sees them (they now belong to someone else)', () => {
  let p = plan0();
  p = { ...p, items: p.items.map((i) => (i.id === 'page:2' ? { ...i, status: STATUS.done, result: { ok: true, text: 'Kevin can edit it.' } } : i)) };
  const m = mergeScan(p, [filter, project, component, space, page, automation], { scannedAt: '2026-12-23T22:30:00Z' });
  assert.equal(m.items.find((i) => i.id === 'page:2').status, STATUS.done);
});

test('the Done check stays closed until everything is handed over and ticked', () => {
  const p = { ...plan0(), state: STATE.scheduled, runAt: '2026-12-23T22:30:00.000Z', runTimeZone: 'America/New_York' };
  const d = doneCheck(p);
  assert.equal(d.open, 7);
  assert.match(d.message, /^Ryan Lee's handover has not run yet: 6 things still belong to Ryan \(project lead of Payments Platform, component Card payments, filter Payments triage and 3 more\)\. It runs Wed 23 Dec at 5:30 pm New York time\. Still to tick: automation flows\.$/);
  const after = { ...p, items: p.items.map((i) => (i.kind === 'automation' ? i : { ...i, status: STATUS.done })) };
  assert.equal(stateAfterRun(after), STATE.handedOver);
  assert.equal(doneCheck({ ...after, state: STATE.handedOver }).message, 'Still to tick: automation flows.');
  const ticked = { ...after, items: after.items.map((i) => ({ ...i, status: i.kind === 'automation' ? STATUS.checked : i.status })) };
  assert.equal(stateAfterRun(ticked), STATE.done);
  assert.deepEqual([doneCheck({ ...ticked, state: STATE.done }).open, doneCheck({ ...ticked, state: STATE.done }).message], [0, '']);
});

test('a failed change keeps the request open and says so', () => {
  const p = plan0();
  const failed = { ...p, state: STATE.attention, items: p.items.map((i) => ({ ...i, status: i.kind === 'automation' ? STATUS.checked : i.id === 'filter:10300' ? STATUS.failed : STATUS.done })) };
  const d = doneCheck(failed);
  assert.equal(d.open, 1);
  assert.equal(d.message, '1 thing could not be handed over: filter Payments triage. See the Ownership handover panel.');
  assert.equal(stateAfterRun(failed), STATE.attention);
});

test('no plan yet, unknown person and canceled requests', () => {
  assert.equal(doneCheck(null).open, 1);
  assert.equal(doneCheck({ ...plan0(), state: STATE.unknownPerson, items: [] }).open, 1);
  assert.equal(doneCheck({ ...plan0(), state: STATE.canceled }).open, 0);
});

test('groups by new owner, biggest first, then by name', () => {
  const g = groupBySuccessor(plan0().items);
  assert.deepEqual(g.map((x) => [x.name, x.items.length]), [['Cassi Owens', 2], ['Kevin Campbell', 2], ['Mitch Davis', 2]]);
  const more = groupBySuccessor([...plan0().items, { ...plan0().items.find((i) => i.kind === 'filter'), id: 'filter:1', objectId: '1' }]);
  assert.equal(more[0].name, 'Mitch Davis');
});

test('a list that stopped at its limit keeps the request open after the run, until a run finds no more', () => {
  const p = plan0();
  const capped = { ...p, stats: { capped: ['page', 'project-lead'], limits: { page: 100, 'project-lead': 1000 } } };
  assert.equal(moreLine(capped), 'Ryan owns more than 100 pages. Last Day lists the first ones; each run then finds the next ones, and the request stays open until none are left.');
  assert.equal(doneCheck({ ...capped, state: STATE.ready }).open, 7);
  const ran = { ...capped, lastRun: { at: '2026-12-23T22:30:00Z' }, items: p.items.map((i) => ({ ...i, status: i.kind === 'automation' ? STATUS.checked : STATUS.done })) };
  assert.equal(stateAfterRun(ran), STATE.attention);
  const d = doneCheck({ ...ran, state: STATE.attention });
  assert.equal(d.open, 1);
  assert.equal(d.message, 'Ryan owned more than 100 pages, so this run handed over the first ones. Choose Hand over now in the Ownership handover panel to hand over the next ones.');
  const last = { ...ran, stats: { capped: [] } };
  assert.equal(stateAfterRun(last), STATE.done);
  assert.deepEqual([doneCheck({ ...last, state: STATE.done }).open, doneCheck({ ...last, state: STATE.done }).message], [0, '']);
  // The site-wide project list stopping at 1000 is not something a second run would fix, so it never blocks.
  assert.equal(stateAfterRun({ ...ran, stats: { capped: ['project-lead'] } }), STATE.done);
});

test('people active in a project take it over before the manager, most active first', () => {
  const active = rankActive([{ accountId: 'a', name: 'Ann', n: 4 }, { accountId: 'b', name: 'Bo', n: 9 }, { accountId: 'c', name: 'Cy', n: 2 }], 'Payments');
  assert.deepEqual(active.map((c) => c.accountId), ['b', 'a']);
  assert.match(active[0].reason, /^Assigned 9 Payments work items .*\(Teamwork Graph\)$/);
  assert.deepEqual(rankActive([{ accountId: 'c', name: 'Cy', n: 2 }], 'Payments'), []);
});

test('changing only the owner of a page is not an edit', () => {
  const v = (authorId, value) => ({ authorId, page: { body: { storage: { value } } } });
  const { edits, authors } = contentEdits([v('admin', 'two'), v('app', 'two'), v('kevin', 'two'), v('kevin', 'one'), v('ryan', '')]);
  assert.deepEqual([...edits], [['kevin', 2], ['ryan', 1]]);
  assert.ok(authors.has('admin') && !edits.has('admin'));
});

test('a contributor the graph cannot show is not a failed read; a temporary failure is retried', () => {
  const hidden = { message: "The field at path '/confluencePageContributors/edges[3]/node' was declared as a non null type, but the code involved in retrieving data has wrongly returned a null value." };
  const busy = { message: 'Permission checks are temporarily unavailable. Please retry after a short delay.' };
  const broken = { message: 'An operation is not implemented' };
  assert.deepEqual(graphErrors([]), { hidden: 0, failed: [], retry: false });
  assert.deepEqual(graphErrors([hidden, hidden]), { hidden: 2, failed: [], retry: false });
  assert.deepEqual(graphErrors([hidden, busy]), { hidden: 1, failed: [busy], retry: true });
  assert.deepEqual(graphErrors([broken]), { hidden: 0, failed: [broken], retry: false });
});
