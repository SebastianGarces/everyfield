import type { LanguageModelV4CallOptions, LanguageModelV4Content } from "@ai-sdk/provider";
import { systemText, turnOutputs } from "./scripted-turn.ts";
import { randomUUID } from "node:crypto";
import { addDays, churchDay, counted, dayText } from "@everyfield/contracts/common";
import { captured, type ReadHint, type OverviewStep } from "@everyfield/evry";
import { phaseLead } from "./scripted-launch.ts";

type Prompt = LanguageModelV4CallOptions["prompt"];
type Row = { kind: string; id: string; label: string; fields: Record<string, unknown> };
type Output = Record<string, unknown> & {
	operation?: string;
	readHint?: ReadHint;
	status?: string;
	error?: string;
	rows?: Row[];
	facts?: Record<string, unknown>;
	exclusions?: string[];
	completeness?: string;
};

const call = (toolName: string, operation: string, input: unknown = {}): LanguageModelV4Content[] => [
	{ type: "tool-call", toolCallId: randomUUID(), toolName, input: JSON.stringify({ operation, input }) },
];
const say = (...lines: string[]): LanguageModelV4Content[] => [{ type: "text", text: lines.join("\n") }];

const FOCUS = /\bwhat should (?:i|we) focus on\b|\bfocus on this week\b/i;
const ADDED = /\bwho (?:did we|have we) add(?:ed)?\b|\bwho (?:was|were|got) added\b/i;
const MISSING = /\bwhat(?:'s| is) (?:missing|left|still open) in (?:our|my|the) set ?up\b|\bset ?up gaps\b/i;
const SEND = /\b(?:send|give|leave|submit)\s+(?:some\s+)?feedback\s+(?:that|saying)\s+(.+?)[.!]?\s*$/i;
const SENT = /\bwhat feedback (?:have|did) (?:i|we) sen[dt]\b|\bmy sent feedback\b/i;
const STATUS = /\bstatus of (?:my|that|the) feedback\b|\bfeedback(?:'s)? status\b|\bhappened to my feedback\b/i;
const UUID = /\b([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/i;

const iso = (d: Date) => d.toISOString().slice(0, 10);
function monthBefore(day: string) {
	const [y, m, d] = day.split("-").map(Number) as [number, number, number];
	const last = new Date(Date.UTC(y, m - 1, 0)).getUTCDate();
	return iso(new Date(Date.UTC(y, m - 2, Math.min(d, last), 12)));
}
function churchToday(prompt: Prompt, zone: string) {
	const clock = /Current time \(trusted server clock\): (\S+?)\.?(?:\s|$)/.exec(systemText(prompt))?.[1];
	return churchDay(clock ? new Date(clock) : new Date(), zone);
}

const AREA: Record<(typeof WEEK_READS)[number][1], string> = {
	"dashboard.availableActions": "Overview's next steps",
	"dashboard.metrics": "your overdue task count (Tasks)",
	"meetings.list": "this week's meetings (Meetings)",
	"people.getPipelineData": "the People pipeline",
};
const WEEK_READS = [
	["dashboard_read", "dashboard.availableActions", {}],
	["dashboard_read", "dashboard.metrics", {}],
	["meetings_read", "meetings.list", { window: "upcoming", limit: 50 }],
	["peopleOrganization_read", "people.getPipelineData", {}],
] as const;
const FOLLOW_UP: Record<string, string> = { warning: "no recent activity", alert: "no activity for a long while" };

function weekAnswer(prompt: Prompt, outputs: Output[], lead: string[]) {
	const of = (operation: string) => outputs.findLast((o) => o.operation === operation);
	const ok = (o: Output | undefined): o is Output => !!o && !o.error && o.status === "available";
	const frame = of("dashboard.availableActions");
	const zone = String(of("dashboard.activity")?.facts?.timeZone ?? "America/Chicago");
	const today = ok(frame) ? String(frame.facts?.today) : churchToday(prompt, zone);
	const end = addDays(today, 6);
	const lines = [
		...lead,
		`Here is your week, ${dayText(today, { year: "never" })} to ${dayText(end, { year: "never" })}, from what Everyfield has recorded:`,
	];

	if (ok(frame) && frame.readHint?.kind === "overview") {
		if (frame.readHint.state === "steps") {
			const steps = (frame.rows ?? []).filter((r): r is OverviewStep => r.kind === "step");
			for (const status of ["suggested", "open"] as const) {
				const group = steps.filter((s) => s.fields.status === status);
				if (!group.length) continue;
				lines.push(
					"",
					status === "suggested" ? "**Suggested next steps** (from Overview):" : "**Next steps** (from Overview):",
				);
				for (const s of group) lines.push(`- [${s.label}](${String(s.fields.href)})`);
			}
		} else if (frame.readHint.state === "restricted")
			lines.push("", "Overview offers your seat no next steps: an Owner or Admin takes those (from Overview).");
		else lines.push("", "Overview has no next steps for you right now (from Overview).");
	}
	const meetings = of("meetings.list");
	const pipeline = of("people.getPipelineData");
	const metrics = of("dashboard.metrics");
	const week = (ok(meetings) ? (meetings.rows ?? []) : []).filter(
		(m) => m.kind === "meeting" && String(m.fields.date) >= today && String(m.fields.date) <= end,
	);
	const marked = (ok(pipeline) ? (pipeline.rows ?? []) : [])
		.filter((p) => p.kind === "person" && FOLLOW_UP[String(p.fields.inactivity)] && p.fields.you !== true)
		.sort((a, b) => a.label.localeCompare(b.label));
	const overdue = ok(metrics) ? Number(metrics.facts?.myOverdueTasks ?? 0) : 0;
	const nothing = ok(meetings) && ok(pipeline) && ok(metrics) && !week.length && !marked.length && !overdue;
	if (nothing)
		lines.push(
			"",
			"There are no meetings this week, no people marked for follow-up and no overdue tasks yet (from Meetings, People and Tasks).",
		);
	if (ok(meetings) && !nothing) {
		if (week.length) {
			lines.push("", "**Meetings this week** (from Meetings):");
			for (const m of week)
				lines.push(
					`- [${m.label}](/meetings/${m.id}), ${String(m.fields.when)}${m.fields.status === "cancelled" ? " (cancelled)" : ""}`,
				);
		} else lines.push("", "No meeting is scheduled this week (from Meetings).");
	}
	if (ok(pipeline) && !nothing) {
		if (marked.length) {
			lines.push("", "**People to follow up with** (from People: the pipeline marks them for inactivity):");
			for (const p of marked) lines.push(`- [${p.label}](/people/${p.id}), ${FOLLOW_UP[String(p.fields.inactivity)]}`);
		} else lines.push("", "The pipeline marks no one for follow-up (from People).");
	}
	if (ok(metrics) && !nothing) {
		lines.push(
			"",
			overdue
				? `**Overdue tasks** (from Tasks): you have ${counted(overdue, "overdue task")}. [Open My tasks](/tasks?view=my)`
				: "You have no overdue tasks (from Tasks).",
		);
	}
	const failed = WEEK_READS.filter(([, op]) => !ok(of(op))).map(([, op]) => AREA[op]);
	if (failed.length)
		lines.push(
			"",
			`I couldn't read ${failed.join(", ")} just now, so this answer doesn't cover ${failed.length === 1 ? "it" : "them"}. Ask again in a moment.`,
		);
	const coverage = /Not covered: [^\n]*/.exec(systemText(prompt))?.[0];
	if (coverage) lines.push("", coverage);
	return say(...lines);
}

function addedAnswer(prompt: Prompt, activity: Output) {
	if (activity.error)
		return say("I couldn't read Overview's activity just now, so I can't say who was added. Open [People](/people).");
	if (activity.status !== "available") return say(activity.exclusions?.[0] ?? "I can't read this church's Overview.");
	const today = churchToday(prompt, String(activity.facts?.timeZone));
	const since = monthBefore(today);
	const entries = activity.rows ?? [];
	const added = entries.filter((e) => e.fields.change === "person_added" && String(e.fields.date) >= since);
	const oldest = entries.at(-1);
	const cut = activity.facts?.more === true && (!oldest || String(oldest.fields.date) >= since);
	const lines = added.length
		? [
				`${cut ? "At least " : ""}${counted(added.length, "person was", "people were")} added to People in the last month (since ${dayText(since, { year: "never" })}), as Overview's activity shows:`,
				...added.map(
					(e) =>
						`- [${e.label.replace(/ added to People$/, "")}${e.fields.you === true ? " (you)" : ""}](${String(e.fields.href)}), added ${dayText(String(e.fields.date), { year: "never" })}`,
				),
			]
		: [
				`No one was added to People in the last month (since ${dayText(since, { year: "never" })}), as Overview's activity shows.`,
			];
	lines.push(
		"",
		cut
			? "Overview's activity keeps only the latest 20 changes, so this list may be incomplete. Open [People](/people) to see everyone."
			: `That is everyone added since ${dayText(since, { year: "never" })}.`,
	);
	return say(...lines);
}

function gapsAnswer(gaps: Output) {
	if (gaps.error) return say("I couldn't read your setup steps just now. Open [Overview](/overview) to see them.");
	if (gaps.status !== "available") return say(gaps.exclusions?.[0] ?? "I can't read this church's Overview.");
	const rows = gaps.rows ?? [];
	if (!rows.length) return say("Every setup step Overview lists is done.");
	const linked = rows.every((r) => typeof r.fields.href === "string");
	return say(
		`Overview lists ${counted(rows.length, "setup step")} still open:`,
		...rows.map((r) => (typeof r.fields.href === "string" ? `- [${r.label}](${r.fields.href})` : `- ${r.label}`)),
		...(linked ? [] : ["", "An Owner or Admin of this church takes these steps."]),
	);
}

function categoryOf(words: string) {
	if (/\b(broken|broke|bug|error|crash(?:es|ed)?|doesn['’]?t work|does not work|fails?|failed)\b/i.test(words))
		return "bug";
	if (/\?\s*$/.test(words) || /^(?:how|why|what|when|where|can|could|is|are|does|do)\b/i.test(words)) return "question";
	if (/\b(should|could you|please add|i wish|would be (?:nice|great)|it would help)\b/i.test(words))
		return "suggestion";
	return "other";
}
const sentence = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);
const feedbackLine = (r: Row) => `- ${r.label}, sent ${String(r.fields.sent)}: ${String(r.fields.status)}`;

export function overviewStep(options: LanguageModelV4CallOptions, text: string): LanguageModelV4Content[] | null {
	const tools = JSON.stringify(options.tools ?? []);
	const offers = (operation: string) => tools.includes(`"${operation}"`);
	const outputs = turnOutputs<Output>(options.prompt);
	const last = outputs.at(-1);
	const of = (operation: string) => outputs.findLast((o) => o.operation === operation);

	if (FOCUS.test(text) && offers("dashboard.availableActions")) {
		const lead = phaseLead(options.prompt);
		if ("read" in lead) return lead.read;
		const next = WEEK_READS.find(([, op]) => offers(op) && !of(op));
		return next ? call(next[0], next[1], next[2]) : weekAnswer(options.prompt, outputs, lead.lines);
	}
	if (ADDED.test(text) && offers("dashboard.activity")) {
		const activity = of("dashboard.activity");
		return activity ? addedAnswer(options.prompt, activity) : call("dashboard_read", "dashboard.activity");
	}
	if (MISSING.test(text) && offers("dashboard.readSetupGaps")) {
		const gaps = of("dashboard.readSetupGaps");
		return gaps ? gapsAnswer(gaps) : call("dashboard_read", "dashboard.readSetupGaps");
	}
	const send = SEND.exec(text);
	if (send && offers("feedback.submit")) {
		if (last && typeof last.proposalId === "string")
			return say(
				"Here is your feedback to review. It goes to the Everyfield team only once you approve it, and you'll find it in [Sent feedback](/feedback).",
			);
		if (last?.error) return say(`I couldn't prepare that feedback (${String(last.error)}).`);
		const words = sentence(captured(send, 1).trim());
		return call("propose_change", "feedback.submit", { category: categoryOf(words), description: words });
	}
	if ((SENT.test(text) || STATUS.test(text)) && offers("feedback.listOwn")) {
		const id = UUID.exec(text)?.[1];
		const list = of("feedback.listOwn");
		const one = of("feedback.getOwnStatus");
		if (STATUS.test(text)) {
			if (id && !one) return call("feedback_read", "feedback.getOwnStatus", { feedbackId: id });
			if (!id && !list) return call("feedback_read", "feedback.listOwn");
			const newest = list?.rows?.[0];
			if (!id && !one && newest) return call("feedback_read", "feedback.getOwnStatus", { feedbackId: newest.id });
			const found = one?.rows?.[0];
			if (!found) return say("I can't find that feedback among what you've sent. Open [Sent feedback](/feedback).");
			return say(
				`Your feedback sent ${String(found.fields.sent)} (${found.label}) is ${String(found.fields.status)}.${typeof found.fields.publicIssue === "string" ? ` Its public issue: ${found.fields.publicIssue}` : ""} See it in [Sent feedback](/feedback).`,
			);
		}
		if (!list) return call("feedback_read", "feedback.listOwn");
		const rows = list.rows ?? [];
		if (!rows.length) return say("You haven't sent any feedback yet.");
		return say(
			`You have sent ${counted(rows.length, "piece")} of feedback${list.completeness === "partial" ? " that I can show" : ""}, newest first:`,
			...rows.map(feedbackLine),
			"",
			"See them in [Sent feedback](/feedback).",
		);
	}
	return null;
}
