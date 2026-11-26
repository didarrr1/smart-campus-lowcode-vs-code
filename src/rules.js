// Deterministic booking rules for the shared Smart Campus contract (docs/contract.md).
// No DOM access, no clock access: `now` is always passed in, so every result is reproducible.
// The rules are the same as in the earlier Smart Campus engine (Assignment #05, src/domain/availability.ts):
// start must be after now, at most 120 minutes, blocked room is unavailable, touching endpoints are allowed.

export const MAX_DURATION_MINUTES = 120;
const MINUTE_MS = 60 * 1000;
const START_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

export const REASON = {
  AVAILABLE: 'AVAILABLE',
  INVALID_START: 'INVALID_START',
  INVALID_DURATION: 'INVALID_DURATION',
  PAST_START: 'PAST_START',
  DURATION_OUT_OF_RANGE: 'DURATION_OUT_OF_RANGE',
  ROOM_BLOCKED: 'ROOM_BLOCKED',
  OVERLAP: 'OVERLAP',
};

// Codes that mean "the input was rejected" (AC1, AC2, AC6) rather than "the room is busy".
export const VALIDATION_CODES = new Set([
  REASON.INVALID_START,
  REASON.INVALID_DURATION,
  REASON.PAST_START,
  REASON.DURATION_OUT_OF_RANGE,
]);

/** Parses "YYYY-MM-DDTHH:MM" as local time. Returns a Date or null (also null for 2027-02-30 etc.). */
export function parseStart(value) {
  const m = START_PATTERN.exec(String(value ?? '').trim());
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const date = new Date(y, mo - 1, d, h, mi);
  const roundTrips =
    date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d &&
    date.getHours() === h && date.getMinutes() === mi;
  return roundTrips ? date : null;
}

/** Duration must be a whole number written with digits only (e.g. "60"); returns a number or null. */
export function parseDuration(value) {
  const text = String(value ?? '').trim();
  if (!/^-?\d+$/.test(text)) return null;
  return Number(text);
}

export function overlaps(aStart, aEnd, bStart, bEnd) {
  // Touching endpoints are allowed: 11:00-12:00 does not overlap 10:00-11:00.
  return aStart < bEnd && bStart < aEnd;
}

export function formatTime(date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function result(code, message, extra = {}) {
  return {
    available: code === REASON.AVAILABLE,
    isValidationError: VALIDATION_CODES.has(code),
    reasonCode: code,
    message,
    ...extra,
  };
}

/** Step 1 - validation (AC1, AC2, AC6). Returns an error result, or null when the input is valid. */
export function validateRequest({ start, durationMinutes }, now) {
  const startDate = parseStart(start);
  if (!startDate) {
    return result(REASON.INVALID_START, 'Please enter a start date and time (YYYY-MM-DD HH:MM).');
  }
  const duration = parseDuration(durationMinutes);
  if (duration === null) {
    return result(REASON.INVALID_DURATION, 'Please enter the duration as a whole number of minutes.');
  }
  if (startDate.getTime() <= now.getTime()) {
    return result(REASON.PAST_START, 'The start time must be in the future.');
  }
  if (duration <= 0 || duration > MAX_DURATION_MINUTES) {
    return result(
      REASON.DURATION_OUT_OF_RANGE,
      `The duration must be between 1 and ${MAX_DURATION_MINUTES} minutes.`,
    );
  }
  return null;
}

/**
 * Step 2 - availability (AC3, AC4). Pure: never changes `room` or `bookings` (AC5).
 * Order: validation, then blocked room, then overlaps (all overlapping bookings are listed).
 */
export function checkAvailability(request, room, bookings, now) {
  const invalid = validateRequest(request, now);
  if (invalid) return invalid;

  const start = parseStart(request.start);
  const end = new Date(start.getTime() + parseDuration(request.durationMinutes) * MINUTE_MS);

  if (request.roomBlocked ?? room.blocked) {
    return result(REASON.ROOM_BLOCKED, `${room.name} is blocked and cannot be booked.`);
  }

  const conflicts = bookings.filter(
    (b) => b.roomId === room.id && overlaps(start.getTime(), end.getTime(), parseStart(b.start).getTime(), parseStart(b.end).getTime()),
  );
  if (conflicts.length > 0) {
    const list = conflicts.map((b) => `${b.id} ${formatTime(parseStart(b.start))}-${formatTime(parseStart(b.end))}`).join(', ');
    return result(REASON.OVERLAP, `Unavailable: overlaps existing booking ${list}.`, {
      conflictIds: conflicts.map((b) => b.id),
    });
  }

  return result(
    REASON.AVAILABLE,
    `Available: ${room.name} is free from ${formatTime(start)} to ${formatTime(end)}.`,
  );
}
