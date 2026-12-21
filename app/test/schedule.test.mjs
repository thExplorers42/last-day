import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  zonedTime,
  runAtFor,
  formatWhen,
  formatWhenWithZone,
  formatDay,
  zoneLabel,
  isDue,
  dueKey,
  dayIn,
  isValidDay,
  isValidTimeZone,
} from '../src/engine/schedule.js';

test('the run time is 5:30 pm on the last day in the leaver\'s zone', () => {
  assert.equal(runAtFor('2026-12-23', 'America/New_York'), '2026-12-23T22:30:00.000Z'); // EST, UTC-5
  assert.equal(runAtFor('2026-07-01', 'America/New_York'), '2026-07-01T21:30:00.000Z'); // EDT, UTC-4
  assert.equal(runAtFor('2026-12-23', 'Europe/London'), '2026-12-23T17:30:00.000Z');
  assert.equal(runAtFor('2026-12-23', 'Asia/Kolkata'), '2026-12-23T12:00:00.000Z'); // UTC+5:30
  assert.equal(runAtFor('2026-12-23', 'Australia/Sydney'), '2026-12-23T06:30:00.000Z'); // AEDT, UTC+11
});

test('a configured time of day is used; a bad one falls back to 17:30', () => {
  assert.equal(runAtFor('2026-12-23', 'Europe/London', '18:00'), '2026-12-23T18:00:00.000Z');
  assert.equal(runAtFor('2026-12-23', 'Europe/London', 'evening'), '2026-12-23T17:30:00.000Z');
});

test('an unknown time zone is treated as UTC', () => {
  assert.equal(isValidTimeZone('Mars/Olympus'), false);
  assert.equal(runAtFor('2026-12-23', 'Mars/Olympus'), '2026-12-23T17:30:00.000Z');
  assert.equal(runAtFor('2026-12-23', undefined), '2026-12-23T17:30:00.000Z');
});

test('daylight-saving days resolve to a real instant', () => {
  // 8 March 2026: New York clocks jump from 2:00 to 3:00. 2:30 does not exist; it moves forward by the gap.
  const skipped = zonedTime('2026-03-08', '02:30', 'America/New_York');
  assert.equal(skipped, '2026-03-08T07:30:00.000Z');
  // Evening on the change day is ordinary EDT.
  assert.equal(zonedTime('2026-03-08', '17:30', 'America/New_York'), '2026-03-08T21:30:00.000Z');
  // 1 November 2026: clocks go back; 17:30 is EST.
  assert.equal(zonedTime('2026-11-01', '17:30', 'America/New_York'), '2026-11-01T22:30:00.000Z');
  // 1:30 happens twice that night; the first (EDT) is used.
  assert.equal(zonedTime('2026-11-01', '01:30', 'America/New_York'), '2026-11-01T05:30:00.000Z');
  // Southern hemisphere: Sydney leaves daylight time on 5 April 2026.
  assert.equal(zonedTime('2026-04-05', '17:30', 'Australia/Sydney'), '2026-04-05T07:30:00.000Z');
});

test('invalid days are rejected', () => {
  assert.equal(isValidDay('2026-02-30'), false);
  assert.equal(isValidDay('23/12/2026'), false);
  assert.throws(() => runAtFor('2026-02-30', 'UTC'), /Not a calendar day/);
});

test('times are shown the way the panel writes them', () => {
  assert.equal(formatWhen('2026-12-23T22:30:00.000Z', 'America/New_York'), 'Wed 23 Dec at 5:30 pm');
  assert.equal(formatWhenWithZone('2026-12-23T22:30:00.000Z', 'America/New_York'), 'Wed 23 Dec at 5:30 pm New York time');
  assert.equal(formatWhenWithZone('2026-12-23T17:30:00.000Z', 'UTC'), 'Wed 23 Dec at 5:30 pm UTC');
  assert.equal(formatDay('2026-12-24'), 'Thu 24 Dec');
  assert.equal(zoneLabel('America/Los_Angeles'), 'Los Angeles');
  assert.equal(dayIn('2026-12-24T03:00:00Z', 'America/New_York'), '2026-12-23');
});

test('due checks and keys sort by time', () => {
  assert.equal(isDue('2026-12-23T22:30:00.000Z', Date.parse('2026-12-23T22:29:59Z')), false);
  assert.equal(isDue('2026-12-23T22:30:00.000Z', Date.parse('2026-12-23T22:30:00Z')), true);
  assert.equal(isDue(null), false);
  const a = dueKey('2026-12-23T22:30:00Z', 'LVG-9');
  const b = dueKey('2026-12-24T09:00:00Z', 'LVG-3');
  assert.equal(a, 'due:2026-12-23T22:30:00.000Z:LVG-9');
  assert.ok(a < b);
});
