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
  { id: 'automation:all', kind: 'automation', title: 'Automation rules', candidates: [] },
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
  assert.match(all, /For a person:\nAutomation rules\. Not ticked yet\./);
  const links = JSON.stringify(doc).match(/"href":"[^"]+"/g);
  assert.deepEqual(links, ['"href":"https://example.atlassian.net/jira/software/projects/LVG2"', '"href":"https://example.atlassian.net/issues/?filter=10300"']);
  assert.equal(receiptLine(ran()), '2 handed over, 1 need attention');
});
