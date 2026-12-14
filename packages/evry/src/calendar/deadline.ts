import { addDays, churchMinute, dayText, localDate, weekdayOf, zoneAbbr } from "@everyfield/contracts/common";
import { z } from "zod";
import { calendarContext, resolveLocal, type Resolved } from "./resolve.ts";
import { captured } from "../runtime/captured.ts";

const weekdays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const pad = (n: number) => String(n).padStart(2, "0");
const namedDay = String.raw`(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?`;
const weekday = `(?:${weekdays.join("|")})`;
const withoutWeekday = new RegExp(`^${weekday},? `, "i");
const dateWords = new RegExp(
	`(?:^| )(?:due |by |on |for |to )?(?:the )?(day after tomorrow|today|tomorrow|${weekday} before launch(?: sunday)?|(?:next )?${weekday}|${namedDay}|\\d{4}-\\d{2}-\\d{2})(?=,? |$)`,
	"i",
);
const clock = /(?:^| )(?:at )?(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)(?: (Eastern|ET|EDT|EST))?(?=,? |$)/i;
const clocks = new RegExp(clock, "gi");
const wallTime = (time: RegExpExecArray) =>
	`${pad((Number(time[1]) % 12) + (time[3]?.toLowerCase() === "pm" ? 12 : 0))}:${time[2] ?? "00"}`;
const clean = (text: string) =>
	text
		.trim()
		.replace(/[.!?]+$/, "")
		.replace(/\s+/g, " ");
const show = (day: string) => dayText(day, { weekday: "short" });

function explicit(text: string, year: string) {
	const match = /^([a-z]+) (\d{1,2})(?:st|nd|rd|th)?,?(?: (\d{4}))?$/i.exec(text);
	const day = match
		? `${match[3] ?? year}-${pad(months.indexOf(captured(match, 1).slice(0, 3).toLowerCase()) + 1)}-${pad(Number(match[2]))}`
		: text;
	return localDate.safeParse(day).data;
}

function schedule(body: string, allowLeading = false) {
	const leading = allowLeading && (dateWords.exec(body)?.index === 0 || clock.exec(body)?.index === 0);
	const text = leading ? body.replace(/^(.+?),? (to .+)$/i, "$2 $1") : body;
	const date = dateWords.exec(text);
	if (!date) return null;
	const times = [...text.matchAll(clocks)];
	const time = times[0];
	const start = Math.min(date.index, time?.index ?? date.index);
	const rest = text.slice(start).replace(dateWords, "").replaceAll(clocks, "").trim();
	return {
		subject: text
			.slice(0, start)
			.replace(/,? (?:to|due|on|for)$/i, "")
			.replace(/,$/, ""),
		day: !rest || rest === "," || (times.length > 1 && /^or$/i.test(rest)) ? captured(date, 1).toLowerCase() : null,
		time: time && times.length === 1 ? wallTime(time) : null,
		conflictingTimes: times.length > 1,
		eastern: times.some((t) => t[4]),
	};
}

export function reminder(text: string) {
	const heading =
		/^(?:please )?(remind me|follow[ -]up with|create (?:a )?task|(?:move|reschedule) (?:the )?task) (.+)$/i.exec(
			clean(text),
		);
	if (!heading || /\bevery\b/i.test(text)) return null;
	const action = captured(heading, 1).toLowerCase();
	const body = captured(heading, 2);
	const when = schedule(body, action === "remind me");
	if (!when) return null;
	const { subject, ...deadline } = when;
	const followUp = action === "remind me" && /^to follow[ -]up with /i.test(subject);
	const kind =
		action.startsWith("follow") || followUp
			? "follow"
			: action.startsWith("create") || /^to /i.test(subject)
				? "create"
				: "edit";
	const title = subject
		.replace(followUp ? /^to follow[ -]up with /i : /^(?:to |about |the task |task )/i, "")
		.replace(/^["“]|["”]$/g, "");
	if (!title && kind !== "edit") return null;
	return { kind, title, ...deadline };
}

const pending = z.discriminatedUnion("kind", [
	z.strictObject({ kind: z.literal("date") }),
	z.strictObject({ kind: z.literal("launch") }),
	z.strictObject({ kind: z.literal("weekday"), first: localDate }),
	z.strictObject({ kind: z.literal("clock"), day: localDate }),
	z.strictObject({ kind: z.literal("time"), day: localDate, time: z.iso.time({ precision: -1 }).optional() }),
]);
export const clarification = z.strictObject({ sequence: z.int(), choice: pending });
type Choice = z.infer<typeof pending>;
type Deadline = { due: string; offsetSeconds?: number } | { question: string; choice?: Choice };
const ordinal = (answer: string) =>
	/^(?:the )?(?:first|earlier|1)(?: one)?$/i.test(answer)
		? 0
		: /^(?:the )?(?:second|later|2)(?: one)?$/i.test(answer)
			? 1
			: -1;

type Reminder = NonNullable<ReturnType<typeof reminder>>;

function dateAnswer(answer: string) {
	return answer.replace(/^launch(?: sunday)? (?:is )?(?:on )?/, "").replace(withoutWeekday, "");
}

function weekdayQuestion(first: string): Deadline {
	return {
		question: `Which date do you mean, ${show(first)} or ${show(addDays(first, 7))}?`,
		choice: { kind: "weekday", first: localDate.parse(first) },
	};
}

export function resumeReminder(request: Reminder, choice: Choice, response: string) {
	const answer = clean(response).toLowerCase();
	if (choice.kind === "clock") {
		const value = answer.replace(/^use /, "");
		const time = clock.exec(value);
		return time && time[0] === value
			? { ...request, time: wallTime(time), eastern: request.eastern || !!time[4] }
			: null;
	}
	if (choice.kind === "time") return request;
	const value = dateAnswer(answer);
	const date = schedule(value);
	const plainDate = date?.day && !date.subject && !date.time ? date.day : null;
	if (choice.kind === "weekday") {
		const { first } = choice;
		const second = addDays(first, 7);
		const index = ordinal(answer);
		if (index === 0 || answer === "today") return { ...request, day: first };
		if (index === 1 || answer === "next week" || answer === "next " + weekdays[weekdayOf(first)])
			return { ...request, day: second };
		const selected = [first, second].find(
			(day) => show(day).toLowerCase() === answer || (plainDate && explicit(value, day.slice(0, 4)) === day),
		);
		if (!selected && !plainDate) return null;
		return { ...request, day: selected ?? null };
	}
	if (!plainDate) return null;
	return choice.kind === "date" ? { ...request, day: plainDate } : request;
}

function timeChoiceIndex(result: Resolved, answer: string) {
	const labels =
		result.status === "ambiguous"
			? result.options.map((option) => option.label)
			: result.status === "nonexistent"
				? [result.before, result.after]
				: [];
	const selected = labels.findIndex((label) => label.toLowerCase() === answer);
	if (selected >= 0) return selected;
	const index = ordinal(answer);
	const value = answer.replace(/^(?:use|the) /, "");
	const related =
		index >= 0 ||
		/^(?:(?:earlier|later) )?[a-z]{1,3}[ds]t$/.test(value) ||
		clock.exec(value)?.[0] === value ||
		/^which (?:one|is) (?:best|better|earlier|later)$/.test(value);
	return related ? index : null;
}

export function deadline(
	request: Reminder,
	zone: string,
	now: Date,
	launch: string | null,
	choice?: Choice,
	response = "",
): Deadline | null {
	const { today, time: current, zoneName } = calendarContext(zone, now);
	const time = choice?.kind === "time" ? (choice.time ?? request.time) : request.time;
	const { day } = request;
	if (choice?.kind === "weekday" && !day) return weekdayQuestion(choice.first);
	const answer = clean(response).toLowerCase();
	const year = today.slice(0, 4);

	let date: string | undefined;
	if (request.eastern && !/^E[DS]?T$/.test(zoneName))
		return { question: "What time should I use in the church’s time zone?" };
	if (choice?.kind === "time" || choice?.kind === "clock") date = choice.day;
	else if (day?.includes("before launch")) {
		const anchor = launch ?? explicit(dateAnswer(answer), year);
		if (!anchor) return { question: "What date is Launch Sunday?", choice: { kind: "launch" } };
		const target = weekdays.indexOf(day.split(" ")[0] ?? "");
		date = addDays(anchor, -((weekdayOf(anchor) - target + 7) % 7 || 7));
	} else if (day === "day after tomorrow") date = addDays(today, 2);
	else if (day === "tomorrow" || day === "today") date = addDays(today, day === "tomorrow" ? 1 : 0);
	else if (day) {
		const target = weekdays.indexOf(day.replace(/^next /, ""));
		if (target < 0) date = explicit(day, year);
		else {
			const ahead = (target - weekdayOf(today) + 7) % 7;
			if (!ahead && !day.startsWith("next ") && (!time || time > current)) return weekdayQuestion(today);
			date = addDays(today, ahead || 7);
		}
	}
	if (!date) return { question: "What date should I use?", choice: { kind: "date" } };
	if (!time && request.conflictingTimes)
		return { question: "What time should I use?", choice: { kind: "clock", day: localDate.parse(date) } };
	if (!time) return { due: date };

	const result = resolveLocal(zone, date, time);
	const timeAnswer = choice?.kind === "time" ? answer : "";
	const index = choice?.kind === "time" ? timeChoiceIndex(result, answer) : -1;
	if (index === null) return null;
	if (result.status === "exact") return { due: result.local };
	const retry = { kind: "time", day: localDate.parse(date), time } as const;
	if (result.status === "ambiguous") {
		const occurrence = timeAnswer.replace(/^(?:the|use) /, "");
		const supplied = clock.exec(occurrence);
		const selected = result.options.find((o, i) => {
			const abbreviation = zoneAbbr(zone, o.instant, "specific").toLowerCase();
			const order = i === 0 ? "earlier" : "later";
			return (
				i === index ||
				occurrence === abbreviation ||
				occurrence === order + " " + abbreviation ||
				(supplied?.index === 0 && wallTime(supplied) === time && supplied[4] === abbreviation)
			);
		});
		if (selected)
			return {
				due: result.local,
				offsetSeconds: (Date.parse(result.local + "Z") - Date.parse(selected.instant)) / 1000,
			};
		return {
			question: `That time happens twice. Do you mean the earlier ${result.options[0].label} or the later ${result.options[1].label}?`,
			choice: retry,
		};
	}
	if (result.status === "nonexistent") {
		const supplied = clock.exec(timeAnswer.replace(/^use /, ""));
		const selected = result.bounds.find(
			(instant, i) =>
				i === index ||
				(supplied?.index === 0 &&
					churchMinute(instant, zone).slice(11) === wallTime(supplied) &&
					(!supplied[4] || supplied[4] === zoneAbbr(zone, instant, "specific").toLowerCase())),
		);
		if (selected) return { due: churchMinute(selected, zone) };
		return { question: `The clocks skip that time. Do you mean ${result.before} or ${result.after}?`, choice: retry };
	}
	return { question: "What time should I use?" };
}
