import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan } from '../src/engine/plan.js';
import { receiptDoc, receiptLine } from '../src/engine/receipt.js';
import { STATUS } from '../src/engine/model.js';

const RYAN = { accountId: 'ryan', name: 'Ryan Lee', timeZone: 'America/New_York' };
const MITCH = { accountId: 'mitch', name: 'Mitch Davis', source: 'request' };

const items = [
  { id: 'project-lead:10236', kind: 'project-lead', title: 'Payments Platform', url: '/jira/software/projects/LVG2', container: { type: 'project', id: '10236', name: 'Payments Platform' }, candidates: [] },
  { id: 'filter:10300', kind: 'filter', title: 'Payments triage', url: '/issues/?filter=10300', facts: { projectIds: ['10236'] }, candidates: [] },
  { id: 'dashboard:10400', kind: 'dashboard', title: 'Payments health', candidates: [] },
  { id: 'automation:all', kind: 'automation', title: 'Automation flows', candidates: [] },
];

const ran = () => {
  const p = buildPlan({ request: { key: 'LVG-12' }, leaver: RYAN, manager: MITCH, items, scannedAt: '2026-12-21T10:00:00Z' });
  p.items = p.items.map((i) => {
    if (i.kind === 'dashboard') return { ...i, status: STATUS.failed, result: { ok: false, text: 'Jira said: the dashboard was deleted' } };
    if (i.kind === 'automation') return i;
    return { ...i, status: STATUS.done, result: { ok: true, text: 'Verified: Mitch Davis is the owner' } };
  });
  return p;
};

const flat = (node) => (node.text || '') + (node.content || []).map(flat).join(node.type === 'paragraph' ? '' : '\n');

test('the receipt names each new owner, links the things and keeps what failed visible', () => {
  const doc = receiptDoc(ran(), { at: '2026-12-23T22:30:00Z', approvedBy: { name: 'Alex Admin' }, baseUrl: 'https://example.atlassian.net', timeZone: 'America/New_York' });
  const all = flat(doc);
  assert.equal(doc.type, 'doc');
  assert.match(all, /^Ownership handover for Ryan Lee: 2 things handed over, 1 thing still needs attention\./);
  assert.match(all, /Ran Wed 23 Dec at 5:30 pm New York time, scheduled by Alex Admin\./);
  assert.match(all, /Mitch Davis now has 2 things:/);
  assert.match(all, /Project lead of Payments Platform\. Verified: Mitch Davis is the owner/);
  assert.match(all, /Not handed over yet:\nDashboard Payments health\. Jira said: the dashboard was deleted/);
  assert.match(all, /For a person:\nAutomation flows\. Not ticked yet\./);
  const links = JSON.stringify(doc).match(/"href":"[^"]+"/g);
  assert.deepEqual(links, ['"href":"https://example.atlassian.net/jira/software/projects/LVG2"', '"href":"https://example.atlassian.net/issues/?filter=10300"']);
  assert.equal(receiptLine(ran()), '2 handed over, 1 need attention');
});

test('the closing note lists each check for a person and who ticked it', async () => {
  const { doneNoteDoc } = await import('../src/engine/receipt.js');
  const p = ran();
  p.items = p.items.map((i) =>
    i.kind === 'automation' ? { ...i, status: STATUS.checked, result: { ok: true, by: 'Alex Admin', text: 'Ticked by Alex Admin' } } : i.kind === 'dashboard' ? { ...i, status: STATUS.done } : i,
  );
  const out = flat(doneNoteDoc(p, { baseUrl: 'https://example.atlassian.net' }));
  assert.match(out, /Ownership handover for Ryan Lee is complete\./);
  assert.match(out, /3 things were handed over and checked/);
  assert.match(out, /The check for a person is now ticked:/);
  assert.match(out, /Automation flows\. Ticked by Alex Admin\./);
  assert.match(out, /Everything Last Day found for Ryan now has a new owner/);
});

test('a run with nothing to hand over says so instead of "0 things"', () => {
  const p = ran();
  p.items = p.items.filter((i) => i.kind === 'automation');
  const out = flat(receiptDoc(p, { at: '2026-12-23T22:30:00Z', approvedBy: { name: 'Alex Admin' }, timeZone: 'America/New_York' }));
  assert.match(out, /Ownership handover for Ryan Lee: nothing needed a new owner\./);
  assert.equal(receiptLine(p), 'nothing needed a new owner');
});
