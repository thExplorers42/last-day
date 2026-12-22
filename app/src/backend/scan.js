// Finds what a person owns that other people depend on, and the evidence for who should take each
// thing over. Read-only: nothing here changes anything.
import { jira, confluence, graph, nodes, mapLimit, qs, route } from './api.js';
import { getUser, hardwareFor } from './people.js';
import { demoScope, inScope } from './guard.js';
import { itemId, plural } from '../engine/model.js';
import { contentEdits, firstName, graphErrors, rankActive } from '../engine/plan.js';

const LIMITS = { projects: 1000, activeProjects: 5, componentProjects: 300, filters: 100, dashboards: 100, pages: 100, pageEvidence: 40, spaces: 300, approvals: 50 };

/** Notes that a list stopped at its limit, so counts read "100 or more" rather than "100". */
const capped = (ctx, kind, limit) => {
  ctx.stats.capped = [...new Set([...(ctx.stats.capped || []), kind])];
  ctx.stats.limits = { ...(ctx.stats.limits || {}), [kind]: limit };
};

/** Confluence search pages with a cursor in _links.next. Its start parameter is ignored: it returns the first page again. */
const nextCursor = (r) => {
  const next = r && r._links && r._links.next;
  const m = next && /[?&]cursor=([^&]+)/.exec(next);
  return m ? decodeURIComponent(m[1]) : null;
};

const human = async (accountId, leaverId) => {
  if (!accountId || accountId === leaverId) return null;
  const u = await getUser(accountId);
  return u && u.active && u.accountType === 'atlassian' ? u : null;
};

/* -------------------------------------------------------- Teamwork Graph -- */

const Q_PAGE_CONTRIBUTORS = `query lastday_pageContributors($id: ID!) {
  confluencePageContributors(id: $id, first: 25) { edges { node { __typename ... on AtlassianUser { accountId name } } } }
}`;
const Q_SPACE_TEAMS = `query lastday_spaceTeams($s: ID!) {
  atlassianTeamsBySpace(spaceAri: $s, first: 5) { edges { node { __typename ... on AtlassianTeam { id displayName } } } }
}`;
const Q_TEAM_MEMBERS = `query lastday_teamMembers($t: ID!) {
  atlassianTeamMembers(teamAri: $t, first: 25) { edges { node { __typename ... on AtlassianUser { accountId name } } } }
}`;
const Q_USER_TEAMS = `query lastday_userTeams($u: ID!) {
  atlassianUserInTeams(userId: $u, first: 10) { edges { node { __typename ... on AtlassianTeam { id displayName } } } }
}`;

const Q_USER_WORK = `query lastday_userWork($u: ID!) {
  atlassianUserAssignedJiraWorkItems(userId: $u, first: 25) { edges { node { __typename ... on JiraWorkItem { id } } } }
}`;

/** Teamwork Graph reads; failures are recorded once as a note and never stop the scan. */
function graphReader(ctx) {
  let failed = null;
  const run = async (query, variables) => {
    if (!ctx.graphAs || failed) return null;
    try {
      let r = await graph(query, variables, { as: ctx.graphAs });
      let e = graphErrors(r.errors);
      if (e.retry) {
        await new Promise((done) => setTimeout(done, 1500));
        r = await graph(query, variables, { as: ctx.graphAs });
        e = graphErrors(r.errors);
      }
      ctx.stats.graphCalls += 1;
      ctx.stats.graphHidden = (ctx.stats.graphHidden || 0) + e.hidden;
      if (e.failed.length) {
        ctx.stats.graphErrors = (ctx.stats.graphErrors || 0) + 1;
        if (ctx.stats.graphErrors === 1) console.warn(`Teamwork Graph answered with errors: ${JSON.stringify(e.failed[0]).slice(0, 300)}`);
      }
      return r.data;
    } catch (e) {
      failed = e.message;
      ctx.notes.push(`Teamwork Graph was not available, so team and contributor evidence is missing (${e.message.slice(0, 120)}).`);
      return null;
    }
  };
  return {
    async pageContributors(pageId) {
      const d = await run(Q_PAGE_CONTRIBUTORS, { id: `ari:cloud:confluence:${ctx.cloudId}:page/${pageId}` });
      return nodes(d && d.confluencePageContributors).filter((n) => n.accountId);
    },
    async teamsLinkedTo(ari) {
      const d = await run(Q_SPACE_TEAMS, { s: ari });
      return nodes(d && d.atlassianTeamsBySpace).filter((n) => n.id);
    },
    async teamMembers(teamAri) {
      const d = await run(Q_TEAM_MEMBERS, { t: teamAri });
      return nodes(d && d.atlassianTeamMembers).filter((n) => n.accountId);
    },
    async userTeams(accountId) {
      const d = await run(Q_USER_TEAMS, { u: `ari:cloud:identity::user/${accountId}` });
      return nodes(d && d.atlassianUserInTeams).filter((n) => n.id);
    },
    /** Ids of the work items assigned to a person (25 at most, the graph's limit). */
    async workItems(accountId) {
      const d = await run(Q_USER_WORK, { u: `ari:cloud:identity::user/${accountId}` });
      return nodes(d && d.atlassianUserAssignedJiraWorkItems).map((n) => (/issue\/(\d+)$/.exec(n.id || '') || [])[1]).filter(Boolean);
    },
  };
}

/** Members of the teams linked to a Jira project or Confluence space, as candidates. */
async function linkedTeamCandidates(ctx, ari, containerName) {
  const out = [];
  if (ctx.quick) return out;
  const teams = await ctx.tg.teamsLinkedTo(ari);
  for (const t of teams.slice(0, 3)) {
    const members = await ctx.tg.teamMembers(t.id);
    for (const m of members) {
      const u = await human(m.accountId, ctx.leaver.accountId);
      if (u) out.push({ accountId: u.accountId, name: u.name, source: 'linked-team', graph: true, reason: `In the ${t.displayName} team, linked to ${containerName} (Teamwork Graph)`, team: t.displayName });
    }
  }
  return out;
}

/**
 * Who works in a project now, according to the Teamwork Graph: the people who resolved work there, ranked by the work items there that the graph links them to (updated in the last 90 days).
 */
async function activeInProject(ctx, project) {
  if (ctx.quick || !ctx.graphAs) return [];
  const { counts } = await resolvedBy(ctx, `project = ${project.id} AND resolved >= -90d AND assignee is not EMPTY ORDER BY resolved DESC`);
  const people = [];
  for (const [id] of counts.slice(0, 5)) {
    const u = await human(id, ctx.leaver.accountId);
    if (!u) continue;
    const ids = await ctx.tg.workItems(id);
    if (!ids.length) continue;
    const here = await jira('POST', route`/rest/api/3/search/jql`, { jql: `project = ${project.id} AND updated >= -90d AND id in (${ids.join(',')})`, fields: ['key'], maxResults: 100 }).catch(() => null);
    people.push({ accountId: u.accountId, name: u.name, n: here && here.issues ? here.issues.length : 0 });
  }
  return rankActive(people, project.name);
}

/* --------------------------------------------------------------- helpers -- */

/** Who resolved the most work items matching a JQL query (90 days), excluding the leaver. */
async function resolvedBy(ctx, jql) {
  if (ctx.quick) return { total: 0, counts: [] };
  const r = await jira('POST', route`/rest/api/3/search/jql`, { jql, fields: ['assignee'], maxResults: 100 });
  const counts = new Map();
  const issues = r.issues || [];
  for (const i of issues) {
    const a = i.fields && i.fields.assignee;
    if (!a || a.accountId === ctx.leaver.accountId) continue;
    counts.set(a.accountId, (counts.get(a.accountId) || 0) + 1);
  }
  return { total: issues.length, counts: [...counts.entries()].sort((a, b) => b[1] - a[1]) };
}

async function allProjects(ctx) {
  const out = [];
  let startAt = 0;
  for (;;) {
    const page = await jira('GET', route`/rest/api/3/project/search?${qs({ expand: 'lead', maxResults: 50, startAt })}`);
    out.push(...(page.values || []));
    if (page.isLast || !(page.values || []).length) break;
    if (out.length >= LIMITS.projects) {
      capped(ctx, 'project-lead', LIMITS.projects);
      break;
    }
    startAt += page.values.length;
  }
  const scope = ctx.scoped ? demoScope() : null;
  return scope ? out.filter((p) => scope.jira.has(String(p.key).toUpperCase())) : out;
}

/** People and groups named in a project's Administrators role. */
async function namedAdmins(ctx, project) {
  const roles = await jira('GET', route`/rest/api/3/project/${project.id}/role`);
  const entry = Object.entries(roles || {}).find(([name]) => /^administrators?$/i.test(name));
  if (!entry) return { roleId: null, users: [], groups: [] };
  const roleId = String(entry[1]).split('/').pop();
  const role = await jira('GET', route`/rest/api/3/project/${project.id}/role/${roleId}`);
  const users = [];
  const groups = [];
  for (const a of role.actors || []) {
    if (a.type === 'atlassian-user-role-actor' && a.actorUser) users.push(a.actorUser.accountId);
    if (a.type === 'atlassian-group-role-actor') groups.push(a.displayName || a.name);
  }
  return { roleId, users, groups };
}

const projectRef = (p) => ({ type: 'project', id: String(p.id), key: p.key, name: p.name });
const projectUrl = (p) => `/browse/${p.key}`;

/* -------------------------------------------- projects, admins, components -- */

async function collectProjects(ctx, projects) {
  const L = ctx.leaver;
  const first = firstName(L.name);
  const items = [];

  // Project lead
  const led = projects.filter((p) => p.lead && p.lead.accountId === L.accountId);
  for (const p of led) {
    const detail = await jira('GET', route`/rest/api/3/project/${p.id}`);
    const admins = await namedAdmins(ctx, p);
    const candidates = [];
    for (const id of admins.users) {
      const u = await human(id, L.accountId);
      if (u) candidates.push({ accountId: u.accountId, name: u.name, source: 'other-admin', reason: `Also an admin of ${p.name}` });
    }
    if (led.indexOf(p) < LIMITS.activeProjects) candidates.unshift(...(await activeInProject(ctx, p).catch(() => [])));
    candidates.push(...(await linkedTeamCandidates(ctx, `ari:cloud:jira:${ctx.cloudId}:project/${p.id}`, p.name)));
    const byDefault = detail.assigneeType === 'PROJECT_LEAD';
    items.push({
      id: itemId('project-lead', p.id),
      kind: 'project-lead',
      objectId: String(p.id),
      title: p.name,
      url: projectUrl(p),
      container: projectRef(p),
      why: byDefault ? `New work items in ${p.key} are assigned to ${first} by default.` : `${first} is the project lead people go to.`,
      facts: { key: p.key, assigneeType: detail.assigneeType || null, projectTypeKey: p.projectTypeKey },
      candidates,
    });
  }

  // Only named project admin
  const ids = projects.map((p) => Number(p.id));
  const adminOf = new Set();
  for (let i = 0; i < ids.length; i += 100) {
    const r = await jira('POST', route`/rest/api/3/permissions/check`, {
      accountId: L.accountId,
      projectPermissions: [{ permissions: ['ADMINISTER_PROJECTS'], projects: ids.slice(i, i + 100) }],
    });
    for (const pp of r.projectPermissions || []) (pp.projects || []).forEach((id) => adminOf.add(String(id)));
  }
  const adminProjects = projects.filter((p) => adminOf.has(String(p.id))).slice(0, 100);
  await mapLimit(adminProjects, 4, async (p) => {
    const admins = await namedAdmins(ctx, p);
    if (!admins.users.includes(L.accountId)) return;
    if (admins.groups.length) return;
    const others = [];
    for (const id of admins.users) {
      const u = await human(id, L.accountId);
      if (u) others.push(u);
    }
    if (others.length) return;
    items.push({
      id: itemId('project-admin', p.id),
      kind: 'project-admin',
      objectId: String(p.id),
      title: p.name,
      url: projectUrl(p),
      container: projectRef(p),
      why: `${first} is the only person named as an admin of ${p.key}. Without ${first}, only Jira admins can change its settings.`,
      facts: { key: p.key, roleId: admins.roleId },
      candidates: [],
    });
  });
  ctx.stats.projects = projects.length;
  return items;
}

async function collectComponents(ctx, projects) {
  const L = ctx.leaver;
  const first = firstName(L.name);
  const items = [];
  await mapLimit(projects.slice(0, LIMITS.componentProjects), 6, async (p) => {
    const comps = await jira('GET', route`/rest/api/3/project/${p.id}/components`).catch(() => []);
    for (const c of comps || []) {
      if (!c.lead || c.lead.accountId !== L.accountId) continue;
      const candidates = [];
      try {
        const act = await resolvedBy(ctx, `project = ${p.id} AND component = ${c.id} AND resolved >= -90d AND assignee is not EMPTY ORDER BY resolved DESC`);
        for (const [accountId, n] of act.counts.slice(0, 3)) {
          if (n < 2) continue;
          const u = await human(accountId, L.accountId);
          if (u) candidates.push({ accountId: u.accountId, name: u.name, source: 'activity', reason: `Resolved ${n} of the ${act.total} ${c.name} work items closed in the last 90 days` });
        }
      } catch (e) {
        ctx.notes.push(`Could not read recent ${c.name} work: ${e.message.slice(0, 100)}`);
      }
      const byDefault = c.assigneeType === 'COMPONENT_LEAD';
      items.push({
        id: itemId('component-lead', c.id),
        kind: 'component-lead',
        objectId: String(c.id),
        title: c.name,
        url: `/jira/software/c/projects/${p.key}/components`,
        container: projectRef(p),
        why: byDefault ? `New ${c.name} work items go to ${first} automatically.` : `${first} leads the ${c.name} component in ${p.key}.`,
        facts: { key: p.key, assigneeType: c.assigneeType || null },
        candidates,
      });
    }
  });
  return items;
}

/* --------------------------------------------------- filters, dashboards -- */

function shareText(shares) {
  const parts = [];
  for (const s of shares || []) {
    if (s.type === 'project' && s.project) parts.push(`the ${s.project.name || s.project.key} project`);
    else if (s.type === 'group' && s.group) parts.push(`the ${s.group.name} group`);
    else if (s.type === 'global') parts.push('everyone');
    else if (s.type === 'loggedin' || s.type === 'authenticated') parts.push('everyone signed in');
    else if (s.type === 'user' && s.user) parts.push(s.user.displayName || 'one person');
    else if (s.type === 'project-unknown') parts.push('a project');
  }
  return [...new Set(parts)];
}

const listText = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

async function collectFilters(ctx) {
  const L = ctx.leaver;
  const items = [];
  let privateCount = 0;
  const filters = [];
  let startAt = 0;
  for (;;) {
    const page = await jira(
      'GET',
      route`/rest/api/3/filter/search?${qs({ accountId: L.accountId, overrideSharePermissions: true, expand: 'owner,sharePermissions,subscriptions,favouritedCount,jql', maxResults: 50, startAt })}`,
    );
    filters.push(...(page.values || []));
    if (page.isLast || !(page.values || []).length) break;
    if (filters.length >= LIMITS.filters) {
      capped(ctx, 'filter', LIMITS.filters);
      break;
    }
    startAt += page.values.length;
  }
  await mapLimit(filters, 4, async (f) => {
    if (!f.owner || f.owner.accountId !== L.accountId) return;
    const boards = await jira('GET', route`/rest/agile/1.0/board/filter/${f.id}?${qs({ maxResults: 20 })}`)
      .then((r) => r.values || [])
      .catch(() => []);
    const boardProjects = [];
    for (const b of boards.slice(0, 5)) {
      const full = await jira('GET', route`/rest/agile/1.0/board/${b.id}`).catch(() => null);
      if (full && full.location && full.location.projectId) boardProjects.push({ id: String(full.location.projectId), key: full.location.projectKey, name: full.location.projectName || full.location.displayName });
    }
    const shares = f.sharePermissions || [];
    const subs = ((f.subscriptions && f.subscriptions.items) || []).filter((s) => !(s.user && s.user.accountId === L.accountId));
    const stars = Math.max(0, (f.favouritedCount || 0) - (f.favourite ? 1 : 0));
    if (!shares.length && !boards.length && !subs.length) {
      privateCount += 1;
      return;
    }
    const projectShares = shares.filter((s) => s.type === 'project' && s.project).map((s) => ({ id: String(s.project.id), key: s.project.key, name: s.project.name }));
    const projects = [...new Map([...projectShares, ...boardProjects].map((p) => [p.id, p])).values()];
    const why = [];
    if (boards.length) why.push(boards.length === 1 ? `Drives the ${boards[0].name}${/board$/i.test(boards[0].name) ? '' : ' board'}` : `Drives ${boards.length} boards`);
    const sh = shareText(shares);
    if (sh.length) why.push(`shared with ${listText(sh)}`);
    if (subs.length) why.push(`${plural(subs.length, 'e-mail subscription')}`);
    else if (stars > 1) why.push(`starred by ${plural(stars, 'person', 'people')}`);
    const text = why.join('; ');
    items.push({
      id: itemId('filter', f.id),
      kind: 'filter',
      objectId: String(f.id),
      title: f.name,
      url: `/issues/?filter=${f.id}`,
      container: projects[0] ? { type: 'project', ...projects[0] } : null,
      why: `${text.charAt(0).toUpperCase()}${text.slice(1)}.`,
      facts: { projectIds: projects.map((p) => p.id), projectKeys: projects.map((p) => p.key), boards: boards.map((b) => ({ id: b.id, name: b.name })), subscriptions: subs.length, jql: f.jql || null },
      candidates: [],
    });
  });
  ctx.stats.privateFilters = privateCount;
  return items;
}

async function collectDashboards(ctx) {
  const L = ctx.leaver;
  const items = [];
  let privateCount = 0;
  let startAt = 0;
  const all = [];
  for (;;) {
    const page = await jira('GET', route`/rest/api/3/dashboard/search?${qs({ accountId: L.accountId, expand: 'owner,sharePermissions', maxResults: 50, startAt })}`);
    all.push(...(page.values || []));
    if (page.isLast || !(page.values || []).length) break;
    if (all.length >= LIMITS.dashboards) {
      capped(ctx, 'dashboard', LIMITS.dashboards);
      break;
    }
    startAt += page.values.length;
  }
  for (const d of all) {
    if (!d.owner || d.owner.accountId !== L.accountId) continue;
    const shares = d.sharePermissions || [];
    if (!shares.length) {
      privateCount += 1;
      continue;
    }
    const projects = shares.filter((s) => s.type === 'project' && s.project).map((s) => ({ id: String(s.project.id), key: s.project.key, name: s.project.name }));
    items.push({
      id: itemId('dashboard', d.id),
      kind: 'dashboard',
      objectId: String(d.id),
      title: d.name,
      url: `/jira/dashboards/${d.id}`,
      container: projects[0] ? { type: 'project', ...projects[0] } : null,
      why: `Shared with ${listText(shareText(shares))}.`,
      facts: { projectIds: projects.map((p) => p.id), projectKeys: projects.map((p) => p.key) },
      candidates: [],
    });
  }
  ctx.stats.privateDashboards = privateCount;
  return items;
}

/* -------------------------------------------------- pages, space admins -- */

async function collectPages(ctx) {
  const L = ctx.leaver;
  const items = [];
  let personal = 0;
  const found = [];
  const seen = new Set();
  let cursor = null;
  const scope = ctx.scoped ? demoScope() : null;
  const spaceFilter = scope && scope.confluence.size ? ` AND space IN (${[...scope.confluence].map((k) => `"${k}"`).join(',')})` : '';
  const cql = `type = page AND owner = "${L.accountId}"${spaceFilter} ORDER BY lastmodified DESC`;
  for (;;) {
    const r = await confluence('GET', route`/wiki/rest/api/search?${qs({ cql, limit: 50, cursor, expand: 'content.space,content.version' })}`);
    let added = 0;
    for (const c of (r.results || []).map((x) => x.content)) {
      if (!c || !c.id || c.type !== 'page' || seen.has(String(c.id))) continue;
      seen.add(String(c.id));
      found.push(c);
      added += 1;
    }
    cursor = nextCursor(r);
    if (!added || !cursor) break;
    if (found.length >= LIMITS.pages) {
      capped(ctx, 'page', LIMITS.pages);
      break;
    }
  }
  for (const p of found) {
    if (!p.space || p.space.type === 'personal') {
      personal += 1;
      continue;
    }
    items.push({
      id: itemId('page', p.id),
      kind: 'page',
      objectId: String(p.id),
      title: p.title,
      url: `/wiki${(p._links && p._links.webui) || `/pages/${p.id}`}`,
      container: { type: 'space', id: String(p.space.id), key: p.space.key, name: p.space.name },
      why: `Page owner in the ${p.space.name} space.`,
      facts: { spaceId: String(p.space.id), spaceKey: p.space.key, version: p.version ? p.version.number : null },
      candidates: [],
    });
  }
  // Evidence: who else worked on each page (Teamwork Graph), ranked by their edits (page history).
  await mapLimit(ctx.quick ? [] : items.slice(0, LIMITS.pageEvidence), 4, async (item) => {
    let edits = new Map();
    let authors = new Set();
    try {
      const v = await confluence('GET', route`/wiki/api/v2/pages/${item.objectId}/versions?${qs({ limit: 25, 'body-format': 'storage' })}`);
      ({ edits, authors } = contentEdits(v.results || []));
    } catch (e) {
      // history is optional evidence
    }
    const contributors = await ctx.tg.pageContributors(item.objectId);
    // Someone whose only versions left the text alone (an owner or title change) did not work on the page.
    const ids = [...new Set([...contributors.map((c) => c.accountId), ...edits.keys()])].filter((id) => edits.has(id) || !authors.has(id));
    const people = [];
    for (const id of ids) {
      const u = await human(id, L.accountId);
      if (!u) continue;
      const n = edits.get(id) || 0;
      const viaGraph = contributors.some((c) => c.accountId === id);
      people.push({
        accountId: u.accountId,
        name: u.name,
        source: 'contributor',
        graph: viaGraph,
        edits: n,
        reason: n ? `Edited this page ${n === 1 ? 'once' : `${n} times`}${viaGraph ? ' (Teamwork Graph contributor)' : ''}` : 'Contributed to this page (Teamwork Graph)',
      });
    }
    people.sort((a, b) => b.edits - a.edits || a.name.localeCompare(b.name));
    item.candidates = people.slice(0, 3);
    const editors = people.length;
    if (editors) item.why = `Page owner in the ${item.container.name} space; ${plural(editors, 'other person', 'other people')} edited it.`;
  });
  ctx.stats.personalPages = personal;
  return items;
}

async function adminRoleId() {
  const r = await confluence('GET', route`/wiki/api/v2/space-roles?${qs({ limit: 50 })}`);
  const admin = (r.results || []).find((x) => /^admin$/i.test(x.name));
  return admin ? admin.id : null;
}

async function collectSpaces(ctx, pageItems) {
  const L = ctx.leaver;
  const first = firstName(L.name);
  const items = [];
  let roleId;
  try {
    roleId = await adminRoleId();
  } catch (e) {
    ctx.notes.push(`Space admins were not checked: Confluence space roles are not available (${e.message.slice(0, 100)}).`);
    return items;
  }
  if (!roleId) return items;
  const scope = ctx.scoped ? demoScope() : null;
  const spaces = [];
  let cursor;
  do {
    const params = { type: 'global', status: 'current', limit: 100, cursor };
    if (scope && scope.confluence.size) params.keys = [...scope.confluence];
    const r = await confluence('GET', route`/wiki/api/v2/spaces?${qs(params)}`);
    spaces.push(...(r.results || []));
    const next = r._links && r._links.next;
    cursor = next ? new URLSearchParams(next.split('?')[1]).get('cursor') : null;
  } while (cursor && spaces.length < LIMITS.spaces);
  if (cursor) ctx.notes.push(`Space admins were checked in the first ${spaces.length} spaces only.`);

  await mapLimit(spaces, 5, async (s) => {
    const r = await confluence('GET', route`/wiki/api/v2/spaces/${s.id}/role-assignments?${qs({ 'role-id': roleId, limit: 100 })}`).catch(() => null);
    if (!r) return;
    const admins = (r.results || []).filter((a) => a.roleId === roleId);
    if (!admins.some((a) => a.principal.principalType === 'USER' && a.principal.principalId === L.accountId)) return;
    if (admins.some((a) => a.principal.principalType === 'GROUP')) return;
    for (const a of admins) {
      if (a.principal.principalType !== 'USER' || a.principal.principalId === L.accountId) continue;
      if (await human(a.principal.principalId, L.accountId)) return; // another person is an admin
    }
    // Evidence: the team linked to the space, then whoever edited most of the leaver's pages there.
    const candidates = await linkedTeamCandidates(ctx, `ari:cloud:confluence:${ctx.cloudId}:space/${s.id}`, `the ${s.name} space`);
    const tally = new Map();
    for (const p of pageItems.filter((x) => x.container && x.container.id === String(s.id))) {
      for (const c of p.candidates || []) {
        const t = tally.get(c.accountId) || { ...c, pages: 0, edits: 0 };
        t.pages += 1;
        t.edits += c.edits || 0;
        tally.set(c.accountId, t);
      }
    }
    const pagesHere = pageItems.filter((x) => x.container && x.container.id === String(s.id)).length;
    const contributors = [...tally.values()].sort((a, b) => b.pages - a.pages || b.edits - a.edits);
    // Team members who also edited the pages come first.
    candidates.sort((a, b) => (tally.get(b.accountId)?.edits || 0) - (tally.get(a.accountId)?.edits || 0));
    for (const c of contributors.slice(0, 2)) {
      candidates.push({ accountId: c.accountId, name: c.name, source: 'contributor', reason: `Edited ${c.pages} of ${first}'s ${plural(pagesHere, 'page')} in this space` });
    }
    items.push({
      id: itemId('space-admin', s.id),
      kind: 'space-admin',
      objectId: String(s.id),
      title: s.name,
      url: `/wiki/spaces/${s.key}`,
      container: { type: 'space', id: String(s.id), key: s.key, name: s.name },
      why: `${first} is the only person named as an admin of this space. Without ${first}, only site admins can change its permissions.`,
      facts: { spaceKey: s.key, roleId },
      candidates,
    });
  });
  ctx.stats.spaces = spaces.length;
  return items;
}

/* -------------------------------------------------------------- approvals -- */

async function collectApprovals(ctx) {
  const L = ctx.leaver;
  const first = firstName(L.name);
  const items = [];
  const fields = await jira('GET', route`/rest/api/3/field/search?${qs({ type: 'custom', query: 'Approvers', maxResults: 20 })}`).catch(() => ({ values: [] }));
  const approverFields = (fields.values || []).filter((f) => /approvers/i.test(f.name) && f.schema && /multiuserpicker/.test(f.schema.custom || ''));
  for (const field of approverFields) {
    const jql = `cf[${field.schema.customId}] = "${L.accountId}" AND statusCategory != Done ORDER BY created ASC`;
    const r = await jira('POST', route`/rest/api/3/search/jql`, { jql, fields: ['summary', 'reporter', 'project', 'created'], maxResults: LIMITS.approvals });
    await mapLimit(r.issues || [], 4, async (issue) => {
      const ap = await jira('GET', route`/rest/servicedeskapi/request/${issue.key}/approval`).catch(() => null);
      for (const a of (ap && ap.values) || []) {
        if (a.finalDecision !== 'pending') continue;
        const mine = (a.approvers || []).find((x) => x.approver && x.approver.accountId === L.accountId && x.approverDecision === 'pending');
        if (!mine) continue;
        const p = issue.fields.project;
        items.push({
          id: itemId('approval', `${issue.id}-${a.id}`),
          kind: 'approval',
          objectId: `${issue.id}-${a.id}`,
          title: `${issue.key} ${issue.fields.summary}`,
          url: `/browse/${issue.key}`,
          container: { type: 'project', id: String(p.id), key: p.key, name: p.name },
          why: `Waiting for ${first}'s approval${a.name && !/^waiting for approval$/i.test(a.name) ? ` (${a.name})` : ''}. The request cannot move on until someone decides.`,
          facts: {
            issueKey: issue.key,
            issueId: String(issue.id),
            approvalId: String(a.id),
            fieldId: field.id,
            reporterId: issue.fields.reporter ? issue.fields.reporter.accountId : null,
            excludeIds: issue.fields.reporter ? [issue.fields.reporter.accountId] : [],
          },
          candidates: [],
        });
      }
    });
  }
  return items;
}

/* -------------------------------------------------------- manual checks -- */

function manualItems(ctx, hardware, record) {
  const L = ctx.leaver;
  const first = firstName(L.name);
  const items = [
    {
      id: itemId('automation', 'all'),
      kind: 'automation',
      objectId: 'all',
      title: 'Automation flows',
      url: '/jira/settings/automation',
      why: `Apps cannot see automation flows. In Jira admin settings > System > Global automation, filter Owned by ${L.name}, then choose ••• > Transfer User.`,
      facts: {},
      candidates: [],
    },
  ];
  for (const h of hardware) {
    items.push({
      id: itemId('hardware', h.objectKey),
      kind: 'hardware',
      objectId: h.objectKey,
      title: `${h.label} (${h.typeName.replace(/s$/, '').toLowerCase()})`,
      url: `/jira/assets/object/${h.objectId}`,
      why: `Listed for ${first} in Assets.`,
      facts: { objectKey: h.objectKey, objectId: h.objectId },
      candidates: [],
    });
  }
  return items;
}

/* ------------------------------------------------------------------ scan -- */

/**
 * Scan everything a person owns.
 * @returns {{ items, notes, stats, teams }}
 */
export async function scanPerson({ leaver, record, cloudId, graphAs, quick = false, scoped = true }) {
  const ctx = { leaver, cloudId, graphAs, quick, scoped, notes: [], stats: { graphCalls: 0 } };
  ctx.tg = graphReader(ctx);
  const t0 = Date.now();
  const projects = await allProjects(ctx);
  const results = await Promise.all([
    collectProjects(ctx, projects).catch((e) => fail(ctx, 'projects', e)),
    collectComponents(ctx, projects).catch((e) => fail(ctx, 'components', e)),
    collectFilters(ctx).catch((e) => fail(ctx, 'filters', e)),
    collectDashboards(ctx).catch((e) => fail(ctx, 'dashboards', e)),
    collectApprovals(ctx).catch((e) => fail(ctx, 'approvals', e)),
  ]);
  const pages = await collectPages(ctx).catch((e) => fail(ctx, 'pages', e));
  const spaces = await collectSpaces(ctx, pages).catch((e) => fail(ctx, 'space admins', e));
  const hardware = await hardwareFor(record).catch(() => []);
  const teams = quick ? [] : (await ctx.tg.userTeams(leaver.accountId)).map((t) => t.displayName);
  let items = [...results.flat(), ...pages, ...spaces, ...manualItems(ctx, hardware, record)];
  const before = items.length;
  if (scoped) items = items.filter((i) => inScope(i));
  if (items.length < before) ctx.stats.outOfScope = before - items.length;
  ctx.stats.ms = Date.now() - t0;
  return { items, notes: ctx.notes, stats: ctx.stats, teams };
}

function fail(ctx, what, e) {
  console.error(`scan ${what}`, e);
  ctx.notes.push(`Could not check ${what}: ${String(e.message || e).slice(0, 160)}`);
  ctx.stats.failed = [...(ctx.stats.failed || []), what];
  return [];
}
