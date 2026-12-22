// Jira events, the 5-minute scheduler and the queue consumer.
import { getConfig, getPlan, deletePlan, removeDue, dueNow, rememberCloudId } from './store.js';
import { readRequest, getUser } from './people.js';
import { cloudIdFrom } from './api.js';
import { pushJob } from './jobs.js';
import { startPlan, watches, scanJob, runJob, lastDayChanged, statusChanged, queueDue, writeProperty } from './flow.js';
import { savePlan } from './store.js';
import { STATE, plural } from '../engine/model.js';

/** A request was raised. Only watched request types matter. */
export async function onIssueCreated(event, context) {
  await rememberCloudId(cloudIdFrom(context));
  const cfg = await getConfig();
  if (!(cfg.watched || []).length) return;
  const projectId = event.issue && event.issue.fields && event.issue.fields.project && event.issue.fields.project.id;
  if (projectId && !cfg.watched.some((w) => String(w.projectId) === String(projectId))) return;
  const req = await readRequest(event.issue.id);
  if (!watches(cfg, req)) return;
  console.log(`request ${req.key}: watched (${req.requestTypeName}); planning`);
  await startPlan(req.issueId, { reason: `${req.requestTypeName || 'Offboarding'} request raised` });
}

/** A tracked request changed: last working day, status, or who is leaving. */
export async function onIssueUpdated(event, context) {
  const issueId = event.issue && event.issue.id;
  if (!issueId) return;
  const plan = await getPlan(issueId);
  if (!plan) return;
  await rememberCloudId(cloudIdFrom(context));
  const changes = (event.changelog && event.changelog.items) || [];
  const ids = plan.request.fieldIds || {};
  const who = event.atlassianId ? (await getUser(event.atlassianId).catch(() => null)) : null;
  const touched = (f) => f && changes.some((c) => c.fieldId === f || c.field === f);
  if (!changes.length) return;
  const req = await readRequest(issueId);
  if (touched(ids.lastDay)) {
    console.log(`request ${req.key}: last working day is now ${req.lastDay}`);
    await lastDayChanged(issueId, req.lastDay, who && who.name, who && who.accountId);
  }
  if (touched('status')) {
    console.log(`request ${req.key}: status ${req.status && req.status.name}`);
    await statusChanged(issueId, req.status, req.resolution);
  }
  if (touched('summary') || touched(ids.leaverUser) || touched(ids.leaverAssets)) {
    const fresh = await getPlan(issueId);
    if (fresh && [STATE.ready, STATE.unknownPerson, STATE.attention, STATE.preparing].includes(fresh.state)) {
      console.log(`request ${req.key}: the person changed; checking again`);
      await pushJob({ type: 'scan', issueId: String(issueId) });
    }
  }
}

export async function onIssueDeleted(event) {
  const issueId = event.issue && event.issue.id;
  if (!issueId) return;
  const plan = await getPlan(issueId);
  if (!plan) return;
  if (plan.runAt) await removeDue(plan.runAt, issueId);
  await deletePlan(issueId);
}

/** Every 5 minutes: queue the handovers whose time has come. */
export async function onTick(event, context) {
  await rememberCloudId(cloudIdFrom(context));
  const due = await dueNow();
  if (!due.length) return;
  const n = await queueDue(due);
  console.log(`scheduler: ${n} handover${n === 1 ? '' : 's'} due`);
}

/** For the logs: how much the plan leaned on the Teamwork Graph (reads made, owners chosen from its evidence). */
function graphNote(plan) {
  const reads = (plan.stats && plan.stats.graphCalls) || 0;
  const errors = (plan.stats && plan.stats.graphErrors) || 0;
  const hidden = (plan.stats && plan.stats.graphHidden) || 0;
  // Only evidence the graph itself gave counts: page history alone also makes a "contributor".
  const owners = (plan.items || []).filter((i) => i.successor && i.successor.graph).length;
  return reads ? `${reads} Teamwork Graph read${reads === 1 ? '' : 's'}${errors ? ` (${errors} failed)` : ' (all answered)'}${hidden ? `, ${plural(hidden, 'contributor')} the graph could not name` : ''}, ${owners} new owner${owners === 1 ? '' : 's'} from its evidence, ` : '';
}

/** Queue consumer for scans and runs. */
export async function onJob(event, context) {
  const job = (event && event.body) || event || {};
  const t0 = Date.now();
  await rememberCloudId(cloudIdFrom(context)).catch(() => null);
  try {
    if (job.type === 'scan') {
      const plan = await scanJob(job);
      console.log(`scan ${job.issueId}: ${plan.state}, ${(plan.items || []).length} items, ${graphNote(plan)}${Date.now() - t0} ms`);
    } else if (job.type === 'run') {
      const plan = await runJob(job);
      console.log(`run ${job.issueId} (${job.trigger}): ${plan ? plan.state : 'skipped'}, ${Date.now() - t0} ms`);
    } else {
      console.warn(`unknown job ${job.type}`);
    }
  } catch (e) {
    console.error(`job ${job.type} ${job.issueId} failed`, e);
    const plan = await getPlan(job.issueId).catch(() => null);
    if (plan) {
      if ([STATE.preparing, STATE.running].includes(plan.state)) plan.state = job.type === 'run' ? STATE.attention : plan.leaver ? STATE.ready : STATE.unknownPerson;
      plan.progress = null;
      plan.history = [...(plan.history || []), { at: new Date().toISOString(), text: `${job.type === 'run' ? 'Handover' : 'Check'} stopped with an error: ${String(e.message).slice(0, 160)}` }];
      await savePlan(plan);
      await writeProperty(plan).catch(() => null);
    }
  }
}
