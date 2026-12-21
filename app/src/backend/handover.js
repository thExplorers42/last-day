// Hands one thing over to its new owner, then checks the change from the new owner's side.
// Every write runs as the app (DECISIONS 12). Before writing, each executor re-reads the thing: if it
// no longer belongs to the leaver, nothing is changed and the item is marked gone.
import { jira, confluence, route, qs } from './api.js';
import { assertInScope } from './guard.js';
import { STATUS } from '../engine/model.js';

const ok = (text, extra = {}) => ({ status: STATUS.done, result: { ok: true, text, ...extra } });
const gone = (text) => ({ status: STATUS.gone, result: { ok: true, text } });
const bad = (text) => ({ status: STATUS.failed, result: { ok: false, text } });

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Which of these project permissions the person has. Right after a role or lead change Jira can answer
 * from a stale cache for a few seconds, so a missing permission is asked again before it counts.
 */
async function jiraPermissions(accountId, projectId, permissions, { tries = 4 } = {}) {
  let have = new Set();
  for (let n = 0; n < tries; n += 1) {
    const r = await jira('POST', route`/rest/api/3/permissions/check`, {
      accountId,
      projectPermissions: [{ permissions, projects: [Number(projectId)] }],
    });
    have = new Set();
    for (const pp of r.projectPermissions || []) if ((pp.projects || []).map(String).includes(String(projectId))) have.add(pp.permission);
    if (permissions.every((p) => have.has(p))) break;
    await pause(1500 * (n + 1));
  }
  return permissions.filter((p) => have.has(p));
}

const nameOf = (u) => (u && (u.displayName || u.name)) || 'someone else';

/* --------------------------------------------------------------- Jira ---- */

async function projectLead(item, { leaver, successor }) {
  const p = await jira('GET', route`/rest/api/3/project/${item.objectId}?${qs({ expand: 'lead' })}`);
  if (p.lead && p.lead.accountId === successor.accountId) return ok(`Verified: ${successor.name} is already the project lead.`);
  if (!p.lead || p.lead.accountId !== leaver.accountId) return gone(`No longer ${leaver.name}'s: ${nameOf(p.lead)} is the project lead now.`);
  await jira('PUT', route`/rest/api/3/project/${item.objectId}`, { leadAccountId: successor.accountId });
  const after = await jira('GET', route`/rest/api/3/project/${item.objectId}?${qs({ expand: 'lead' })}`);
  if (!after.lead || after.lead.accountId !== successor.accountId) return bad(`Jira still shows ${nameOf(after.lead)} as the project lead.`);
  if (after.assigneeType === 'PROJECT_LEAD') {
    const perms = await jiraPermissions(successor.accountId, item.objectId, ['BROWSE_PROJECTS', 'ASSIGNABLE_USER']);
    if (!perms.includes('ASSIGNABLE_USER')) return bad(`${successor.name} is the lead now but cannot be assigned work in ${p.key}, so new work items would be unassigned.`);
    return ok(`Verified: ${successor.name} is the project lead and can be assigned new ${p.key} work.`);
  }
  return ok(`Verified: ${successor.name} is the project lead.`);
}

async function componentLead(item, { leaver, successor }) {
  const c = await jira('GET', route`/rest/api/3/component/${item.objectId}`);
  if (c.lead && c.lead.accountId === successor.accountId) return ok(`Verified: ${successor.name} already leads it.`);
  if (!c.lead || c.lead.accountId !== leaver.accountId) return gone(`No longer ${leaver.name}'s: ${nameOf(c.lead)} leads it now.`);
  await jira('PUT', route`/rest/api/3/component/${item.objectId}`, { leadAccountId: successor.accountId });
  const after = await jira('GET', route`/rest/api/3/component/${item.objectId}`);
  if (!after.lead || after.lead.accountId !== successor.accountId) return bad(`Jira still shows ${nameOf(after.lead)} as the component lead.`);
  if (after.assigneeType === 'COMPONENT_LEAD') {
    if (!after.isAssigneeTypeValid || !after.realAssignee || after.realAssignee.accountId !== successor.accountId) {
      return bad(`${successor.name} leads it now, but Jira would assign new work to ${nameOf(after.realAssignee)}.`);
    }
    return ok(`Verified: new ${c.name} work now goes to ${successor.name}.`);
  }
  return ok(`Verified: ${successor.name} leads the component.`);
}

async function projectAdmin(item, { successor }) {
  const roleId = item.facts && item.facts.roleId;
  if (!roleId) return bad('The project has no Administrators role.');
  const role = await jira('GET', route`/rest/api/3/project/${item.objectId}/role/${roleId}`);
  const named = (role.actors || []).some((a) => a.actorUser && a.actorUser.accountId === successor.accountId);
  if (!named) await jira('POST', route`/rest/api/3/project/${item.objectId}/role/${roleId}`, { user: [successor.accountId] });
  const perms = await jiraPermissions(successor.accountId, item.objectId, ['ADMINISTER_PROJECTS']);
  if (!perms.includes('ADMINISTER_PROJECTS')) return bad(`${successor.name} was added to Administrators, but Jira says they still cannot administer the project.`);
  return ok(`Verified: ${successor.name} can administer ${item.container ? item.container.key : 'the project'}.`);
}

async function filterOwner(item, { leaver, successor }) {
  const f = await jira('GET', route`/rest/api/3/filter/${item.objectId}?${qs({ expand: 'owner', overrideSharePermissions: true })}`, undefined, { allow404: true });
  if (!f) return gone('The filter was deleted.');
  if (f.owner && f.owner.accountId === successor.accountId) return ok(`Verified: ${successor.name} already owns it.`);
  if (!f.owner || f.owner.accountId !== leaver.accountId) return gone(`No longer ${leaver.name}'s: ${nameOf(f.owner)} owns it now.`);
  await jira('PUT', route`/rest/api/3/filter/${item.objectId}/owner`, { accountId: successor.accountId });
  const after = await jira('GET', route`/rest/api/3/filter/${item.objectId}?${qs({ expand: 'owner', overrideSharePermissions: true })}`);
  if (!after.owner || after.owner.accountId !== successor.accountId) return bad(`Jira still shows ${nameOf(after.owner)} as the owner.`);
  const boards = (item.facts && item.facts.boards) || [];
  const boardName = (n) => (/board$/i.test(n) ? n : `${n} board`);
  const still = boards.length ? ` The ${boards.length === 1 ? `${boardName(boards[0].name)} still uses it` : `${boards.length} boards still use it`}.` : '';
  const subs = item.facts && item.facts.subscriptions ? ' E-mail subscriptions stay with the people who made them.' : '';
  return ok(`Verified: ${successor.name} owns it.${still}${subs}`);
}

async function dashboardOwner(item, { leaver, successor }) {
  const d = await jira('GET', route`/rest/api/3/dashboard/${item.objectId}`, undefined, { allow404: true });
  if (!d) return gone('The dashboard was deleted.');
  if (d.owner && d.owner.accountId === successor.accountId) return ok(`Verified: ${successor.name} already owns it.`);
  if (!d.owner || d.owner.accountId !== leaver.accountId) return gone(`No longer ${leaver.name}'s: ${nameOf(d.owner)} owns it now.`);
  const r = await jira('PUT', route`/rest/api/3/dashboard/bulk/edit`, {
    action: 'changeOwner',
    entityIds: [Number(item.objectId)],
    extendAdminPermissions: true,
    changeOwnerDetails: { newOwner: successor.accountId, autofixName: true },
  });
  const errs = r && r.entityErrors && Object.values(r.entityErrors);
  if (errs && errs.length) return bad(`Jira said: ${JSON.stringify(errs[0]).slice(0, 200)}`);
  const after = await jira('GET', route`/rest/api/3/dashboard/${item.objectId}`);
  if (!after.owner || after.owner.accountId !== successor.accountId) return bad(`Jira still shows ${nameOf(after.owner)} as the owner.`);
  return ok(`Verified: ${successor.name} owns it.`);
}

async function approval(item, { leaver, successor }) {
  const f = item.facts || {};
  const a = await jira('GET', route`/rest/servicedeskapi/request/${f.issueKey}/approval/${f.approvalId}`, undefined, { allow404: true });
  if (!a) return gone('The approval no longer exists.');
  if (a.finalDecision !== 'pending') return gone(`Already decided: ${a.finalDecision}.`);
  const approvers = a.approvers || [];
  if (approvers.some((x) => x.approver && x.approver.accountId === successor.accountId && x.approverDecision === 'pending') && !approvers.some((x) => x.approver && x.approver.accountId === leaver.accountId)) {
    return ok(`Verified: the approval waits for ${successor.name}.`);
  }
  if (!approvers.some((x) => x.approver && x.approver.accountId === leaver.accountId && x.approverDecision === 'pending')) {
    return gone(`No longer waiting for ${leaver.name}.`);
  }
  if (f.reporterId && f.reporterId === successor.accountId) return bad(`${successor.name} raised this request, and the approval excludes the reporter. Choose someone else.`);
  const issue = await jira('GET', route`/rest/api/3/issue/${f.issueKey}?${qs({ fields: f.fieldId })}`);
  const current = (issue.fields[f.fieldId] || []).map((u) => u.accountId);
  const next = [...new Set([...current.filter((id) => id !== leaver.accountId), successor.accountId])];
  await jira('PUT', route`/rest/api/3/issue/${f.issueKey}`, { fields: { [f.fieldId]: next.map((accountId) => ({ accountId })) } });
  const after = await jira('GET', route`/rest/servicedeskapi/request/${f.issueKey}/approval/${f.approvalId}`);
  const waits = (after.approvers || []).some((x) => x.approver && x.approver.accountId === successor.accountId && x.approverDecision === 'pending');
  const stillLeaver = (after.approvers || []).some((x) => x.approver && x.approver.accountId === leaver.accountId);
  if (!waits || stillLeaver) return bad(`The approvers were changed, but the approval does not show ${successor.name} as pending yet.`);
  return ok(`Verified: the approval now waits for ${successor.name}.`);
}

/* ----------------------------------------------------------- Confluence -- */

async function pageOwner(item, { leaver, successor }) {
  const p = await confluence('GET', route`/wiki/api/v2/pages/${item.objectId}?${qs({ 'body-format': 'storage' })}`, undefined, { allow404: true });
  if (!p || p.status !== 'current') return gone('The page was deleted or archived.');
  if (p.ownerId === successor.accountId) return ok(`Verified: ${successor.name} already owns it.`);
  if (p.ownerId !== leaver.accountId) return gone(`No longer ${leaver.name}'s: someone else owns it now.`);
  // The public API changes the owner through a page update, which adds a version (CONFCLOUD-79857).
  // The body is sent back exactly as read, in storage format, so the content does not change.
  await confluence('PUT', route`/wiki/api/v2/pages/${item.objectId}`, {
    id: String(p.id),
    status: 'current',
    title: p.title,
    ownerId: successor.accountId,
    body: { representation: 'storage', value: (p.body && p.body.storage && p.body.storage.value) || '' },
    version: { number: p.version.number + 1, message: `Owner changed from ${leaver.name} to ${successor.name} (Last Day handover)` },
  });
  const after = await confluence('GET', route`/wiki/api/v2/pages/${item.objectId}`);
  if (after.ownerId !== successor.accountId) return bad('Confluence still shows the old owner.');
  const check = await confluence('POST', route`/wiki/rest/api/content/${item.objectId}/permission/check`, {
    subject: { type: 'user', identifier: successor.accountId },
    operation: 'update',
  }).catch((e) => ({ error: e.message }));
  if (check && check.error) return ok(`Verified: ${successor.name} owns it (edit permission not checked: ${check.error.slice(0, 80)}).`);
  if (!check.hasPermission) return bad(`${successor.name} owns it now but cannot edit it. Give them edit access to the page or space.`);
  return ok(`Verified: ${successor.name} owns it and can edit it.`);
}

async function spaceAdmin(item, { successor }) {
  const roleId = item.facts && item.facts.roleId;
  const list = async () =>
    (await confluence('GET', route`/wiki/api/v2/spaces/${item.objectId}/role-assignments?${qs({ 'role-id': roleId, limit: 100 })}`)).results || [];
  const has = (rows) => rows.some((a) => a.roleId === roleId && a.principal.principalType === 'USER' && a.principal.principalId === successor.accountId);
  if (!has(await list())) {
    await confluence('POST', route`/wiki/api/v2/spaces/${item.objectId}/role-assignments`, [
      { principal: { principalType: 'USER', principalId: successor.accountId }, roleId },
    ]);
  }
  if (!has(await list())) return bad(`Confluence does not list ${successor.name} as a space admin yet.`);
  return ok(`Verified: ${successor.name} is an admin of the space.`);
}

/* ---------------------------------------------------------------- run ---- */

const EXECUTORS = {
  'project-lead': projectLead,
  'component-lead': componentLead,
  'project-admin': projectAdmin,
  filter: filterOwner,
  dashboard: dashboardOwner,
  approval,
  page: pageOwner,
  'space-admin': spaceAdmin,
};

/** Hand one item over. Never throws: returns { status, result }. */
export async function handOver(item, { leaver }) {
  const run = EXECUTORS[item.kind];
  const at = new Date().toISOString();
  if (!run) return { status: item.status, result: item.result };
  if (!item.successor) return { status: STATUS.needsOwner, result: { ok: false, at, text: 'No new owner chosen.' } };
  try {
    assertInScope(item);
    const r = await run(item, { leaver, successor: item.successor });
    return { status: r.status, result: { ...r.result, at, by: 'Last Day', previous: leaver.name, owner: item.successor.name } };
  } catch (e) {
    console.error(`handover ${item.id}`, e);
    return { status: STATUS.failed, result: { ok: false, at, text: `Not changed. ${e.detail ? `Atlassian said: ${e.detail}` : e.message}`.slice(0, 400) } };
  }
}
