export default {
	MAX: 120,
	bookings: [
		{ id: 'B003', start: '2027-03-15T10:00', end: '2027-03-15T11:00' },
		{ id: 'B004', start: '2027-03-15T14:00', end: '2027-03-15T15:00' }
	],
	snapshot: '',
	checks: 0,
	result: { decision: 'No check yet', reasonCode: '-', message: 'Enter a start time and duration, then press Check availability.', unchanged: true },
	hhmm (d) {
		return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
	},
	evaluate (startValue, durationText, blocked, nowMs) {
		const start = startValue ? new Date(startValue) : null;
		if (!start || isNaN(start.getTime())) {
			return { available: false, isValidationError: true, reasonCode: 'INVALID_START', message: 'Please enter a start date and time.' };
		}
		const text = String(durationText || '').trim();
		if (!/^-?[0-9]+$/.test(text)) {
			return { available: false, isValidationError: true, reasonCode: 'INVALID_DURATION', message: 'Please enter the duration as a whole number of minutes.' };
		}
		const minutes = Number(text);
		if (start.getTime() <= nowMs) {
			return { available: false, isValidationError: true, reasonCode: 'PAST_START', message: 'The start time must be in the future.' };
		}
		if (minutes <= 0 || minutes > this.MAX) {
			return { available: false, isValidationError: true, reasonCode: 'DURATION_OUT_OF_RANGE', message: 'The duration must be between 1 and ' + this.MAX + ' minutes.' };
		}
		const end = new Date(start.getTime() + minutes * 60000);
		if (blocked) {
			return { available: false, isValidationError: false, reasonCode: 'ROOM_BLOCKED', message: 'Seminar Room 12 is blocked and cannot be booked.' };
		}
		const conflicts = this.bookings.filter(b => start.getTime() < new Date(b.end).getTime() && new Date(b.start).getTime() < end.getTime());
		if (conflicts.length > 0) {
			const list = conflicts.map(b => b.id + ' ' + b.start.slice(11) + '-' + b.end.slice(11)).join(', ');
			return { available: false, isValidationError: false, reasonCode: 'OVERLAP', message: 'Unavailable: overlaps existing booking ' + list + '.' };
		}
		return { available: true, isValidationError: false, reasonCode: 'AVAILABLE', message: 'Available: Seminar Room 12 is free from ' + this.hhmm(start) + ' to ' + this.hhmm(end) + '.' };
	},
	run () {
		if (!this.snapshot) {
			this.snapshot = JSON.stringify(this.bookings);
		}
		const r = this.evaluate(StartPicker.selectedDate, DurationInput.text, BlockedSwitch.isSwitchedOn, Date.now());
		this.checks = this.checks + 1;
		this.result = {
			...r,
			decision: r.available ? 'Available' : (r.isValidationError ? 'Invalid input' : 'Unavailable'),
			unchanged: JSON.stringify(this.bookings) === this.snapshot
		};
		return this.result;
	}
}
