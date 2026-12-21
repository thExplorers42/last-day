// Development harness: lets scripts/harness.sh call product APIs and app functions on a real site
// without a browser (the agent browser is not signed in to the demo site).
//
// It is inert unless the LD_HARNESS_KEY environment variable is set, which is only ever done in
// the development environment (forge variables set --encrypt -e development LD_HARNESS_KEY ...),
// and the caller sends the same key in the x-ld-harness header. Production never has the variable,
// so there the web trigger answers 404 to everyone.
import { timingSafeEqual } from 'node:crypto';
import api, { assumeTrustedRoute } from '@forge/api';
import { kvs } from '@forge/kvs';
import * as store from './store.js';
import * as flow from './flow.js';
import * as panel from './panel.js';
import * as admin from './admin.js';
import * as events from './events.js';
import * as actions from './actions.js';
import { pushJob } from './jobs.js';
import { readRequest, identify, getUser } from './people.js';
import { scanPerson } from './scan.js';

const header = (req, name) => {
  const k = Object.keys(req.headers || {}).find((h) => h.toLowerCase() === name);
  return k ? String([].concat(req.headers[k])[0] ?? '') : '';
};

function sameSecret(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

const reply = (statusCode, value) => ({
  statusCode,
  headers: { 'Content-Type': ['application/json'] },
  body: JSON.stringify(value),
});

// as: 'app' | '<accountId>' (offline impersonation of that user)
const who = (as) => (!as || as === 'app' ? api.asApp() : api.asUser(as));

async function call({ product = 'jira', as = 'app', method = 'GET', path, body, headers = {} }) {
  if (!path || !path.startsWith('/')) throw new Error('path must start with /');
  const opts = { method, headers: { Accept: 'application/json', ...headers } };
  if (body !== undefined) {
    opts.body = typeof body === 'string' ? body : JSON.stringify(body);
    opts.headers['Content-Type'] = 'application/json';
  }
  const t0 = Date.now();
  const fn = product === 'confluence' ? 'requestConfluence' : 'requestJira';
  const res = await who(as)[fn](assumeTrustedRoute(path), opts);
  const text = await res.text();
  let json;
  try { json = text ? JSON.parse(text) : null; } catch { json = undefined; }
  return { status: res.status, ms: Date.now() - t0, body: json === undefined ? text.slice(0, 4000) : json };
}

async function twg({ as, query, variables }) {
  const t0 = Date.now();
  const res = await who(as).requestTeamworkGraph(query, variables || {});
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text.slice(0, 4000); }
  return { status: res.status, ms: Date.now() - t0, body: json };
}

const OPS = {
  ping: async () => ({ ok: true, at: new Date().toISOString() }),
  req: (b) => call(b),
  batch: async (b) => {
    const out = [];
    for (const r of b.requests || []) {
      try { out.push({ label: r.label, ...(await call(r)) }); } catch (e) { out.push({ label: r.label, error: String(e?.message || e) }); }
    }
    return out;
  },
  twg: (b) => twg(b),
  events: async () => (await kvs.get('dev:user-events')) || [],
  // App functions, so flows can be tested without a browser.
  config: () => store.getConfig(),
  setConfig: async (b) => store.updateConfig(b.patch || {}),
  plan: (b) => store.getPlan(b.issueId),
  deletePlan: async (b) => {
    await events.onIssueDeleted({ issue: { id: String(b.issueId) } });
    return { deleted: String(b.issueId) };
  },
  recent: () => store.recentPlans(),
  due: () => store.allDue(),
  request: (b) => readRequest(b.issue),
  identify: async (b) => identify(await readRequest(b.issue)),
  start: (b) => flow.startPlan(b.issue, { reason: b.reason || 'Started from the development harness' }),
  job: async (b) => {
    await pushJob(b.job);
    return { queued: b.job };
  },
  tick: () => events.onTick(),
  scan: async (b) => {
    const cfg = await store.getConfig();
    const leaver = await getUser(b.accountId);
    return scanPerson({ leaver, record: null, cloudId: cfg.cloudId, graphAs: cfg.actingAdmin && cfg.actingAdmin.accountId, quick: Boolean(b.quick), scoped: b.scoped !== false });
  },
  invoke: async (b) => {
    const mods = { panel, admin, flow, actions };
    const [mod, fn] = String(b.fn || '').split('.');
    if (!mods[mod] || typeof mods[mod][fn] !== 'function') throw new Error(`unknown function ${b.fn}`);
    return mods[mod][fn](...(b.args || []));
  },
};

export async function handler(req) {
  const key = process.env.LD_HARNESS_KEY;
  if (!key || key.length < 32) return reply(404, { error: 'not found' });
  if (!sameSecret(header(req, 'x-ld-harness'), key)) return reply(404, { error: 'not found' });
  let body;
  try {
    body = JSON.parse(String(req.body || '{}'));
  } catch {
    return reply(400, { error: 'body is not JSON' });
  }
  const op = OPS[body.op];
  if (!op) return reply(400, { error: `unknown op ${body.op}`, ops: Object.keys(OPS) });
  const t0 = Date.now();
  try {
    const result = await op(body);
    console.log(`harness ${body.op}: ok (${Date.now() - t0} ms)`);
    return reply(200, result);
  } catch (e) {
    console.log(`harness ${body.op}: error ${String(e?.message || e).slice(0, 200)}`);
    return reply(500, { error: String(e?.message || e), name: e?.name });
  }
}

// Records the shape of Jira user events (no names or e-mail addresses) so we can learn whether a
// deactivation arrives as avi:jira:updated:user with active=false.
export async function onUserEvent(event) {
  const u = event?.user || {};
  const rec = {
    at: new Date().toISOString(),
    eventType: event?.eventType,
    accountId: u.accountId,
    active: u.active,
    accountType: u.accountType,
    keys: Object.keys(event || {}),
    userKeys: Object.keys(u),
  };
  console.log(`user event ${rec.eventType} active=${rec.active} type=${rec.accountType}`);
  const list = (await kvs.get('dev:user-events')) || [];
  list.unshift(rec);
  await kvs.set('dev:user-events', list.slice(0, 50));
}
