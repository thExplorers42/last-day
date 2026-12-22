import test from 'node:test';
import assert from 'node:assert/strict';
import { canRunNow, currentStep, headline, kindSummary, mapData, mapHeight, openWorkLine, primaryAction, stepsFor, tableItems, MAP_OWNERS, NEEDS, OTHERS, MANUAL } from '../src/frontend/model.js';

const item = (id, kind, owner, status = 'planned') => ({ id, kind, title: id, status, successor: owner ? { accountId: owner, name: owner } : null });
const view = (over = {}) => ({
  admin: true,
  state: 'ready',
  plannedRunText: 'Wed 23 Dec at 5:30 pm New York time',
  leaver: { name: 'Ryan Lee', accountId: 'ryan' },
  counts: { needsOwner: 0, planned: 3, failed: 0, manualOpen: 1 },
  groups: [
    { accountId: 'a', name: 'Alana', items: [item('p1', 'page', 'a'), item('f1', 'filter', 'a')] },
    { accountId: 'b', name: 'Kevin', items: [item('l1', 'project-lead', 'b')] },
  ],
  needsOwner: [],
  manual: [item('m1', 'automation', null, 'open')],
  gone: [],
  ...over,
});

test('steps follow the plan state', () => {
  const at = (state, counts = {}) => currentStep({ state, counts });
  assert.deepEqual(['preparing', 'ready', 'scheduled', 'running', 'needs-attention', 'handed-over', 'done', 'canceled'].map((s) => at(s)), [0, 1, 2, 2, 2, 3, 4, null]);
  assert.equal(at('ready', { needsOwner: 1 }), 0);
  assert.deepEqual(stepsFor(view()).map((s) => s.status), ['visited', 'current', 'unvisited', 'unvisited', 'unvisited']);
  assert.equal(stepsFor({ state: 'canceled' }), null);
});

test('one primary action per state', () => {
  assert.equal(primaryAction(view()), 'schedule');
  const blocked = view({ counts: { needsOwner: 2, planned: 1, failed: 0 } });
  assert.equal(primaryAction(blocked), 'choose');
  assert.match(headline(blocked), /^2 things need a new owner/);
  assert.equal(primaryAction(view({ state: 'scheduled' })), null);
  assert.equal(canRunNow(view({ state: 'scheduled' })), true);
  assert.equal(primaryAction(view({ state: 'needs-attention', counts: { needsOwner: 0, planned: 0, failed: 1 } })), 'now');
  assert.equal(primaryAction(view({ state: 'needs-attention', moreWords: 'pages', counts: { needsOwner: 0, planned: 0, failed: 0 } })), 'now');
  assert.equal(primaryAction(view({ state: 'done' })), null);
});

test('the map counts every thing once', () => {
  const m = mapData(view({ needsOwner: [item('x', 'approval', null, 'needs-owner')] }));
  assert.equal(m.total, 5);
  assert.deepEqual(m.targets.map((t) => [t.id, t.count, t.tone]), [[NEEDS, 1, 'warning'], ['a', 2, 'planned'], ['b', 1, 'planned'], [MANUAL, 1, 'neutral']]);
  assert.equal(mapHeight(m), 4 * 48 + 8);
  assert.equal(mapData(view({ groups: undefined })), null);
  assert.equal(mapData(view({ groups: [], manual: [] })), null);
});

test('the map shows what is finished and what failed', () => {
  const groups = [
    { accountId: 'a', name: 'A', items: [item('1', 'page', 'a', 'done'), item('2', 'page', 'a', 'done')] },
    { accountId: 'b', name: 'B', items: [item('3', 'page', 'b', 'done'), item('4', 'page', 'b', 'failed')] },
  ];
  const m = mapData(view({ groups, manual: [item('m', 'hardware', null, 'checked')] }));
  assert.deepEqual(m.targets.map((t) => t.tone), ['success', 'danger', 'success']);
});

test('many new owners fold into one row, and the table can filter to them', () => {
  const groups = Array.from({ length: 9 }, (_, n) => ({ accountId: `u${n}`, name: `U${n}`, items: [item(`i${n}`, 'page', `u${n}`)] }));
  const v = view({ groups, manual: [] });
  const m = mapData(v);
  assert.equal(m.targets.length, MAP_OWNERS);
  assert.equal(m.targets.at(-1).name, '4 more people');
  assert.equal(m.total, 9);
  assert.equal(tableItems(v, OTHERS).length, 4);
  assert.equal(tableItems(v, 'u0').length, 1);
  assert.equal(tableItems(v).length, 9);
});

test('the table lists what needs a person first', () => {
  const v = view({ needsOwner: [item('x', 'approval', null, 'needs-owner')], gone: [item('g', 'page', 'a', 'gone')] });
  assert.deepEqual(tableItems(v).map((i) => i.id), ['x', 'p1', 'f1', 'l1', 'g']);
  assert.deepEqual(tableItems(v, NEEDS).map((i) => i.id), ['x']);
  assert.deepEqual(tableItems(v, 'a').map((i) => i.id), ['p1', 'f1']);
});

test('kinds read as words, in the order the plan uses', () => {
  assert.equal(kindSummary([item('1', 'page', 'a'), item('2', 'page', 'a'), item('3', 'project-lead', 'a')]), '1 project lead, 2 pages');
  assert.equal(kindSummary([item('1', 'automation'), item('2', 'hardware')]), 'automation flows, 1 device');
});

test('open work is mentioned only when there is some', () => {
  assert.equal(openWorkLine(view({ openWork: { count: 20, url: 'x' } })), '20 open work items are still assigned to Ryan.');
  assert.equal(openWorkLine(view({ openWork: { count: 1, url: 'x' } })), '1 open work item is still assigned to Ryan.');
  assert.equal(openWorkLine(view({ openWork: null })), null);
});
