# Shared requirement and acceptance-criteria sheet (Task #02)

Written on 2026-11-26 **before** either implementation and used unchanged by both. The test inputs are also stored as
data in `tests/cases.json`.

## User story
As a student, I want to choose a future start time and a duration for Seminar Room 12 and see right away whether the
room is available, with a clear reason, so that I can plan a study session without changing anyone's booking.

## Acceptance criteria (same for both solutions)
| ID | Criterion | Reason code(s) |
|---|---|---|
| AC1 | Start time must be in the future (strictly after "now"). | `PAST_START` |
| AC2 | Duration must be greater than zero and at most 120 minutes. | `DURATION_OUT_OF_RANGE` |
| AC3 | An interval that overlaps an existing booking is unavailable. Touching end points (11:00-12:00 after 10:00-11:00) do not overlap. | `OVERLAP` |
| AC4 | A blocked room is unavailable. | `ROOM_BLOCKED` |
| AC5 | The decision is displayed and the existing bookings are never changed. | (all) |
| AC6 | Invalid input gets understandable feedback. | `INVALID_START`, `INVALID_DURATION` |

**Order of checks (both solutions):** missing/invalid start → invalid duration text → past start → duration range →
blocked room → overlaps → available. Only the first failing rule is reported; for an overlap, every overlapping
booking is listed.

## Inputs
| Input | Type | Notes |
|---|---|---|
| Start time | local date and time, minute precision | code: `<input type="datetime-local">`; low-code: Appsmith DatePicker |
| Duration | text, whole minutes | a text field on purpose, so that 0, 121, decimals and text can be tested |
| Blocked flag | boolean | a checkbox / switch (room status control) |
| Bookings | fixed fictional list | B003 2027-03-15 10:00-11:00, B004 2027-03-15 14:00-15:00 (Seminar Room 12, R102) |
| Now | the browser clock | the code-based unit tests inject a fixed "now" = 2026-11-26 12:00 |

No real personal data, no login for end users, no payment and no database: the bookings are constants in the source
(code: `src/data.js`, frozen; low-code: the `Checker.bookings` JS variable).

## Outputs
| Output | Values |
|---|---|
| Availability boolean | `available: true/false` |
| Reason code | `AVAILABLE`, `OVERLAP`, `ROOM_BLOCKED`, `PAST_START`, `DURATION_OUT_OF_RANGE`, `INVALID_START`, `INVALID_DURATION` |
| Visible message | decision line (Available / Unavailable / Invalid input), reason code, one-sentence message, and a line "Booking data unchanged: yes (n checks, 2 bookings)" |

## Common test inputs (prepared before implementation)
| ID | Start | Duration | Blocked | Expected |
|---|---|---|---|---|
| T1 | 2027-03-15 12:00 | 60 | no | Available, `AVAILABLE` |
| T2 | 2027-03-15 10:30 | 60 | no | Unavailable, `OVERLAP` (B003) |
| T3 | 2027-03-15 12:00 | 60 | yes | Unavailable, `ROOM_BLOCKED` |
| T4 | 2027-03-15 12:00 | 0 | no | Invalid input, `DURATION_OUT_OF_RANGE` |
| T5 | 2027-03-15 12:00 | 121 | no | Invalid input, `DURATION_OUT_OF_RANGE` |
| T6 | 2026-01-10 12:00 | 60 | no | Invalid input, `PAST_START` |
| T7 | 2027-03-15 11:00 | 60 | no | Available, `AVAILABLE` (touches B003) |
| T8 | after T1-T7 | - | - | bookings unchanged: still B003 and B004 with the same times |

The dates stay valid until 2027-03-15; after that T1-T5 and T7 would become "past" in the browser runs (the unit tests
use a fixed "now" and are not affected).
