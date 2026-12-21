// Thin wrappers over the Jira, Confluence, Assets and Teamwork Graph APIs.
// Everything runs as the app unless `as` names a user (offline impersonation) or 'user' (the person
// using the panel). Handover writes always run as the app (DECISIONS 12).
import api, { route } from '@forge/api';

export { route };

export class ApiError extends Error {
  constructor(status, body, what) {
    let detail = '';
    try {
      const j = JSON.parse(body);
      detail =
        [...(j.errorMessages || []), ...Object.values(j.errors || {})].join(' ') ||
        j.message ||
        j.errorMessage ||
        (Array.isArray(j.errors) ? j.errors.map((e) => e.title || e.message).join(' ') : '') ||
        '';
    } catch {
      detail = String(body || '').slice(0, 300);
    }
    super(`${what} failed (${status})${detail ? `: ${detail}` : ''}`);
    this.status = status;
    this.detail = detail;
  }
}

const requester = (as) => {
  if (!as || as === 'app') return api.asApp();
  if (as === 'user') return api.asUser();
  return api.asUser(as);
};

const label = (path) => String((path && path.value) || path).split('?')[0];

async function request(product, method, path, body, { as = 'app', headers = {}, allow404 = false } = {}) {
  const fn = product === 'confluence' ? 'requestConfluence' : 'requestJira';
  const res = await requester(as)[fn](path, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const text = await res.text();
  if (res.status === 404 && allow404) return null;
  if (!res.ok) throw new ApiError(res.status, text, `${method} ${label(path)}`);
  return text ? JSON.parse(text) : null;
}

export const jira = (method, path, body, opts) => request('jira', method, path, body, opts);
export const confluence = (method, path, body, opts) => request('confluence', method, path, body, opts);

/**
 * Teamwork Graph curated query. Needs a user context (asUser): in background jobs that is the Jira
 * admin who turned Last Day on. Edges can contain null nodes, which come back as an error with partial
 * data, so data is returned even when errors are present.
 */
export async function graph(query, variables, { as }) {
  const res = await requester(as).requestTeamworkGraph(query, variables || {});
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ApiError(res.status, text, 'Teamwork Graph');
  }
  if (!res.ok && !json?.data) throw new ApiError(res.status, text, 'Teamwork Graph');
  return { data: json?.data || {}, errors: json?.errors || [] };
}

/** Graph connection → nodes, skipping null nodes. */
export const nodes = (conn) => ((conn && conn.edges) || []).map((e) => e && e.node).filter(Boolean);

/** Run async work over a list with limited concurrency, keeping order. */
export async function mapLimit(list, limit, fn) {
  const out = new Array(list.length);
  let next = 0;
  const worker = async () => {
    while (next < list.length) {
      const i = next;
      next += 1;
      out[i] = await fn(list[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, list.length) }, worker));
  return out;
}

/** Query string from an object; arrays repeat the key. */
export function qs(params) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(v)) v.forEach((x) => p.append(k, String(x)));
    else p.append(k, String(v));
  }
  return p;
}

let cachedBase = null;
/** The site's base URL, for links in comments. */
export async function baseUrl() {
  if (cachedBase) return cachedBase;
  const info = await jira('GET', route`/rest/api/3/serverInfo`);
  cachedBase = String(info.baseUrl || '').replace(/\/$/, '');
  return cachedBase;
}

/** Cloud id from a Forge invocation context ("ari:cloud:jira::site/<cloudId>"), for ARIs. */
export function cloudIdFrom(context) {
  if (!context) return null;
  if (context.cloudId) return context.cloudId;
  const m = /site\/([0-9a-f-]{36})/i.exec(String(context.installContext || ''));
  return m ? m[1] : null;
}
