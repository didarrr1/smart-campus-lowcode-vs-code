// Run with: npm test  (Node's built-in test runner, no dependencies)
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  checkAvailability, validateRequest, parseStart, parseDuration, overlaps, REASON, MAX_DURATION_MINUTES,
} from '../src/rules.js';
import { BOOKINGS, ROOM } from '../src/data.js';

const shared = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
const NOW = parseStart(shared.now);
const run = (c) => checkAvailability(
  { start: c.start, durationMinutes: c.durationMinutes, roomBlocked: c.roomBlocked }, ROOM, BOOKINGS, NOW,
);

describe('shared acceptance cases T1-T8 (tests/cases.json)', () => {
  for (const c of shared.cases.filter((x) => x.id !== 'T8')) {
    test(`${c.id}: ${c.title} -> ${c.expected.reasonCode}`, () => {
      const res = run(c);
      assert.equal(res.available, c.expected.available);
      assert.equal(res.reasonCode, c.expected.reasonCode);
      assert.ok(res.message.length > 0, 'a visible message is always returned');
    });
  }

  test('T8: booking data unchanged after T1-T7', () => {
    const before = structuredClone(BOOKINGS);
    for (const c of shared.cases.filter((x) => x.id !== 'T8')) run(c);
    assert.deepEqual(BOOKINGS, before);
    assert.equal(BOOKINGS.length, 2);
  });
});

describe('validation details (AC1, AC2, AC6)', () => {
  test('T4/T5/T6 are validation errors, not "unavailable"', () => {
    for (const id of ['T4', 'T5', 'T6']) assert.equal(run(shared.cases.find((c) => c.id === id)).isValidationError, true);
    for (const id of ['T2', 'T3']) assert.equal(run(shared.cases.find((c) => c.id === id)).isValidationError, false);
  });
  test('boundaries: 1 and 120 minutes accepted, 121 rejected', () => {
    assert.equal(validateRequest({ start: '2027-03-15T16:00', durationMinutes: '1' }, NOW), null);
    assert.equal(validateRequest({ start: '2027-03-15T16:00', durationMinutes: String(MAX_DURATION_MINUTES) }, NOW), null);
    assert.equal(validateRequest({ start: '2027-03-15T16:00', durationMinutes: '121' }, NOW).reasonCode, REASON.DURATION_OUT_OF_RANGE);
  });
  test('start equal to now is rejected (must be strictly in the future)', () => {
    assert.equal(validateRequest({ start: shared.now, durationMinutes: '30' }, NOW).reasonCode, REASON.PAST_START);
  });
  test('empty, malformed and impossible dates give INVALID_START', () => {
    for (const s of ['', '15.03.2027 12:00', '2027-02-30T12:00', '2027-03-15T25:00', null]) {
      assert.equal(validateRequest({ start: s, durationMinutes: '60' }, NOW).reasonCode, REASON.INVALID_START, String(s));
    }
  });
  test('empty, decimal or text durations give INVALID_DURATION', () => {
    for (const d of ['', '1.5', 'abc', '60min', '<b>60</b>']) {
      assert.equal(validateRequest({ start: '2027-03-15T16:00', durationMinutes: d }, NOW).reasonCode, REASON.INVALID_DURATION, d);
    }
  });
  test('negative duration is out of range', () => {
    assert.equal(validateRequest({ start: '2027-03-15T16:00', durationMinutes: '-5' }, NOW).reasonCode, REASON.DURATION_OUT_OF_RANGE);
  });
});

describe('availability details (AC3, AC4, AC5)', () => {
  test('adjacent on both sides is available (13:00-14:00 touches B004)', () => {
    assert.equal(run({ start: '2027-03-15T13:00', durationMinutes: '60', roomBlocked: false }).reasonCode, REASON.AVAILABLE);
  });
  test('interval covering two bookings lists both', () => {
    const res = run({ start: '2027-03-15T10:59', durationMinutes: '120', roomBlocked: false });
    assert.equal(res.reasonCode, REASON.OVERLAP);
    assert.deepEqual(res.conflictIds, ['B003']);
    const both = checkAvailability({ start: '2027-03-15T10:30', durationMinutes: '120', roomBlocked: false },
      ROOM, [...BOOKINGS, { id: 'B009', roomId: 'R102', start: '2027-03-15T12:00', end: '2027-03-15T12:30' }], NOW);
    assert.deepEqual(both.conflictIds, ['B003', 'B009']);
  });
  test('blocked room wins over overlap (fixed order)', () => {
    assert.equal(run({ start: '2027-03-15T10:30', durationMinutes: '60', roomBlocked: true }).reasonCode, REASON.ROOM_BLOCKED);
  });
  test('validation wins over blocked room', () => {
    assert.equal(run({ start: '2027-03-15T12:00', durationMinutes: '0', roomBlocked: true }).reasonCode, REASON.DURATION_OUT_OF_RANGE);
  });
  test('bookings of another room are ignored', () => {
    const other = [{ id: 'X1', roomId: 'R999', start: '2027-03-15T12:00', end: '2027-03-15T13:00' }];
    assert.equal(checkAvailability({ start: '2027-03-15T12:00', durationMinutes: '60', roomBlocked: false }, ROOM, other, NOW).available, true);
  });
  test('the data module is frozen (cannot be changed by mistake)', () => {
    assert.ok(Object.isFrozen(BOOKINGS) && Object.isFrozen(BOOKINGS[0]) && Object.isFrozen(ROOM));
  });
});

describe('helpers', () => {
  test('overlaps uses strict crossing', () => {
    assert.equal(overlaps(0, 10, 10, 20), false);
    assert.equal(overlaps(0, 11, 10, 20), true);
  });
  test('parseDuration accepts only whole numbers', () => {
    assert.equal(parseDuration(' 45 '), 45);
    assert.equal(parseDuration('4e1'), null);
  });
});
