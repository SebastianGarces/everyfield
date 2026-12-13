import { addDays, churchMinute, dayText, localDate, weekdayOf, zoneAbbr } from "@everyfield/contracts/common";
import { z } from "zod";
import { calendarContext, resolveLocal } from "./resolve.ts";
import { captured } from "../runtime/captured.ts";

const weekdays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const pad = (n: number) => String(n).padStart(2, "0");
const namedDay = String.raw`(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?`;
const weekday = `(?:${weekdays.join("|")})`;
const dateWords = new RegExp(
	`(?:^| )(?:on |by |due |the )?(today|tomorrow|(?:next )?${weekday}(?: before launch(?: sunday)?)?|${namedDay}|\\d{4}-\\d{2}-\\d{2})$`,
	"i",
);
const clock = /(?:^| )(?:at )?(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)(?: (Eastern|ET|EDT|EST))?(?= on |$)/i;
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

export function reminder(text: string) {
	const heading = /^(?:please )?(remind me|follow[ -]up with|create (?:a )?task|move|reschedule) (.+)$/i.exec(
		clean(text),
	);
	if (!heading || /\bevery\b/i.test(text)) return null;
	const body = captured(heading, 2);
	const time = clock.exec(body);
	const words = body.replace(clock, "").trim();
	const date = dateWords.exec(words);
	if (!date) return null;
	const subject = words
		.slice(0, date.index)
		.replace(/\s+(?:to|due|on|for)$/i, "")
		.trim();
	const action = captured(heading, 1).toLowerCase();
	const kind = action.startsWith("follow")
		? "follow"
		: action.startsWith("create") || /^to /i.test(subject)
			? "create"
			: "edit";
	const title = subject.replace(/^(?:to |about |the task |task )/i, "").replace(/^["“]|["”]$/g, "");
	if (!title && kind !== "edit") return null;
	return {
		kind,
		title,
		day: captured(date, 1).toLowerCase(),
		time: time
			? `${pad((Number(time[1]) % 12) + (time[3]?.toLowerCase() === "pm" ? 12 : 0))}:${time[2] ?? "00"}`
			: null,
		eastern: !!time?.[4],
	};
}

const pending = z.discriminatedUnion("kind", [
	z.object({ kind: z.literal("launch") }),
	z.object({ kind: z.literal("weekday"), first: localDate }),
	z.object({ kind: z.literal("time"), day: localDate }),
]);
export const clarification = z.object({ sequence: z.int(), choice: pending });
type Choice = z.infer<typeof pending>;
type Deadline = { due: string; offsetSeconds?: number } | { question: string; choice?: Choice };
const ordinal = (answer: string) =>
	/^(?:the )?(?:first|earlier|1)(?: one)?$/i.test(answer)
		? 0
		: /^(?:the )?(?:second|later|2)(?: one)?$/i.test(answer)
			? 1
			: -1;

export function deadline(
	request: NonNullable<ReturnType<typeof reminder>>,
	zone: string,
	now: Date,
	launch: string | null,
	choice?: Choice,
	response = "",
): Deadline {
	const { today, time: current } = calendarContext(zone, now);
	const { day, time } = request;
	const answer = clean(response).toLowerCase();
	const year = today.slice(0, 4);
	const index = ordinal(answer);
	let date: string | undefined;
	if (request.eastern && !/^E[DS]?T$/.test(zoneAbbr(zone, now)))
		return { question: "What time should I use in the church’s time zone?" };
	if (choice?.kind === "time") date = choice.day;
	else if (day.includes("before launch")) {
		const supplied = answer.replace(/^launch(?: sunday)? (?:is |on )?/, "").replace(/^\w+day,? /, "");
		const anchor = launch ?? explicit(supplied, year);
		if (!anchor) return { question: "What date is Launch Sunday?", choice: { kind: "launch" } };
		const target = weekdays.indexOf(day.split(" ")[0] ?? "");
		date = addDays(anchor, -((weekdayOf(anchor) - target + 7) % 7 || 7));
	} else if (day === "tomorrow" || day === "today") date = addDays(today, day === "tomorrow" ? 1 : 0);
	else {
		const target = weekdays.indexOf(day.replace(/^next /, ""));
		if (target < 0) date = explicit(day, year);
		else {
			const ahead = (target - weekdayOf(today) + 7) % 7;
			if (choice?.kind === "weekday" || (!ahead && !day.startsWith("next ") && (!time || time > current))) {
				const first = choice?.kind === "weekday" ? choice.first : today;
				const second = addDays(first, 7);
				const selected = answer.replace(/^\w+day,? /, "");
				date =
					index === 0 || answer === "today"
						? first
						: index === 1 || /^(?:next week|next \w+day)$/.test(answer)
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
	if (!date) return { question: "What date should I use?" };
	if (!time) return { due: date };
	const result = resolveLocal(zone, date, time);
	if (result.status === "exact") return { due: result.local };
	const retry = { kind: "time", day: localDate.parse(date) } as const;
	if (result.status === "ambiguous") {
		const selected = result.options.find(
			(o, i) => i === index || answer.split(" ").includes(zoneAbbr(zone, o.instant, "specific").toLowerCase()),
		);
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
		const selected = result.bounds.find(
			(instant, i) =>
				i === index ||
				answer.replace(/:00|\s|[a-z]{3}$/gi, "") ===
					new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" })
						.format(new Date(instant))
						.toLowerCase()
						.replace(/:00|\s/g, ""),
		);
		if (selected) return { due: churchMinute(selected, zone) };
		return { question: `The clocks skip that time. Do you mean ${result.before} or ${result.after}?`, choice: retry };
	}
	return { question: "What time should I use?" };
}
