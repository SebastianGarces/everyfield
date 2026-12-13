import { addDays, churchMinute, dayText, localDate, weekdayOf, zoneAbbr } from "@everyfield/contracts/common";
import { z } from "zod";
import { calendarContext, resolveLocal } from "./resolve.ts";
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

// Read from the first calendar word so a second date cannot turn the first into part of a name.
function schedule(text: string) {
	const date = dateWords.exec(text);
	if (!date) return null;
	const time = clock.exec(text);
	const first = time && time.index < date.index ? time : date;
	const rest = text.slice(first.index + first[0].length).replace(/^,? /, "");
	const second = first === date ? clock.exec(rest) : dateWords.exec(rest);
	const complete = !rest || (second?.index === 0 && second[0] === rest);
	return {
		subject: text
			.slice(0, first.index)
			.replace(/,? (?:to|due|on|for)$/i, "")
			.replace(/,$/, ""),
		day: complete ? captured(date, 1).toLowerCase() : null,
		time: time ? wallTime(time) : null,
		eastern: !!time?.[4],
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
	const split = action === "remind me" ? /^(.+?) to (.+)$/i.exec(body) : null;
	const leading = split && schedule(captured(split, 1));
	const when = leading?.subject === "" ? { ...leading, subject: "to " + captured(split, 2) } : schedule(body);
	if (!when) return null;
	const { subject } = when;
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
	return { kind, title, day: when.day, time: when.time, eastern: when.eastern };
}

const pending = z.discriminatedUnion("kind", [
	z.strictObject({ kind: z.literal("date") }),
	z.strictObject({ kind: z.literal("launch") }),
	z.strictObject({ kind: z.literal("weekday"), first: localDate }),
	z.strictObject({ kind: z.literal("time"), day: localDate }),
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

export function resumeReminder(request: Reminder, choice: Choice, response: string) {
	const answer = clean(response).toLowerCase();
	if (choice.kind === "time") {
		const value = answer.replace(/^(?:use|the) /, "");
		const related =
			ordinal(answer) >= 0 ||
			/^(?:(?:earlier|later) )?[a-z]{1,3}[ds]t$/.test(value) ||
			clock.exec(value)?.[0] === value ||
			/^which (?:one|is) (?:best|better|earlier|later)$/.test(value);
		return related ? request : null;
	}
	if (choice.kind === "weekday" && (ordinal(answer) >= 0 || answer === "next week")) return request;
	const date = schedule(dateAnswer(answer));
	if (!date?.day || date.subject || date.time) return null;
	return choice.kind === "date" ? { ...request, day: date.day } : request;
}

export function deadline(
	request: Reminder,
	zone: string,
	now: Date,
	launch: string | null,
	choice?: Choice,
	response = "",
): Deadline {
	const { today, time: current, zoneName } = calendarContext(zone, now);
	const { time } = request;
	const day = choice?.kind === "weekday" ? weekdays[weekdayOf(choice.first)] : request.day;
	const answer = clean(response).toLowerCase();
	const year = today.slice(0, 4);
	const index = ordinal(answer);
	let date: string | undefined;
	if (request.eastern && !/^E[DS]?T$/.test(zoneName))
		return { question: "What time should I use in the church’s time zone?" };
	if (choice?.kind === "time") date = choice.day;
	else if (!day) return { question: "What date should I use?", choice: { kind: "date" } };
	else if (day.includes("before launch")) {
		const anchor = launch ?? explicit(dateAnswer(answer), year);
		if (!anchor) return { question: "What date is Launch Sunday?", choice: { kind: "launch" } };
		const target = weekdays.indexOf(day.split(" ")[0] ?? "");
		date = addDays(anchor, -((weekdayOf(anchor) - target + 7) % 7 || 7));
	} else if (day === "day after tomorrow") date = addDays(today, 2);
	else if (day === "tomorrow" || day === "today") date = addDays(today, day === "tomorrow" ? 1 : 0);
	else {
		const target = weekdays.indexOf(day.replace(/^next /, ""));
		if (target < 0) date = explicit(day, year);
		else {
			const ahead = (target - weekdayOf(today) + 7) % 7;
			if (choice?.kind === "weekday" || (!ahead && !day.startsWith("next ") && (!time || time > current))) {
				const first = choice?.kind === "weekday" ? choice.first : today;
				const second = addDays(first, 7);
				const selected = dateAnswer(answer);
				date =
					index === 0 || answer === "today"
						? first
						: index === 1 || answer === "next week" || answer === "next " + day
							? second
							: [first, second].find((d) => explicit(selected, d.slice(0, 4)) === d);
				if (!date)
					return {
						question: `Which date do you mean, ${show(first)} or ${show(second)}?`,
						choice: { kind: "weekday", first: localDate.parse(first) },
					};
			} else date = addDays(today, ahead || 7);
		}
	}
	if (!date) return { question: "What date should I use?", choice: { kind: "date" } };
	if (!time) return { due: date };

	const result = resolveLocal(zone, date, time);
	if (result.status === "exact") return { due: result.local };
	const retry = { kind: "time", day: localDate.parse(date) } as const;
	if (result.status === "ambiguous") {
		const occurrence = answer.replace(/^(?:the|use) /, "");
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
		const supplied = clock.exec(answer.replace(/^use /, ""));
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
