// Presentation only: reads the form, calls the rule engine, shows the result.
// Every value is written with textContent (never innerHTML), so typed text cannot inject markup (XSS).
import { checkAvailability } from './rules.js';
import { BOOKINGS, ROOM } from './data.js';

const $ = (id) => document.getElementById(id);
const snapshot = JSON.stringify(BOOKINGS);
let checks = 0;

function renderBookings() {
  const body = $('bookings');
  body.replaceChildren();
  for (const b of BOOKINGS) {
    const row = document.createElement('tr');
    for (const text of [b.id, b.start.slice(0, 10), b.start.slice(11), b.end.slice(11)]) {
      const cell = document.createElement('td');
      cell.textContent = text;
      row.append(cell);
    }
    body.append(row);
  }
}

function show(res) {
  const decision = $('decision');
  decision.textContent = res.available ? 'Available' : res.isValidationError ? 'Invalid input' : 'Unavailable';
  decision.className = `decision ${res.available ? 'ok' : res.isValidationError ? 'warn' : 'bad'}`;
  $('reason-code').textContent = res.reasonCode;
  $('message').textContent = res.message;
  checks += 1;
  const unchanged = JSON.stringify(BOOKINGS) === snapshot;
  $('integrity').textContent = `Booking data unchanged: ${unchanged ? 'yes' : 'NO'} (${checks} checks, ${BOOKINGS.length} bookings)`;
}

$('check-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const request = {
    start: $('start').value,
    durationMinutes: $('duration').value,
    roomBlocked: $('blocked').checked,
  };
  show(checkAvailability(request, ROOM, BOOKINGS, new Date()));
});

renderBookings();
