// Forge key-value storage: settings, one plan per request, and the index of scheduled handovers.
import { kvs, WhereConditions } from '@forge/kvs';

const K = {
  config: 'config',
  plan: (issueId) => `plan:${issueId}`,
  recent: 'recent',
  lock: (issueId) => `lock:${issueId}`,
  tour: (accountId) => `tour:${accountId}`,
};

/* ---------------------------------------------------------------- config -- */

export const DEFAULT_CONFIG = {
  watched: [], // [{ projectId, projectKey, serviceDeskId, requestTypeId, name, projectName }]
  runTime: '17:30',
  actingAdmin: null, // { accountId, name }: the Jira admin who turned Last Day on; used for Teamwork Graph reads
  cloudId: null,
};

export async function getConfig() {
  return { ...DEFAULT_CONFIG, ...((await kvs.get(K.config)) || {}) };
}

export async function updateConfig(patch) {
  const cfg = await getConfig();
  const next = typeof patch === 'function' ? patch(cfg) : { ...cfg, ...patch };
  await kvs.set(K.config, { ...next, updatedAt: new Date().toISOString() });
  return next;
}

/** Remember the cloud id the first time an invocation tells us. */
export async function rememberCloudId(id) {
  if (!id) return;
  const cfg = await getConfig();
  if (cfg.cloudId !== id) await updateConfig({ cloudId: id });
}

/* ----------------------------------------------------------------- plans -- */

export async function getPlan(issueId) {
  return (await kvs.get(K.plan(String(issueId)))) || null;
}

export async function savePlan(plan) {
  const issueId = String(plan.request.issueId);
  const value = { ...plan, savedAt: new Date().toISOString() };
  await kvs.set(K.plan(issueId), value);
  await touchRecent(plan);
  return value;
}

export async function deletePlan(issueId) {
  await kvs.delete(K.plan(String(issueId)));
  const list = (await kvs.get(K.recent)) || [];
  await kvs.set(K.recent, list.filter((r) => r.issueId !== String(issueId)));
}

/** A short list of recent requests for the admin page and the agent (newest first, 50 max). */
async function touchRecent(plan) {
  const list = (await kvs.get(K.recent)) || [];
  const row = {
    issueId: String(plan.request.issueId),
    issueKey: plan.request.key,
    leaver: plan.leaver ? { accountId: plan.leaver.accountId, name: plan.leaver.name } : null,
    state: plan.state,
    runAt: plan.runAt || null,
    runTimeZone: plan.runTimeZone || (plan.leaver && plan.leaver.timeZone) || null,
    lastDay: plan.request.lastDay || null,
    at: new Date().toISOString(),
  };
  const next = [row, ...list.filter((r) => r.issueId !== row.issueId)].slice(0, 50);
  await kvs.set(K.recent, next);
}

export async function recentPlans() {
  return (await kvs.get(K.recent)) || [];
}

/* ------------------------------------------------------- scheduled runs -- */

/** "due:<ISO time>:<issueId>": a prefix query returns scheduled handovers in time order. */
export const dueKey = (runAt, issueId) => `due:${new Date(runAt).toISOString()}:${issueId}`;

export async function addDue(runAt, issueId) {
  await kvs.set(dueKey(runAt, issueId), { issueId: String(issueId), runAt });
}

export async function removeDue(runAt, issueId) {
  if (!runAt) return;
  await kvs.delete(dueKey(runAt, issueId));
}

/** Scheduled handovers whose time has come. */
export async function dueNow(now = new Date()) {
  const cutoff = `due:${now.toISOString()}`;
  const out = [];
  let cursor;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith('due:')).limit(50);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    for (const r of page.results) {
      if (r.key > cutoff) return out;
      out.push(r.value);
    }
    cursor = page.nextCursor;
  } while (cursor);
  return out;
}

/** All scheduled handovers (for the agent and the admin page). */
export async function allDue() {
  const out = [];
  let cursor;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith('due:')).limit(50);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    out.push(...page.results.map((r) => r.value));
    cursor = page.nextCursor;
  } while (cursor && out.length < 500);
  return out;
}

/* ----------------------------------------------------------------- locks -- */

/**
 * A simple run lock so two runs of the same handover never overlap (the scheduler and Hand over now).
 * Locks expire after 15 minutes, the longest a queue job can run.
 */
export async function takeLock(issueId, owner) {
  const key = K.lock(String(issueId));
  const cur = await kvs.get(key);
  if (cur && Date.parse(cur.until) > Date.now() && cur.owner !== owner) return false;
  await kvs.set(key, { owner, until: new Date(Date.now() + 15 * 60 * 1000).toISOString() });
  const check = await kvs.get(key);
  return check && check.owner === owner;
}

export async function releaseLock(issueId, owner) {
  const key = K.lock(String(issueId));
  const cur = await kvs.get(key);
  if (cur && cur.owner === owner) await kvs.delete(key);
}

/* ------------------------------------------------------------------ tour -- */

const TOURS = ['panel', 'admin'];

/** True the first time a person opens this screen, and remembers it. Each person sees each tour once. */
export async function firstTour(accountId, which) {
  if (!accountId || !TOURS.includes(which)) return false;
  const seen = (await kvs.get(K.tour(accountId))) || {};
  if (seen[which]) return false;
  await kvs.set(K.tour(accountId), { ...seen, [which]: new Date().toISOString() });
  return true;
}
