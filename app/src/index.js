// Last Day: Forge entry points. Each export is a function module in manifest.yml.
import Resolver from '@forge/resolver';
import * as panel from './backend/panel.js';
import * as admin from './backend/admin.js';
import * as events from './backend/events.js';
import * as actions from './backend/actions.js';
import { firstTour, rememberCloudId } from './backend/store.js';
import { cloudIdFrom } from './backend/api.js';

/** Panel resolvers act on the request the person is looking at, never on a key sent by the browser. */
function onIssue(fn) {
  return async (req) => {
    const issue = req.context.extension && req.context.extension.issue;
    if (!issue || !issue.id) return { error: 'Open an offboarding request to use Last Day here.' };
    try {
      await rememberCloudId(cloudIdFrom(req.context));
      return await fn({ issueId: String(issue.id), issueKey: issue.key, accountId: req.context.accountId, payload: req.payload || {} });
    } catch (e) {
      console.error('panel', e);
      return { error: e.message };
    }
  };
}

/** Admin page resolvers: the module is only shown to Jira admins, and each call checks again. */
function adminPage(fn) {
  return async (req) => {
    try {
      await rememberCloudId(cloudIdFrom(req.context));
      return await fn({ accountId: req.context.accountId, payload: req.payload || {} });
    } catch (e) {
      console.error('admin page', e);
      return { error: e.message };
    }
  };
}

const resolver = new Resolver();
resolver.define('getPanel', onIssue(panel.getPanel));
resolver.define('schedule', onIssue(panel.schedule));
resolver.define('unschedule', onIssue(panel.unschedule));
resolver.define('runNow', onIssue(panel.runNow));
resolver.define('recheck', onIssue(panel.recheck));
resolver.define('changeOwner', onIssue(panel.changeOwner));
resolver.define('tick', onIssue(panel.tick));
resolver.define('chooseLeaver', onIssue(panel.chooseLeaver));
resolver.define('adminStatus', adminPage(admin.adminStatus));
resolver.define('setWatched', adminPage(admin.setWatched));
resolver.define('setRunTime', adminPage(admin.setRunTime));
resolver.define('addDoneCheck', adminPage(admin.addDoneCheck));
resolver.define('removeDoneCheck', adminPage(admin.removeDoneCheck));
// The first-run tour: remembered per person, for the panel and the admin page.
resolver.define('openTour', async (req) => ({ show: await firstTour(req.context.accountId, req.payload && req.payload.which) }));

export const uiResolver = resolver.getDefinitions();

// Jira events, scheduler, queue
export const issueCreated = (event, context) => events.onIssueCreated(event, context);
export const issueUpdated = (event, context) => events.onIssueUpdated(event, context);
export const issueDeleted = (event) => events.onIssueDeleted(event);
export const tick = (event, context) => events.onTick(event, context);
export const jobConsumer = (event, context) => events.onJob(event, context);

// Rovo actions and MCP tools
export const actCheckPerson = actions.checkPerson;
export const actListHandovers = actions.listHandovers;
export const actGetHandover = actions.getHandover;

// Development harness (inert unless LD_HARNESS_KEY is set; stripped from production builds).
export { handler as harness, onUserEvent } from './backend/harness.js';
