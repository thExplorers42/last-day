// Scans and handover runs happen in an async queue consumer (up to 15 minutes each), one at a time
// per request, so a scheduled run and a "Hand over now" can never overlap.
import { Queue } from '@forge/events';

const queue = new Queue({ key: 'lastday-jobs' });

export const QUEUE_NOT_READY = 'Last Day is still starting on this site: its job queue is not ready yet. Try again in a minute.';

/**
 * Push with retries. Right after an install or an update the platform can answer "No consumer found"
 * (HTTP 400) for a minute or two.
 */
async function pushWithRetry(event, delays = [1000, 2000, 3000, 5000]) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await queue.push(event);
    } catch (e) {
      const transient = /^(400|429|5\d\d)\b/.test(String(e.message)) || /No consumer found|rate limit/i.test(String(e.message));
      if (!transient || attempt >= delays.length) throw e;
      console.warn(`queue push: ${e.message}; retrying in ${delays[attempt]} ms`);
      await new Promise((r) => setTimeout(r, delays[attempt]));
    }
  }
}

/** type: 'scan' | 'run'. */
export async function pushJob(body) {
  try {
    await pushWithRetry({ body, concurrency: { key: `req-${body.issueId}`, limit: 1 } });
  } catch (e) {
    console.error(`job ${body.type} ${body.issueId} could not be queued`, e);
    throw new Error(QUEUE_NOT_READY);
  }
}
