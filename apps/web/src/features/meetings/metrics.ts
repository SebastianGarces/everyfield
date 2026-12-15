const day = 86_400_000;

export function cadence(dates: readonly string[]) {
	if (dates.length < 2) return null;
	const times = dates.map(Date.parse);
	return Math.round((Math.max(...times) - Math.min(...times)) / day / (times.length - 1));
}

export function followUpRate(current: { onTime: number; measured: number }, previous: number | null) {
	if (!current.measured) return null;
	const rate = current.onTime / current.measured;
	return { percent: Math.round(100 * rate), change: previous === null ? null : Math.round(100 * (rate - previous)) };
}

export function attendanceChange(points: readonly { attended: number }[]) {
	const [a, b, c, d] = points.slice(-4);
	if (!a || !b || !c || !d) return null;
	return a.attended + b.attended ? Math.round(100 * ((c.attended + d.attended) / (a.attended + b.attended) - 1)) : null;
}

// readObligations returns newest origins first, including completed work.
export function priorFollowUps(
	items: readonly {
		meeting: { id: string; label: string };
		person: { id: string; label: string } | null;
		origin: { at: string };
		state: string;
		dueDate: string;
	}[],
	meetingId: string,
	at: string,
) {
	const prior = items.find((o) => o.meeting.id !== meetingId && Date.parse(o.origin.at) < Date.parse(at))?.meeting;
	const previous = items.filter((o) => o.meeting.id === prior?.id);
	const open = previous.filter((o) => o.state === "open");
	return {
		prior,
		total: previous.length,
		open: open.length,
		due: open.map((o) => o.dueDate).sort()[0],
		names: open.flatMap((o) => (o.person ? [o.person.label] : [])).slice(0, 3),
		current: items.filter((o) => o.meeting.id === meetingId && o.state === "open").map((o) => o.person?.id),
	};
}
