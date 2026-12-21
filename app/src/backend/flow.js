// The life of one offboarding request: plan → schedule → (date changes, re-checks) → run → receipt.
import { getPlan, savePlan, getConfig, addDue, removeDue, takeLock, releaseLock } from './store.js';
import { readRequest, identify, isJiraAdmin, getUser } from './people.js';
import { scanPerson } from './scan.js';
import { handOver } from './handover.js';
import { pushJob } from './jobs.js';
import { isProtected } from './guard.js';
import { jira, route, baseUrl } from './api.js';
import { buildPlan, mergeScan, doneCheck, stateAfterRun, counts, firstName, moreLine } from '../engine/plan.js';
import { runAtFor, formatWhenWithZone, formatDay, isValidTimeZone } from '../engine/schedule.js';
import { receiptDoc, receiptLine, doneNoteDoc } from '../engine/receipt.js';
import { STATE, STATUS, isAuto, isManual, plural } from '../engine/model.js';

export const PROPERTY = 'lastday.handover';
const now = () => new Date().toISOString();

/** The request fields a plan keeps. */
const requestOf = (r) => ({
  issueId: r.issueId,
  key: r.key,
  summary: r.summary,
  projectId: r.projectId,
  projectKey: r.projectKey,
  requestTypeId: r.requestTypeId,
  requestTypeName: r.requestTypeName,
  lastDay: r.lastDay,
  status: r.status,
  fieldIds: r.fieldIds,
});

/** Canceled, declined or otherwise closed without being done. */
export const isClosedWithoutDoing = (status, resolution) =>
  /cancel|declin|reject|withdr/i.test(`${status && status.name} ${resolution || ''}`);

const history = (plan, text, extra = {}) => {
  plan.history = [...(plan.history || []), { at: now(), text, ...extra }].slice(-40);
};

/** Keep the Done check's issue property in step with the plan. */
export async function writeProperty(plan) {
  const value = doneCheck(plan);
  await jira('PUT', route`/rest/api/3/issue/${plan.request.issueId}/properties/${PROPERTY}`, value);
  return value;
}

async function persist(plan) {
  const saved = await savePlan(plan);
  await writeProperty(saved);
  return saved;
}

/* ----------------------------------------------------------------- intake -- */

/** Is this request one Last Day watches? */
export function watches(cfg, req) {
  return (cfg.watched || []).some((w) => String(w.projectId) === String(req.projectId) && String(w.requestTypeId) === String(req.requestTypeId));
}

/** Create the "preparing" plan (so the panel and the Done check appear at once) and queue the scan. */
export async function startPlan(issueIdOrKey, { reason }) {
  const req = await readRequest(issueIdOrKey);
  let plan = await getPlan(req.issueId);
  if (!plan) {
    plan = { v: 1, request: requestOf(req), leaver: null, manager: null, state: STATE.preparing, items: [], history: [], notes: [] };
    history(plan, reason);
    plan = await persist(plan);
  }
  await pushJob({ type: 'scan', issueId: req.issueId });
  return plan;
}

/* ------------------------------------------------------------------- scan -- */

/** Queue consumer: work out who is leaving and what they own, then build or merge the plan. */
export async function scanJob({ issueId, chosen }) {
  const cfg = await getConfig();
  const req = await readRequest(issueId);
  let plan = (await getPlan(issueId)) || { v: 1, request: requestOf(req), state: STATE.preparing, items: [], history: [] };
  plan.request = { ...requestOf(req) };
  const id = await identify(req, { chosen: chosen || plan.leaverChosen || null });
  if (chosen) plan.leaverChosen = chosen;

  if (!id.leaver || isProtected(id.leaver.accountId) || id.leaver.accountType !== 'atlassian') {
    const why = id.leaver && isProtected(id.leaver.accountId) ? ['This account is protected on the demo site.'] : [];
    plan = { ...plan, state: STATE.unknownPerson, progress: null, leaver: null, manager: id.manager, leaverCandidates: id.candidates || [], notes: [...why, ...id.notes], items: [] };
    history(plan, 'Could not tell who is leaving');
    return persist(plan);
  }

  const leaver = { accountId: id.leaver.accountId, name: id.leaver.name, timeZone: isValidTimeZone(id.leaver.timeZone) ? id.leaver.timeZone : null, active: id.leaver.active };
  const scan = await scanPerson({ leaver, record: id.record, cloudId: cfg.cloudId, graphAs: cfg.actingAdmin && cfg.actingAdmin.accountId });
  const at = now();
  const samePerson = plan.leaver && plan.leaver.accountId === leaver.accountId && (plan.items || []).length;
  if (samePerson) {
    plan = mergeScan({ ...plan, manager: id.manager }, scan.items, { scannedAt: at });
    if ([STATE.handedOver, STATE.done].includes(plan.state) && counts(plan).planned + counts(plan).needsOwner > 0) plan.state = STATE.ready;
  } else {
    const fresh = buildPlan({ request: plan.request, leaver, manager: id.manager, items: scan.items, scannedAt: at });
    plan = { ...plan, ...fresh, history: [...(plan.history || []), ...fresh.history] };
  }
  if ([STATE.preparing, STATE.unknownPerson].includes(plan.state)) plan.state = STATE.ready;
  if (isClosedWithoutDoing(req.status, req.resolution)) plan.state = STATE.canceled;
  plan.leaver = leaver;
  plan.manager = id.manager || null;
  plan.leaverHow = id.how;
  plan.leaverCandidates = [];
  plan.record = id.record && !id.record.ambiguous ? { objectKey: id.record.objectKey, name: id.record.name, manager: id.record.manager ? id.record.manager.name : null } : null;
  plan.teams = scan.teams || [];
  plan.notes = [...(id.notes || []), ...(scan.notes || [])];
  plan.stats = scan.stats;
  plan.progress = null;
  return persist(plan);
}

/* -------------------------------------------------------------- schedule -- */

export async function schedule(issueId, admin) {
  const plan = await getPlan(issueId);
  if (!plan || ![STATE.ready, STATE.attention].includes(plan.state)) throw new Error('This handover cannot be scheduled right now. Refresh the panel.');
  const c = counts(plan);
  if (c.needsOwner) throw new Error(`Choose a new owner for ${plural(c.needsOwner, 'thing')} first.`);
  if (!plan.request.lastDay) throw new Error('The request has no last working day yet.');
  const cfg = await getConfig();
  const tz = plan.leaver.timeZone || (plan.manager && plan.manager.timeZone) || 'UTC';
  const runAt = runAtFor(plan.request.lastDay, tz, cfg.runTime);
  if (plan.runAt) await removeDue(plan.runAt, issueId);
  plan.state = STATE.scheduled;
  plan.runAt = runAt;
  plan.runTimeZone = tz;
  plan.approvedBy = { accountId: admin.accountId, name: admin.name, at: now() };
  history(plan, `Scheduled by ${admin.name} for ${formatWhenWithZone(runAt, tz)}`, { by: admin.name, byId: admin.accountId });
  await addDue(runAt, issueId);
  return persist(plan);
}

export async function unschedule(issueId, admin) {
  const plan = await getPlan(issueId);
  if (!plan || plan.state !== STATE.scheduled) throw new Error('This handover is not scheduled.');
  await removeDue(plan.runAt, issueId);
  plan.state = STATE.ready;
  plan.runAt = null;
  history(plan, `Schedule canceled by ${admin.name}`, { by: admin.name, byId: admin.accountId });
  return persist(plan);
}

/** HR changed the last working day: a scheduled handover follows it. */
export async function lastDayChanged(issueId, newDay, byName, byId = null) {
  const plan = await getPlan(issueId);
  if (!plan) return null;
  const old = plan.request.lastDay;
  if (old === newDay) return plan;
  plan.request = { ...plan.request, lastDay: newDay };
  const who = byName ? ` by ${byName}` : '';
  if (plan.state === STATE.scheduled && newDay) {
    const cfg = await getConfig();
    await removeDue(plan.runAt, issueId);
    plan.runAt = runAtFor(newDay, plan.runTimeZone, cfg.runTime);
    await addDue(plan.runAt, issueId);
    history(plan, `Last working day changed from ${formatDay(old)} to ${formatDay(newDay)}${who}. The handover moved to ${formatWhenWithZone(plan.runAt, plan.runTimeZone)}.`, { by: byName, byId });
  } else if (plan.state === STATE.scheduled && !newDay) {
    await removeDue(plan.runAt, issueId);
    plan.state = STATE.ready;
    plan.runAt = null;
    history(plan, `Last working day removed${who}. The handover is no longer scheduled.`, { by: byName, byId });
  } else {
    history(plan, `Last working day changed to ${newDay ? formatDay(newDay) : 'none'}${who}.`, { by: byName, byId });
  }
  return persist(plan);
}

/** The request was canceled or declined: nothing will run. Reopened: back to ready. */
export async function statusChanged(issueId, status, resolution) {
  const plan = await getPlan(issueId);
  if (!plan) return null;
  plan.request = { ...plan.request, status };
  if (isClosedWithoutDoing(status, resolution)) {
    if ([STATE.done, STATE.handedOver, STATE.canceled].includes(plan.state)) return savePlan(plan);
    if (plan.state === STATE.scheduled) await removeDue(plan.runAt, issueId);
    plan.state = STATE.canceled;
    plan.runAt = null;
    history(plan, `Request ${String(status.name).toLowerCase()}: the handover will not run.`);
    return persist(plan);
  }
  if (plan.state === STATE.canceled && status && status.category !== 'done') {
    plan.state = STATE.ready;
    history(plan, `Request reopened (${status.name}). Schedule the handover again when ready.`);
    return persist(plan);
  }
  return savePlan(plan);
}

/* ------------------------------------------------------------ panel edits -- */

export async function changeOwner(issueId, itemIdValue, accountId, admin) {
  const plan = await getPlan(issueId);
  if (!plan) throw new Error('No plan for this request.');
  if ([STATE.running, STATE.done, STATE.canceled].includes(plan.state)) throw new Error('The plan cannot change now.');
  const item = plan.items.find((i) => i.id === itemIdValue);
  if (!item || !isAuto(item)) throw new Error('That item is not in the plan.');
  if (item.status === STATUS.done) throw new Error('That one is already handed over.');
  const u = await getUser(accountId);
  if (!u || !u.active || u.accountType !== 'atlassian') throw new Error('Choose an active person.');
  if (u.accountId === plan.leaver.accountId) throw new Error(`${plan.leaver.name} is the person leaving.`);
  if (((item.facts && item.facts.excludeIds) || []).includes(u.accountId)) throw new Error(`${u.name} raised that request, so they cannot approve it.`);
  const before = item.successor ? item.successor.name : 'nobody';
  item.successor = { accountId: u.accountId, name: u.name, source: 'person', reason: `Chosen by ${admin.name}`, by: admin.name, byId: admin.accountId };
  if ([STATUS.needsOwner, STATUS.failed].includes(item.status)) item.status = STATUS.planned;
  history(plan, `${admin.name} changed the new owner of ${item.title} from ${before} to ${u.name}`, { by: admin.name, byId: admin.accountId });
  return persist(plan);
}

export async function tick(issueId, itemIdValue, checked, admin) {
  const plan = await getPlan(issueId);
  if (!plan) throw new Error('No plan for this request.');
  const item = plan.items.find((i) => i.id === itemIdValue);
  if (!item || !isManual(item)) throw new Error('That item is not a manual check.');
  item.status = checked ? STATUS.checked : STATUS.open;
  item.result = checked ? { ok: true, by: admin.name, byId: admin.accountId, at: now(), text: `Ticked by ${admin.name}` } : null;
  history(plan, `${admin.name} ${checked ? 'ticked' : 'unticked'} ${item.title}`, { by: admin.name, byId: admin.accountId });
  const before = plan.state;
  if ([STATE.handedOver, STATE.done].includes(plan.state)) plan.state = stateAfterRun(plan);
  // The last tick completes the handover: say so once on the request, next to the receipt.
  if (before === STATE.handedOver && plan.state === STATE.done && plan.lastRun && !plan.lastRun.doneNoteId) {
    try {
      plan.lastRun.doneNoteId = await postNote(plan.request.issueId, doneNoteDoc(plan, { baseUrl: await baseUrl().catch(() => null) }));
      history(plan, 'Everything has a new owner. Last Day posted a closing note on the request.');
    } catch (e) {
      console.error('done note', e);
    }
  }
  return persist(plan);
}

export async function chooseLeaver(issueId, accountId, admin) {
  const u = await getUser(accountId);
  if (!u || !u.active || u.accountType !== 'atlassian') throw new Error('Choose an active person.');
  const plan = (await getPlan(issueId)) || null;
  if (plan && [STATE.running, STATE.scheduled, STATE.done, STATE.handedOver].includes(plan.state)) throw new Error('The person cannot change now.');
  const chosen = { accountId: u.accountId, by: admin.name, byId: admin.accountId };
  if (plan) {
    plan.leaverChosen = chosen;
    plan.state = STATE.preparing;
    history(plan, `${admin.name} chose ${u.name} as the person leaving`, { by: admin.name, byId: admin.accountId });
    await persist(plan);
  }
  await pushJob({ type: 'scan', issueId: String(issueId), chosen });
}

/* -------------------------------------------------------------------- run -- */

/** Post an internal comment (agents only) on the request; returns its id. */
async function postNote(issueId, doc) {
  const c = await jira('POST', route`/rest/api/3/issue/${issueId}/comment`, {
    body: doc,
    properties: [{ key: 'sd.public.comment', value: { internal: true } }],
  });
  return c && c.id;
}

async function postReceipt(plan, run) {
  return postNote(plan.request.issueId, receiptDoc(plan, { ...run, baseUrl: await baseUrl().catch(() => null), timeZone: plan.runTimeZone }));
}

/**
 * Queue consumer: run a handover.
 * trigger 'scheduled' (the 5-minute scheduler) or 'now' (a Jira admin clicked Run now).
 */
export async function runJob({ issueId, trigger, by }) {
  const owner = `${trigger}-${Date.now()}`;
  if (!(await takeLock(issueId, owner))) {
    console.log(`run ${issueId}: another run holds the lock`);
    return null;
  }
  try {
    let plan = await getPlan(issueId);
    if (!plan || !plan.leaver) return null;
    if (trigger === 'scheduled') {
      if (plan.state !== STATE.scheduled) {
        await removeDue(plan.runAt, issueId);
        return plan;
      }
      if (Date.parse(plan.runAt) > Date.now() + 60 * 1000) return plan; // moved later since it was queued
    }
    const approver = trigger === 'now' ? by : plan.approvedBy;
    if (!approver || !(await isJiraAdmin(approver.accountId))) {
      if (plan.runAt) await removeDue(plan.runAt, issueId);
      plan.state = STATE.attention;
      plan.progress = null;
      history(plan, `Not run: ${approver ? approver.name : 'the person who scheduled it'} is no longer a Jira admin. A Jira admin must schedule it again.`);
      return persist(plan);
    }
    const req = await readRequest(issueId);
    const closed = isClosedWithoutDoing(req.status, req.resolution);
    const moved = trigger === 'scheduled' && req.lastDay && req.lastDay !== plan.request.lastDay;
    if (closed || moved) {
      if (plan.progress) await savePlan({ ...plan, progress: null });
      return closed ? statusChanged(issueId, req.status, req.resolution) : lastDayChanged(issueId, req.lastDay, null);
    }

    plan.state = STATE.running;
    plan.progress = `Checking again what ${firstName(plan.leaver.name)} owns`;
    history(plan, trigger === 'now' ? `${approver.name} started the handover now` : 'Scheduled handover started', trigger === 'now' ? { by: approver.name, byId: approver.accountId } : {});
    plan = await savePlan(plan);

    // Re-check first: things created during the notice period join the plan by the same rules.
    const cfg = await getConfig();
    const scan = await scanPerson({ leaver: plan.leaver, record: plan.record, cloudId: cfg.cloudId, graphAs: cfg.actingAdmin && cfg.actingAdmin.accountId });
    plan = mergeScan(plan, scan.items, { scannedAt: now() });
    plan.notes = scan.notes;
    plan.stats = scan.stats;

    const todo = plan.items.filter((i) => isAuto(i) && [STATUS.planned, STATUS.failed].includes(i.status) && i.successor);
    let n = 0;
    for (const item of todo) {
      const r = await handOver(item, { leaver: plan.leaver });
      const i = plan.items.findIndex((x) => x.id === item.id);
      plan.items[i] = { ...plan.items[i], status: r.status, result: r.result };
      n += 1;
      plan.progress = `Handed over ${n} of ${todo.length}`;
      if (n % 3 === 0) plan = await savePlan(plan);
    }
    const at = now();
    plan.state = stateAfterRun(plan);
    plan.progress = null;
    if (plan.runAt) await removeDue(plan.runAt, issueId);
    plan.lastRun = { at, trigger, by: { accountId: approver.accountId, name: approver.name } };
    history(plan, `Handover ran: ${receiptLine(plan)}`);
    if (moreLine(plan)) history(plan, moreLine(plan));
    try {
      plan.lastRun.commentId = await postReceipt(plan, { at, approvedBy: approver, trigger });
    } catch (e) {
      console.error('receipt comment', e);
      history(plan, `The receipt comment could not be posted: ${e.message.slice(0, 120)}`);
    }
    return persist(plan);
  } finally {
    await releaseLock(issueId, owner);
  }
}

/** Scheduler: queue every handover whose time has come. */
export async function queueDue(list) {
  for (const d of list) {
    await pushJob({ type: 'run', issueId: d.issueId, trigger: 'scheduled' });
  }
  return list.length;
}
