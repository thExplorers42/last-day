// The receipt Last Day posts on the request after a run, as an internal comment (Atlassian Document Format).
// Pure functions, unit-tested in test/receipt.test.mjs.
import { STATUS, isManual, isAuto, plural } from './model.js';
import { groupBySuccessor, firstName } from './plan.js';
import { formatWhenWithZone } from './schedule.js';

const text = (t, marks) => (marks ? { type: 'text', text: t, marks } : { type: 'text', text: t });
const strong = [{ type: 'strong' }];
const link = (href) => [{ type: 'link', attrs: { href } }];
const para = (...content) => ({ type: 'paragraph', content: content.filter(Boolean) });
const bullets = (rows) => ({ type: 'bulletList', content: rows.map((r) => ({ type: 'listItem', content: [para(...r)] })) });

const absolute = (baseUrl, url) => {
  if (!url) return null;
  if (/^https?:\/\//.test(url)) return url;
  return baseUrl ? `${baseUrl.replace(/\/$/, '')}${url.startsWith('/') ? '' : '/'}${url}` : null;
};

/** "Project lead of Payments Platform" with a link on the thing's name. */
function thing(item, baseUrl) {
  const href = absolute(baseUrl, item.url);
  const name = href ? text(item.title, link(href)) : text(item.title);
  switch (item.kind) {
    case 'project-lead':
      return [text('Project lead of '), name];
    case 'component-lead':
      return [text('Lead of the '), name, text(' component')];
    case 'project-admin':
      return [text('Admin of '), name];
    case 'space-admin':
      return [text('Admin of the '), name, text(' space')];
    case 'approval':
      return [text('Approval on '), name];
    case 'filter':
      return /^filter\b/i.test(item.title) ? [name] : [text('Filter '), name];
    case 'dashboard':
      return /^dashboard\b/i.test(item.title) ? [name] : [text('Dashboard '), name];
    case 'page':
      return [text('Page '), name];
    case 'hardware':
      return [text('Return '), name];
    default:
      return [name];
  }
}

/**
 * Build the receipt.
 * @param plan the plan after the run
 * @param run { at, approvedBy: {name}, baseUrl, timeZone }
 */
export function receiptDoc(plan, run) {
  const leaver = plan.leaver.name;
  const first = firstName(leaver);
  const tz = run.timeZone || plan.runTimeZone || 'UTC';
  const done = plan.items.filter((i) => isAuto(i) && i.status === STATUS.done);
  const failed = plan.items.filter((i) => isAuto(i) && [STATUS.failed, STATUS.needsOwner].includes(i.status));
  const gone = plan.items.filter((i) => i.status === STATUS.gone);
  const manualOpen = plan.items.filter((i) => isManual(i) && i.status !== STATUS.checked);
  const manualDone = plan.items.filter((i) => isManual(i) && i.status === STATUS.checked);

  const content = [];
  const headline = failed.length
    ? `Ownership handover for ${leaver}: ${plural(done.length, 'thing')} handed over, ${plural(failed.length, 'thing')} still need${failed.length === 1 ? 's' : ''} attention.`
    : done.length
      ? `Ownership handover for ${leaver}: ${plural(done.length, 'thing')} handed over and checked.`
      : `Ownership handover for ${leaver}: nothing needed a new owner.`;
  content.push(para(text(headline, strong)));
  const verb = run.trigger === 'now' ? 'started' : 'scheduled';
  const by = run.approvedBy && run.approvedBy.name ? `, ${verb} by ${run.approvedBy.name}` : '';
  const how =
    done.length || failed.length
      ? `Each change was read back, and checked from the new owner's side where Jira or Confluence can check it. ${first} was the previous owner of everything below.`
      : `${first} owned nothing else that other people depend on.`;
  content.push(para(text(`Ran ${formatWhenWithZone(run.at, tz)}${by}. ${how}`)));

  const doneGroups = groupBySuccessor(done);
  for (const g of doneGroups) {
    content.push(para(text(`${g.name} now has ${plural(g.items.length, 'thing')}:`, strong)));
    content.push(bullets(g.items.map((i) => [...thing(i, run.baseUrl), text(i.result && i.result.text ? `. ${i.result.text}` : '.')])));
  }
  if (failed.length) {
    content.push(para(text('Not handed over yet:', strong)));
    content.push(
      bullets(failed.map((i) => [...thing(i, run.baseUrl), text(`. ${(i.result && i.result.text) || 'No new owner chosen.'}`)])),
    );
  }
  if (gone.length) {
    content.push(para(text(`No longer ${first}'s when Last Day checked again:`, strong)));
    content.push(bullets(gone.map((i) => [...thing(i, run.baseUrl), text('.')])));
  }
  if (manualOpen.length || manualDone.length) {
    content.push(para(text('For a person:', strong)));
    content.push(
      bullets(
        [...manualOpen, ...manualDone].map((i) => [
          ...thing(i, run.baseUrl),
          text(i.status === STATUS.checked ? `. Ticked by ${(i.result && i.result.by) || 'a person'}.` : `. ${i.note || 'Not ticked yet.'}`),
        ]),
      ),
    );
  }
  return { version: 1, type: 'doc', content };
}

/**
 * The closing note, posted once when the last check for a person is ticked.
 * The receipt stays as it was at run time; this note completes the record.
 */
export function doneNoteDoc(plan, { baseUrl } = {}) {
  const first = firstName(plan.leaver.name);
  const manual = plan.items.filter((i) => isManual(i));
  const n = plan.items.filter((i) => isAuto(i) && i.status === STATUS.done).length;
  const content = [para(text(`Ownership handover for ${plan.leaver.name} is complete.`, strong))];
  content.push(
    para(
      text(
        `${plural(n, 'thing')} ${n === 1 ? 'was' : 'were'} handed over and checked in the run (see the handover receipt). The ${manual.length === 1 ? 'check' : `${manual.length} checks`} for a person ${manual.length === 1 ? 'is' : 'are'} now ticked:`,
      ),
    ),
  );
  content.push(bullets(manual.map((i) => [...thing(i, baseUrl), text(`. Ticked by ${(i.result && i.result.by) || 'a person'}.`)])));
  content.push(para(text(`Everything Last Day found for ${first} now has a new owner, so this request can be closed.`)));
  return { version: 1, type: 'doc', content };
}

/** A short plain-text line for logs and the agent. */
export function receiptLine(plan) {
  const done = plan.items.filter((i) => isAuto(i) && i.status === STATUS.done).length;
  const failed = plan.items.filter((i) => isAuto(i) && [STATUS.failed, STATUS.needsOwner].includes(i.status)).length;
  if (failed) return `${done} handed over, ${failed} need attention`;
  return done ? `${done} handed over and checked` : 'nothing needed a new owner';
}
