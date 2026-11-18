import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isBusinessDay,
  addBusinessDays,
  businessDaysBetween,
  nextBusinessDay,
  previousBusinessDay,
} from '../src/index.js';

// Helper to build a UTC date without local-time interference.
function utc(y, m, d) {
  return new Date(Date.UTC(y, m - 1, d));
}

// A small fixed holiday list used across tests.
// 2024-01-01 is New Year's Day (Monday).
// 2024-07-04 is Independence Day (Thursday).
const holidays = [utc(2024, 1, 1), utc(2024, 7, 4)];

test('isBusinessDay: ordinary weekday', () => {
  assert.equal(isBusinessDay(utc(2024, 1, 2), holidays), true);
});

test('isBusinessDay: weekend', () => {
  assert.equal(isBusinessDay(utc(2024, 1, 6), holidays), false); // Saturday
  assert.equal(isBusinessDay(utc(2024, 1, 7), holidays), false); // Sunday
});

test('isBusinessDay: holiday on a weekday is not a business day', () => {
  assert.equal(isBusinessDay(utc(2024, 1, 1), holidays), false);
});

test('isBusinessDay: no holidays supplied', () => {
  assert.equal(isBusinessDay(utc(2024, 1, 1)), true); // Monday, no holiday list
});

test('addBusinessDays: simple forward move over a weekend', () => {
  // Friday 2024-01-05 + 1 business day -> Monday 2024-01-08
  const result = addBusinessDays(utc(2024, 1, 5), 1, holidays);
  assert.deepEqual(result, utc(2024, 1, 8));
});

test('addBusinessDays: skipping a holiday', () => {
  // Wednesday 2024-07-03 + 1 business day -> Friday 2024-07-05
  // because Thursday 2024-07-04 is a holiday.
  const result = addBusinessDays(utc(2024, 7, 3), 1, holidays);
  assert.deepEqual(result, utc(2024, 7, 5));
});

test('addBusinessDays: zero returns the same calendar day', () => {
  const result = addBusinessDays(utc(2024, 1, 1), 0, holidays);
  assert.deepEqual(result, utc(2024, 1, 1));
});

test('addBusinessDays: negative count moves backward', () => {
  // Monday 2024-01-08 - 1 business day -> Friday 2024-01-05
  const result = addBusinessDays(utc(2024, 1, 8), -1, holidays);
  assert.deepEqual(result, utc(2024, 1, 5));
});

test('addBusinessDays: negative count over a holiday', () => {
  // Friday 2024-07-05 - 1 business day -> Wednesday 2024-07-03
  // because Thursday 2024-07-04 is a holiday.
  const result = addBusinessDays(utc(2024, 7, 5), -1, holidays);
  assert.deepEqual(result, utc(2024, 7, 3));
});

test('businessDaysBetween: same day is zero', () => {
  assert.equal(businessDaysBetween(utc(2024, 1, 1), utc(2024, 1, 1), holidays), 0);
});

test('businessDaysBetween: half-open interval excludes the end date', () => {
  // Monday to Friday of the same week: Mon, Tue, Wed are counted,
  // Thursday is a holiday and Friday is excluded. That is 3 business days.
  const result = businessDaysBetween(utc(2024, 1, 1), utc(2024, 1, 5), holidays);
  assert.equal(result, 3);
});

test('businessDaysBetween: holiday excluded from the count', () => {
  // Wednesday 2024-07-03 to Friday 2024-07-05: only Wednesday
  // is a business day; Thursday is a holiday and Friday is excluded.
  const result = businessDaysBetween(utc(2024, 7, 3), utc(2024, 7, 5), holidays);
  assert.equal(result, 1);
});

test('businessDaysBetween: reversed order returns a negative count', () => {
  const forward = businessDaysBetween(utc(2024, 1, 1), utc(2024, 1, 5), holidays);
  const backward = businessDaysBetween(utc(2024, 1, 5), utc(2024, 1, 1), holidays);
  assert.equal(backward, -forward);
});

test('nextBusinessDay: skips weekends and holidays', () => {
  // Friday 2024-07-05 -> Monday 2024-07-08 (weekend skipped).
  assert.deepEqual(nextBusinessDay(utc(2024, 7, 5), holidays), utc(2024, 7, 8));

  // Wednesday 2024-07-03 -> Friday 2024-07-05 (holiday skipped).
  assert.deepEqual(nextBusinessDay(utc(2024, 7, 3), holidays), utc(2024, 7, 5));
});

test('previousBusinessDay: skips weekends and holidays', () => {
  // Monday 2024-07-08 -> Friday 2024-07-05 (weekend skipped).
  assert.deepEqual(previousBusinessDay(utc(2024, 7, 8), holidays), utc(2024, 7, 5));

  // Friday 2024-07-05 -> Wednesday 2024-07-03 (holiday skipped).
  assert.deepEqual(previousBusinessDay(utc(2024, 7, 5), holidays), utc(2024, 7, 3));
});

test('date strings are accepted', () => {
  assert.equal(isBusinessDay('2024-01-02', holidays), true);
  assert.deepEqual(addBusinessDays('2024-01-05', 1, holidays), utc(2024, 1, 8));
});

test('invalid input throws', () => {
  assert.throws(() => isBusinessDay(123), TypeError);
  assert.throws(() => addBusinessDays(utc(2024, 1, 1), 1.5), TypeError);
});
