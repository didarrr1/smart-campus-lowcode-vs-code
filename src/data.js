// Fictional data only: one room, two fixed bookings, no personal names.
// Same room and booking times as Seminar Room 12 (R102) in the earlier prototype (B003 10:00-11:00, B004 14:00-15:00),
// placed on a fixed future date so the tests stay reproducible.

export const ROOM = Object.freeze({ id: 'R102', name: 'Seminar Room 12', blocked: false });

export const BOOKINGS = Object.freeze([
  Object.freeze({ id: 'B003', roomId: 'R102', start: '2027-03-15T10:00', end: '2027-03-15T11:00' }),
  Object.freeze({ id: 'B004', roomId: 'R102', start: '2027-03-15T14:00', end: '2027-03-15T15:00' }),
]);
