// Who is leaving, when, and who their manager is: read from the offboarding request, checked against
// Jira's users and the Assets People record. Last Day never acts on a display name alone: the person is
// shown in the panel, and nothing changes until a Jira admin schedules the handover.
import { jira, route, qs } from './api.js';

/* ------------------------------------------------------------- users -- */

const userCache = new Map();

export async function getUser(accountId) {
  if (!accountId) return null;
  if (userCache.has(accountId)) return userCache.get(accountId);
  const u = await jira('GET', route`/rest/api/3/user?${qs({ accountId })}`, undefined, { allow404: true });
  const v = u
    ? { accountId: u.accountId, name: u.displayName, active: u.active !== false, accountType: u.accountType, timeZone: u.timeZone || null }
    : null;
  userCache.set(accountId, v);
  return v;
}

/** People whose display name is exactly this name (active Atlassian accounts only). */
export async function usersNamed(name) {
  const clean = String(name || '').trim();
  if (clean.length < 3) return [];
  const found = await jira('GET', route`/rest/api/3/user/search?${qs({ query: clean, maxResults: 50 })}`);
  return (found || [])
    .filter((u) => u.accountType === 'atlassian' && u.active !== false)
    .filter((u) => String(u.displayName || '').trim().toLowerCase() === clean.toLowerCase())
    .map((u) => ({ accountId: u.accountId, name: u.displayName, active: true, accountType: u.accountType, timeZone: u.timeZone || null }));
}

/** Is this person a Jira admin (global ADMINISTER)? Uses the bulk permission check, as the app. */
export async function isJiraAdmin(accountId) {
  if (!accountId) return false;
  const r = await jira('POST', route`/rest/api/3/permissions/check`, { accountId, globalPermissions: ['ADMINISTER'] });
  return (r.globalPermissions || []).includes('ADMINISTER');
}

/* ------------------------------------------------------ request fields -- */

const LAST_DAY = [/^last working day$/i, /^last day( of work)?$/i, /^(leaving|exit|departure|termination|end|separation) date$/i, /last.*(working )?day|leaving date|termination date|exit date/i];
const LEAVER_USER = [/^(employee|leaver|leaving employee|employee leaving|departing employee|person leaving|employee name)$/i, /employee|leaver|leaving|departing/i];
const MANAGER = [/^(employee'?s )?(line )?manager$/i, /manager/i];
const NOT_LEAVER = /manager|approver|reporter|assignee|request participants|organi[sz]ations|watcher|responders|affected services/i;

const pickField = (names, patterns, ok) => {
  for (const p of patterns) {
    const hit = Object.entries(names).find(([id, n]) => p.test(String(n)) && ok(id, n));
    if (hit) return hit[0];
  }
  return null;
};

const isUserValue = (v) => v && (v.accountId || (Array.isArray(v) && v[0] && v[0].accountId));
const firstUser = (v) => (Array.isArray(v) ? v.find((x) => x && x.accountId) : v && v.accountId ? v : null);
const isAssetsValue = (v) => Array.isArray(v) && v[0] && v[0].workspaceId && (v[0].objectId || v[0].id);

/** Strip "Offboarding: " style prefixes from a summary that holds the employee's name. */
export function nameFromSummary(summary) {
  return String(summary || '')
    .replace(/^\s*(offboard(ing)?( request)?|leaver|exit|leaving|employee offboarding)\s*(for)?\s*[:\-–—]?\s*/i, '')
    .replace(/\s*[(\[].*$/, '')
    .trim();
}

/**
 * Read an offboarding request: who, when, manager, request type. Field ids differ between sites, so
 * fields are found by their names (the HR template's "Last working day", "Employee's manager", and the
 * demo data's Assets field "Leaving Employee").
 */
export async function readRequest(issueIdOrKey) {
  const issue = await jira('GET', route`/rest/api/3/issue/${issueIdOrKey}?${qs({ expand: 'names', fields: '*all' })}`);
  const names = issue.names || {};
  const f = issue.fields || {};
  const lastDayId = pickField(names, LAST_DAY, (id) => typeof f[id] === 'string' && /^\d{4}-\d{2}-\d{2}/.test(f[id]));
  const lastDayFieldId = lastDayId || pickField(names, LAST_DAY, () => true);
  const leaverUserId = pickField(names, LEAVER_USER, (id, n) => !NOT_LEAVER.test(n) && isUserValue(f[id]));
  const leaverAssetsId = pickField(names, LEAVER_USER, (id, n) => !NOT_LEAVER.test(n) && isAssetsValue(f[id]));
  const managerId = pickField(names, MANAGER, (id) => isUserValue(f[id]));
  const requestTypeField = Object.entries(names).find(([id, n]) => /^request type$/i.test(n) && f[id] && f[id].requestType);
  const rt = requestTypeField ? f[requestTypeField[0]].requestType : null;
  return {
    issueId: String(issue.id),
    key: issue.key,
    summary: f.summary || '',
    projectId: String(f.project?.id || ''),
    projectKey: f.project?.key || '',
    status: f.status ? { name: f.status.name, category: f.status.statusCategory?.key } : null,
    resolution: f.resolution ? f.resolution.name : null,
    reporter: f.reporter ? { accountId: f.reporter.accountId, name: f.reporter.displayName } : null,
    requestTypeId: rt ? String(rt.id) : null,
    requestTypeName: rt ? rt.name : null,
    lastDay: lastDayId ? String(f[lastDayId]).slice(0, 10) : null,
    lastDayFieldId,
    leaverUser: leaverUserId ? firstUser(f[leaverUserId]) : null,
    leaverAssets: leaverAssetsId ? f[leaverAssetsId][0] : null,
    managerUser: managerId ? firstUser(f[managerId]) : null,
    fieldIds: { lastDay: lastDayFieldId, leaverUser: leaverUserId, leaverAssets: leaverAssetsId, manager: managerId },
  };
}

/* --------------------------------------------------------------- Assets -- */

let workspaceCache;
export async function assetsWorkspace() {
  if (workspaceCache !== undefined) return workspaceCache;
  try {
    const r = await jira('GET', route`/rest/servicedeskapi/assets/workspace`);
    workspaceCache = (r.values && r.values[0] && r.values[0].workspaceId) || null;
  } catch {
    workspaceCache = null;
  }
  return workspaceCache;
}

export async function aql(qlQuery, { includeAttributes = false, maxResults = 50 } = {}) {
  const ws = await assetsWorkspace();
  if (!ws) return [];
  const r = await jira('POST', route`/jsm/assets/workspace/${ws}/v1/object/aql?${qs({ includeAttributes, maxResults })}`, { qlQuery });
  return r.values || [];
}

async function assetsObject(objectId) {
  const ws = await assetsWorkspace();
  if (!ws) return null;
  return jira('GET', route`/jsm/assets/workspace/${ws}/v1/object/${objectId}`, undefined, { allow404: true });
}

const attrNames = new Map();
async function attributeNames(objectTypeId) {
  if (attrNames.has(objectTypeId)) return attrNames.get(objectTypeId);
  const ws = await assetsWorkspace();
  const list = await jira('GET', route`/jsm/assets/workspace/${ws}/v1/objecttype/${objectTypeId}/attributes`);
  const m = new Map((list || []).map((a) => [String(a.id), a.name]));
  attrNames.set(objectTypeId, m);
  return m;
}

const PEOPLE_TYPE = /^(people|person|persons|employees?|staff|users?)$/i;
const AQL_STRING = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

/** The person's People record in Assets, matched by name, plus the manager it names. */
export async function peopleRecord(name, { objectId } = {}) {
  let obj = null;
  if (objectId) obj = await assetsObject(objectId);
  if (!obj && name) {
    const found = (await aql(`Name = ${AQL_STRING(name)}`, { includeAttributes: true, maxResults: 10 })).filter((o) => PEOPLE_TYPE.test(o.objectType?.name || ''));
    if (found.length !== 1) return found.length > 1 ? { ambiguous: found.length } : null;
    obj = found[0];
  }
  if (!obj) return null;
  if (!obj.attributes) {
    const full = await aql(`Key = ${AQL_STRING(obj.objectKey)}`, { includeAttributes: true, maxResults: 1 });
    obj = full[0] || obj;
  }
  const names = await attributeNames(obj.objectType.id);
  let manager = null;
  let status = null;
  for (const a of obj.attributes || []) {
    const n = names.get(String(a.objectTypeAttributeId)) || '';
    const v = (a.objectAttributeValues || [])[0];
    if (!v) continue;
    if (/manager/i.test(n) && v.referencedObject) manager = { name: v.referencedObject.label, objectKey: v.referencedObject.objectKey };
    if (/manager/i.test(n) && !manager && v.user) manager = { name: v.user.displayName, accountId: v.user.key || v.user.accountId };
    if (/^status$/i.test(n)) status = v.displayValue || v.value || null;
  }
  return { objectKey: obj.objectKey, objectId: String(obj.id), name: obj.label, manager, status, typeName: obj.objectType.name };
}

const HARDWARE_TYPE = /laptop|desktop|computer|notebook|phone|mobile|tablet|monitor|hardware|device|headset|equipment|keyboard|dock/i;

/** Hardware that Assets links to the person's People record (laptops, phones…). */
export async function hardwareFor(record) {
  if (!record || !record.objectKey) return [];
  const list = await aql(`object HAVING outboundReferences(Key = ${AQL_STRING(record.objectKey)})`, { maxResults: 50 });
  return list
    .filter((o) => HARDWARE_TYPE.test(o.objectType?.name || ''))
    .map((o) => ({ objectKey: o.objectKey, objectId: String(o.id), label: o.label, typeName: o.objectType.name, workspaceId: o.workspaceId }));
}

/* ------------------------------------------------------- who is leaving -- */

/**
 * Work out the leaver and their manager from a request.
 * Returns { leaver, manager, how, candidates, record } where leaver is null when unsure.
 */
export async function identify(req, { chosen } = {}) {
  const notes = [];
  let leaver = null;
  let how = null;
  let candidates = [];
  let record = null;

  if (chosen) {
    leaver = await getUser(chosen.accountId);
    how = `Chosen by ${chosen.by || 'a Jira admin'}`;
  } else if (req.leaverUser) {
    leaver = await getUser(req.leaverUser.accountId);
    how = 'Named on the request';
  } else if (req.leaverAssets) {
    record = await peopleRecord(null, { objectId: req.leaverAssets.objectId || String(req.leaverAssets.id || '').split(':').pop() });
    if (record && record.name) {
      candidates = await usersNamed(record.name);
      if (candidates.length === 1) {
        leaver = candidates[0];
        how = `Assets People record ${record.objectKey} on the request, matched to the only active person named ${record.name}`;
      }
    }
  } else {
    const name = nameFromSummary(req.summary);
    candidates = await usersNamed(name);
    if (candidates.length === 1) {
      leaver = await getUser(candidates[0].accountId);
      how = `The only active person named ${name}`;
    } else if (candidates.length > 1) {
      notes.push(`${candidates.length} active people are named ${name}. Choose the right one.`);
    } else {
      notes.push(`No active person is named "${name}". Choose the person who is leaving.`);
    }
  }

  if (leaver && !record) {
    record = await peopleRecord(leaver.name).catch(() => null);
    if (record && record.ambiguous) record = null;
  }

  // Manager: the request first, then the People record in Assets.
  let manager = null;
  if (req.managerUser && req.managerUser.accountId !== leaver?.accountId) {
    const m = await getUser(req.managerUser.accountId);
    if (m) manager = { ...m, source: 'request' };
  }
  if (!manager && record && record.manager) {
    const m = record.manager.accountId ? [await getUser(record.manager.accountId)] : await usersNamed(record.manager.name);
    if (m.length === 1 && m[0]) manager = { ...m[0], source: 'assets' };
  }
  if (record && manager && record.manager && record.manager.name && record.manager.name !== manager.name) {
    notes.push(`The request names ${manager.name} as manager; Assets says ${record.manager.name}.`);
  }
  return { leaver, manager, how, candidates, record, notes };
}
