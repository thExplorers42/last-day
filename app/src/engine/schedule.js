// When a handover runs: the end of the leaver's last working day, in the leaver's own time zone.
// Pure functions (no Forge APIs), unit-tested in test/schedule.test.mjs.

export const DEFAULT_RUN_TIME = '17:30';

const pad = (n) => String(n).padStart(2, '0');

/** Wall-clock parts of an instant in a time zone. */
function partsIn(ms, timeZone) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, s: +p.second };
}

/** How far a zone's wall clock is ahead of UTC at an instant, in ms. */
function offsetAt(ms, timeZone) {
  const whole = Math.floor(ms / 1000) * 1000;
  const p = partsIn(whole, timeZone);
  return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - whole;
}

export function isValidTimeZone(timeZone) {
  if (!timeZone || typeof timeZone !== 'string') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(0);
    return true;
  } catch {
    return false;
  }
}

export function isValidDay(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(day || ''))) return false;
  const d = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === day;
}

export function isValidTime(time) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(time || ''));
}

/**
 * The UTC instant of a wall-clock time on a calendar day in a time zone.
 * zonedTime('2026-12-23', '17:30', 'America/New_York') → '2026-12-23T22:30:00.000Z'.
 * A time that does not exist (skipped by a daylight-saving change) moves forward by the gap.
 */
export function zonedTime(day, time, timeZone) {
  if (!isValidDay(day)) throw new Error(`Not a calendar day: ${day}`);
  if (!isValidTime(time)) throw new Error(`Not a time of day: ${time}`);
  const zone = isValidTimeZone(timeZone) ? timeZone : 'UTC';
  const [y, mo, d] = day.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  const wanted = Date.UTC(y, mo - 1, d, h, mi);
  const DAY = 86400000;
  // The offsets a day either side; a zone changes its offset at most once in that window.
  const before = offsetAt(wanted - DAY, zone);
  const after = offsetAt(wanted + DAY, zone);
  const fits = [...new Set([wanted - before, wanted - after])]
    .filter((t) => t + offsetAt(t, zone) === wanted)
    .sort((a, b) => a - b);
  // A repeated hour takes its first occurrence; a skipped hour moves forward by the gap.
  const guess = fits.length ? fits[0] : wanted - before;
  return new Date(guess).toISOString();
}

/** When the handover for a last working day runs. */
export function runAtFor(lastDay, timeZone, time = DEFAULT_RUN_TIME) {
  return zonedTime(lastDay, isValidTime(time) ? time : DEFAULT_RUN_TIME, timeZone);
}

/** "America/New_York" → "New York"; "UTC" → "UTC". */
export function zoneLabel(timeZone) {
  if (!isValidTimeZone(timeZone)) return 'UTC';
  if (timeZone === 'UTC' || timeZone === 'Etc/UTC') return 'UTC';
  const city = timeZone.split('/').pop().replace(/_/g, ' ');
  return city;
}

/** "Tue 23 Dec at 5:30 pm" in the given zone. */
export function formatWhen(iso, timeZone) {
  if (!iso) return '';
  const zone = isValidTimeZone(timeZone) ? timeZone : 'UTC';
  const date = new Date(iso);
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: zone, weekday: 'short', day: 'numeric', month: 'short' }).format(date).replace(',', '');
  const time = new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', minute: '2-digit', hour12: true })
    .format(date)
    .replace(/\s?AM$/i, ' am')
    .replace(/\s?PM$/i, ' pm');
  return `${day} at ${time}`;
}

/** "Tue 23 Dec at 5:30 pm New York time". */
export function formatWhenWithZone(iso, timeZone) {
  if (!iso) return '';
  const label = zoneLabel(timeZone);
  return `${formatWhen(iso, timeZone)} ${label === 'UTC' ? 'UTC' : `${label} time`}`;
}

/** "Tue 23 Dec" for a calendar day (no time zone shift). */
export function formatDay(day) {
  if (!isValidDay(day)) return String(day || '');
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' })
    .format(new Date(`${day}T12:00:00Z`))
    .replace(',', '');
}

/** The calendar day of an instant in a zone: '2026-12-23'. */
export function dayIn(iso, timeZone) {
  const p = partsIn(Date.parse(iso), isValidTimeZone(timeZone) ? timeZone : 'UTC');
  return `${p.y}-${pad(p.mo)}-${pad(p.d)}`;
}

export function isDue(runAt, now = Date.now()) {
  return Boolean(runAt) && Date.parse(runAt) <= (typeof now === 'number' ? now : Date.parse(now));
}

/** Key used to index scheduled runs so that a prefix query returns them in time order. */
export function dueKey(runAt, issueKey) {
  return `due:${new Date(runAt).toISOString()}:${issueKey}`;
}
