import type { LanguageModelV4CallOptions, LanguageModelV4Content } from "@ai-sdk/provider";
import { randomUUID } from "node:crypto";
import { addDays, counted, countWord, dayText } from "@everyfield/contracts/common";
import { GUEST_NAME_MAX } from "@everyfield/contracts/launch";
import { CATCH_UP_PATH } from "@everyfield/contracts/tasks";
import { captured, EMPTY_CHURCH_START, LAUNCH_RULES, MEMBER_CAN, MEMBER_START } from "@everyfield/evry";

type Prompt = LanguageModelV4CallOptions["prompt"];
type Row = { kind?: string; id: string; label: string; fields: Record<string, unknown> };
type Output = Record<string, unknown> & {
	operation?: string;
	status?: string;
	total?: number | null;
	rows?: Row[];
	facts?: Record<string, unknown>;
};

const call = (toolName: string, input: unknown): LanguageModelV4Content[] => [
	{ type: "tool-call", toolCallId: randomUUID(), toolName, input: JSON.stringify(input) },
];
const say = (text: string): LanguageModelV4Content[] => [{ type: "text", text }];

function turnOutputs(prompt: Prompt): Output[] {
	const start = prompt.findLastIndex((m) => m.role === "user");
	return prompt
		.slice(start + 1)
		.flatMap((m) =>
			m.role === "tool"
				? m.content.flatMap((p) =>
						p.type === "tool-result" && p.output.type === "json" ? [p.output.value as Output] : [],
					)
				: [],
		);
}
const systemText = (prompt: Prompt) => prompt.flatMap((m) => (m.role === "system" ? [m.content] : [])).join("\n");
function lastAssistantText(prompt: Prompt) {
	const start = prompt.findLastIndex((m) => m.role === "user");
	const m = start < 0 ? undefined : prompt.slice(0, start).findLast((message) => message.role === "assistant");
	return m ? m.content.flatMap((p) => (p.type === "text" ? [p.text] : [])).join(" ") : "";
}

const COUNTDOWN =
	/\b(?:how many|how long)\b.*\b(?:days?|weeks?)\b.*\blaunch\b|\bdays? (?:till|until|to|left)\b.*\blaunch\b|\blaunch countdown\b/i;
const MILESTONES = /\bmilestones?\b/i;
const BLOCKED = /\b(?:blocked|overdue|late|behind)\b/i;
const GOAL = /\blaunch[- ]team\b.*\bgoal\b|\bgoal\b.*\blaunch[- ]team\b/i;
const GOAL_SET =
	/\b(?:set|change|update|make|raise|lower|move)\b.*\blaunch[- ]team goal\b(?:.*?\bto\s+(-?\d[\d,]*(?:\.\d+)?))?/i;
const GOAL_CLEAR = /\b(?:clear|remove|delete|drop|unset)\b.*\blaunch[- ]team goal\b/i;
const GOAL_OWNER_ONLY =
	"Only an Owner or Admin can change the launch-team goal, on a review card they approve or on the Launch plan. Nothing was prepared.";
const GOAL_HOW_MANY =
	"How many people do you want on your launch team? Tell me the number and I'll prepare a review card for you to approve. I prepared nothing yet.";
const GUESTS = /\bguests?\b.*\blaunch sunday\b|\blaunch sunday\b.*\bguests?\b|\bcame to (?:the )?launch\b/i;
const READY =
	/\b(?:are|is) (?:we|the church|our church|it)\b.*\bready\b.*\blaunch|\b(?:ready (?:to|for) launch|launch[- ]ready)\b/i;
const CHANGED = /\bwhat(?:'s| has)? changed\b.*\blaunch\b|\blaunch\b.*\bchanged\b/i;
const MOVE =
	/\b(?:push|move|change|reschedule|set)\b(?: the| our)? launch(?: sunday| date)?\b.*?\bto ([a-z]+\.? \d{1,2}(?:st|nd|rd|th)?(?:,? \d{4})?)(.*)$/i;
const POSTPONE = /\bpostpone\b.*\blaunch\b|\blaunch\b.*\bpostpone/i;
const RECORD = /\brecord\b.*\b(?:launch|attendance)\b/i;
const SUBMIT = /\bsubmit\b.*\bdebrief\b/i;
const PUBLISH = /\b(?:publish|share)\b.*\bsummary\b/i;
const COMPLETE =
	/^(?:please\s+)?(?:mark|check off|complete)\s+(?:the\s+|our\s+)?(.+?)(?:\s+milestone)?(?:\s+(?:as\s+)?(?:complete|completed|done))?\s*[.!?]?$/i;
const REOPEN = /^(?:please\s+)?(?:reopen|re-open|uncheck)\s+(?:the\s+|our\s+)?(.+?)(?:\s+milestone)?\s*[.!?]?$/i;
const GUEST_ADD =
	/^(?:please\s+)?(?:add|name)\s+(.*?)\s*\bas\s+(?:a\s+|our\s+)?(?:first[- ]time\s+)?launch(?:\s+sunday)?\s+guests?\s*[.!?]?$/i;
const GUEST_NEW = /^(?:please\s+)?(?:add|name)\s+(.+?)\s+as\s+a\s+new\s+person\b/i;
const GUEST_PICK =
	/^(?:please\s+)?(?:(?:pick|choose|use|link|add|it's|its|it is)\s+)?(?:the\s+)?(first|second|third|fourth|fifth|sixth|seventh|eighth|existing|[1-8])(?:\s+(?:one|person))?\s*[.!]?$/i;
const ORDINAL: Record<string, number> = {
	first: 0,
	existing: 0,
	second: 1,
	third: 2,
	fourth: 3,
	fifth: 4,
	sixth: 5,
	seventh: 6,
	eighth: 7,
};
const ASKED_GUEST = /People already (?:has|have) [^*]*matching \*\*(.+?)\*\*:/g;
const CORRECT = /^(?:please\s+)?(?:correct|fix)\b.*\blaunch\b/i;
const NOT_RECORDED_GUESTS =
	"Launch Sunday isn't recorded on the Launch plan yet, so no guests can be named. Record it first. I prepared nothing.";
const DERIVED = /\bguest data\b|\bdebrief\b/i;
const ALIASES: Record<string, string> = {
	venue: "worship center",
	fasting: "prayer and fasting",
};

function matching(out: Output, name: string) {
	const said = name.toLowerCase().replace(/[^a-z0-9 ]/g, " ");
	const words = said
		.split(/\s+/)
		.flatMap((w) => (ALIASES[w] ?? w).split(" "))
		.filter((w) => w && !["the", "our", "a", "an", "launch", "milestone", "of", "and"].includes(w));
	const rows = (out.rows ?? []).filter((r) => r.kind === "milestone");
	if (!words.length) return [];
	return rows.filter((r) => {
		const title = r.label.toLowerCase().split(/[^a-z0-9]+/);
		return words.every((w) => title.some((t) => t.startsWith(w)));
	});
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
function dateOn(words: string, today: string): string | null {
	const m = /^([a-z]+)\.? (\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4}))?$/i.exec(words.trim());
	const month = m ? MONTHS.indexOf(captured(m, 1).slice(0, 3).toLowerCase()) : -1;
	if (!m || month < 0) return null;
	const day = Number(m[2]);
	const iso = (y: number) => `${y}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
	if (m[3]) return iso(Number(m[3]));
	const year = Number(today.slice(0, 4));
	return iso(year) >= today ? iso(year) : iso(year + 1);
}
const reasonOf = (rest: string) =>
	rest
		.trim()
		.replace(/^[,;:.–—-]+\s*/, "")
		.replace(/^because\s+/i, "")
		.replace(/[.!]\s*$/, "")
		.trim() || null;

function pastDateOn(words: string, today: string): string | null {
	const next = dateOn(words, today);
	if (!next || /\d{4}\s*$/.test(words.trim()) || next <= today) return next;
	return `${Number(next.slice(0, 4)) - 1}${next.slice(4)}`;
}
const COUNT = (field: string) =>
	new RegExp(`\\b${field}\\b(?:\\s+(?:to|was|were|is|as|should be))?\\s+(-?\\d[\\d,]*)`, "i");
const UNKNOWN = (field: string) =>
	new RegExp(
		`\\b(?:don['’]?t|do not|didn['’]?t|did not)\\b(?:\\s+\\w+)?\\s+know how many\\s+(?:launch\\s+)?${field}\\b|\\b${field}\\b(?:\\s+(?:to|as))?\\s+(?:not recorded|unknown)\\b`,
		"i",
	);
const DATE_HELD =
	/\b(?:date|held|happened|was on)\b(?:\s+(?:to|as|on|was))?\s+([a-z]+\.? \d{1,2}(?:st|nd|rd|th)?(?:,? \d{4})?)/i;
function correctionOf(text: string, today: string) {
	const held = DATE_HELD.exec(text);
	const rest = held ? text.replace(captured(held, 1), "") : text;
	const count = (field: string) => {
		if (UNKNOWN(field).test(text)) return null;
		const n = COUNT(field).exec(rest)?.[1]?.replace(/,+$/, "");
		return n === undefined ? undefined : Number(n.replace(/,/g, ""));
	};
	const fields: { actualDate?: string | null; attendance?: number | null; decisions?: number | null } = {};
	if (held) fields.actualDate = pastDateOn(captured(held, 1), today);
	const attendance = count("attendance");
	if (attendance !== undefined) fields.attendance = attendance;
	const decisions = count("decisions");
	if (decisions !== undefined) fields.decisions = decisions;
	const reason = reasonOf(/(?:[,;:–—]|\bbecause\b)\s*(.+)$/i.exec(rest)?.[1] ?? "");
	return { fields, reason, unread: held ? captured(held, 1) : null };
}
const countSaid = (n: unknown) => (n === null ? "Not recorded" : String(n));

function countdownText(f: Record<string, unknown>) {
	switch (f.countdown) {
		case "none":
			return "No launch date is set yet, so there's no countdown. An Owner or Admin sets Launch Sunday on [Launch](/launch).";
		case "postponed":
			return "The launch is postponed, so there's no countdown until a new Launch Sunday is set.";
		case "completed":
			return "Launch Sunday is already recorded on the Launch plan, so there's no countdown.";
		case "today":
			return `Launch Sunday is today, ${String(f.plannedDate)}.`;
		case "overdue":
			return `Launch Sunday was planned for ${String(f.plannedDate)}, ${counted(Number(f.daysOverdue), "day")} ago, and it isn't recorded yet.`;
		default:
			return `${counted(Number(f.daysLeft), "day")} until Launch Sunday, ${String(f.plannedDate)}, as the Launch plan counts it from today in ${String(f.timeZone)}.`;
	}
}

const prepText = (t: Row) =>
	`${t.label}${t.fields.dueDate ? ` (due ${String(t.fields.dueDate)}${t.fields.overdue ? ", overdue" : ""})` : ""}`;
function milestonesText(out: Output) {
	const f = out.facts ?? {};
	const rows = out.rows ?? [];
	const milestones = rows.filter((r) => r.kind === "milestone");
	const tasks = (id: string) => rows.filter((r) => r.kind === "item" && r.fields.milestoneId === id);
	if (f.filter === "blocked") {
		if (!milestones.length) return "No open launch milestone has an overdue linked prep task.";
		const lines = milestones.map(
			(m) =>
				`- **${m.label}**: ${tasks(m.id)
					.filter((t) => t.fields.overdue)
					.map(prepText)
					.join("; ")}`,
		);
		return `${counted(milestones.length, "launch milestone has", "launch milestones have")} an overdue prep task linked to it on the Launch plan:\n${lines.join("\n")}\n\nOnly a milestone's own linked prep tasks count.`;
	}
	if (!Number(f.milestonesTotal))
		return "Launch Sunday has no date yet, so the Launch plan has no milestones. An Owner or Admin sets Launch Sunday, and the nine Playbook milestones start then.";
	if (!milestones.length)
		return `All ${String(f.milestonesTotal)} launch milestones are marked complete on the Launch plan.`;
	const lines = milestones.map((m) => {
		const open = tasks(m.id);
		const work = open.map((t) => `${prepText(t)} — ${t.fields.assignees || "Unassigned"}`);
		const progress = `${m.fields.done} of ${counted(Number(m.fields.total), "task")} done`;
		return `- **${m.label}**: ${progress}. ${work.length ? `Open: ${work.join("; ")}` : "No open prep tasks. No owner listed."}`;
	});
	return `${milestones.length} of ${String(f.milestonesTotal)} launch milestones are still open, as the Launch plan shows them:\n${lines.join("\n")}`;
}

function readinessText(workspace: Output, phases: Output | undefined) {
	const f = workspace.facts ?? {};
	const rows = workspace.rows ?? [];
	const milestones = rows
		.filter((r) => r.kind === "milestone")
		.map((m) => {
			const v = m.fields;
			const held =
				typeof v.practicesHeld === "number" ? ` ${v.practicesHeld} of ${String(v.practicesRequired)} held.` : "";
			const by = `${String(v.completedBy)} on ${String(v.completedOn)}`;
			if (v.completed === true) return `- **${m.label}**: met.${held} Completed by ${by}.`;
			const open = rows.filter((r) => r.kind === "item" && r.fields.milestoneId === m.id);
			const review =
				v.needsReview === true ? ` Completed by ${by}, but a linked prep task has been reopened since.` : "";
			const tasks = open.length
				? ` Open: ${open.map(prepText).join("; ")}.`
				: " No open prep tasks; no one has completed it yet.";
			return `- **${m.label}**: not met.${held}${review}${tasks}`;
		});
	const head = `${String(f.milestonesDone)} of ${String(f.milestonesTotal)} launch readiness milestones are met on the Launch plan:`;
	const phase = (phases?.rows ?? []).find((r) => r.kind === "phase");
	const criteria = (phases?.rows ?? []).filter((r) => r.kind === "criterion");
	const exit = !phases
		? ["Phase readiness is for Owners and Admins, so I left the phase's exit criteria out."]
		: phase?.fields.terminal === true || !criteria.length
			? [`${String(phase?.label)} has no exit criteria to show.`]
			: [
					`Exit criteria for leaving ${String(phase?.label)} for ${String(phase?.fields.next)}, as Plant Intelligence measured them on ${phase?.fields.measuredOn}:`,
					...criteria.map((c) => {
						const status = c.fields.status === "no data yet" ? "Unknown" : c.fields.status;
						return `- ${c.label}: ${status} (${c.fields.reading ?? "no reading recorded"})`;
					}),
				];
	return [
		head,
		...milestones,
		"",
		...exit,
		"",
		"This is what your records show. Readiness is your call, not mine, and I changed nothing.",
	].join("\n");
}

function guestsText(out: Output) {
	const f = out.facts ?? {};
	if (f.recorded !== true)
		return "Launch Sunday isn't recorded on the Launch plan yet, so no first-time guests are named.";
	const guests = (out.rows ?? []).filter((r) => r.kind === "person");
	const named = Number(f.guestsNamed ?? 0);
	const head =
		f.namesVisible === false
			? `${counted(named, "first-time guest is", "first-time guests are")} named on the Launch plan for ${String(f.actualDate)}. Only an Owner or Admin sees their names.`
			: named
				? `${counted(named, "first-time guest is", "first-time guests are")} named on the Launch plan for ${String(f.actualDate)}: ${guests.map((g) => g.label).join(", ")}.`
				: `No first-time guests are named on the Launch plan for ${String(f.actualDate)} yet.`;
	const attendance = typeof f.attendance === "number" ? f.attendance : null;
	const notes = [
		attendance !== null && attendance > named
			? `The recorded attendance was ${attendance}, so not everyone who came is named.`
			: "",
		typeof f.guestsNotNamed === "number" && f.guestsNotNamed > 0
			? `The debrief says ${counted(f.guestsNotNamed, "guest wasn't", "guests weren't")} entered by name.`
			: "",
	].filter(Boolean);
	return [head, ...notes].join(" ");
}

function journalText(out: Output, system: string) {
	const rows = out.rows ?? [];
	const since = out.facts?.since;
	const quoted = system.includes(LAUNCH_RULES.historyOnly) ? ` ${LAUNCH_RULES.historyOnly}` : "";
	if (!rows.length)
		return `Launch history shows no changes since ${typeof since === "string" ? dayText(since, { weekday: "short" }) : "then"}.${quoted}`;
	const lines = rows.map((r) => {
		const f = r.fields;
		const what =
			f.change === "date" ? `${r.label} from ${String(f.from ?? "no date")} to ${String(f.to ?? "no date")}` : r.label;
		return `- ${what}, by ${String(f.by)} on ${String(f.on)}${typeof f.reason === "string" ? ` (reason: "${f.reason}")` : ""}`;
	});
	return `Since ${typeof since === "string" ? dayText(since, { weekday: "short" }) : "then"}, Launch history shows:\n${lines.join("\n")}\n\n${quoted.trim()}`.trim();
}

function summaryFrom(f: Record<string, unknown>) {
	const counts = [
		typeof f.attendance === "number" ? `${f.attendance} people attended` : null,
		typeof f.decisions === "number" ? `${f.decisions} made a decision` : null,
	].filter(Boolean);
	return `We launched on ${String(f.actualDate)}.${counts.length ? ` ${counts.join(", and ")}.` : ""} Thank you for praying for us and sending us.`;
}

const WHERE_TO_START = /\bwhere (?:should|do|can) i (?:start|begin)\b|\bwhat (?:should|do) i do first\b/i;
export function emptyChurchStart(options: LanguageModelV4CallOptions, text: string): LanguageModelV4Content[] | null {
	if (!WHERE_TO_START.test(text) || !systemText(options.prompt).includes(EMPTY_CHURCH_START)) return null;
	const countdown = turnOutputs(options.prompt).findLast((o) => o.operation === "launch.readCountdown");
	if (!countdown) return call("launch_read", { operation: "launch.readCountdown", input: {} });
	const launch = countdown.status === "available" ? countdownText(countdown.facts ?? {}) : LAUNCH_RULES.unloaded;
	return say(
		[
			launch,
			"",
			"Your church plant has no people and no meetings in Everyfield yet. Here's where to start:",
			"",
			"1. Bring your people in with the [People import](/people/import). I can give you the import template to fill in.",
			`2. Go through [Catch up](${CATCH_UP_PATH}) to mark steps from earlier phases done or set them aside.`,
			"",
			"After those, your launch tasks and Up next steps are waiting on Overview.",
		].join("\n"),
	);
}

const PHASE_FIRST = "When the user asks what to focus on, first read launch.readCountdown";
const readCountdown = () => call("launch_read", { operation: "launch.readCountdown", input: {} });
function phaseText(countdown: Output) {
	if (countdown.status !== "available") return LAUNCH_RULES.unloaded;
	const f = countdown.facts ?? {};
	return [countdownText(f), typeof f.phaseGuidance === "string" ? f.phaseGuidance : ""].filter(Boolean).join("\n\n");
}
export function phaseLead(prompt: Prompt): { read: LanguageModelV4Content[] } | { lines: string[] } {
	if (!systemText(prompt).includes(PHASE_FIRST)) return { lines: [] };
	const countdown = turnOutputs(prompt).findLast((o) => o.operation === "launch.readCountdown");
	return countdown ? { lines: [phaseText(countdown), ""] } : { read: readCountdown() };
}

const MEMBER_ASK =
	/\bwhat can i do\b|\bhow can i help\b|\bwhere (?:should|do|can) i (?:start|begin)\b|\bjust joined\b/i;
export function memberStart(options: LanguageModelV4CallOptions, text: string): LanguageModelV4Content[] | null {
	if (!MEMBER_ASK.test(text) || !systemText(options.prompt).includes(MEMBER_START)) return null;
	const outputs = turnOutputs(options.prompt);
	const countdown = outputs.findLast((o) => o.operation === "launch.readCountdown");
	if (!countdown) return readCountdown();
	const meetings = outputs.findLast((o) => o.operation === "meetings.list");
	if (!meetings) return call("meetings_read", { operation: "meetings.list", input: { window: "upcoming", limit: 3 } });
	const phase = countdown.status === "available" ? `Your church plant is in ${String(countdown.facts?.phase)}.` : "";
	const next = (meetings.rows ?? []).filter((m) => m.kind === "meeting" && m.fields.status !== "cancelled");
	return say(
		[
			[phase, phaseText(countdown)].filter(Boolean).join(" "),
			next.length
				? `Coming up:\n${next.map((m) => `- [${m.label}](/meetings/${m.id}), ${String(m.fields.when)}`).join("\n")}`
				: "",
			`Here is what you can do as a Member:\n${MEMBER_CAN}`,
			"An Owner or Admin of this church assigns tasks, so new ones for you will show up in My tasks.",
		]
			.filter(Boolean)
			.join("\n\n"),
	);
}

export function launchStep(options: LanguageModelV4CallOptions, text: string): LanguageModelV4Content[] | null {
	const tools = JSON.stringify(options.tools ?? []);
	const offers = (operation: string) => tools.includes(`"${operation}"`);
	if (!offers("launch.readCountdown")) return null;
	const system = systemText(options.prompt);
	const rule = (reply: string) => (system.includes(reply) ? say(reply) : null);
	const outputs = turnOutputs(options.prompt);
	const last = outputs.at(-1);
	const read = (operation: string, input: Record<string, unknown> = {}) => call("launch_read", { operation, input });
	const found = (operation: string) => outputs.findLast((o) => o.operation === operation);
	const propose = (operation: string, input: unknown) => call("propose_change", { operation, input });
	const proposed = typeof last?.proposalId === "string";

	const move = MOVE.exec(text);
	const named = (MILESTONES.test(text) || DERIVED.test(text)) && !/\?\s*$/.test(text);
	const complete = named ? COMPLETE.exec(text.trim()) : null;
	const reopen = named ? REOPEN.exec(text.trim()) : null;
	const guest = GUEST_ADD.exec(text.trim());
	const fresh = guest ? null : GUEST_NEW.exec(text.trim());
	const asked_for = [...lastAssistantText(options.prompt).matchAll(ASKED_GUEST)].at(-1)?.[1] ?? null;
	const pick = guest || fresh || !asked_for ? null : GUEST_PICK.exec(text.trim());
	const goalSet = GOAL_SET.exec(text);
	const goalClear = GOAL_CLEAR.test(text);
	const asked = {
		setGoal: Boolean(goalSet) || goalClear,
		countdown: COUNTDOWN.test(text),
		milestones: MILESTONES.test(text),
		goal: GOAL.test(text),
		ready: READY.test(text),
		guests: GUESTS.test(text),
		changed: CHANGED.test(text),
		move: Boolean(move),
		postpone: POSTPONE.test(text),
		record: RECORD.test(text) && /\d/.test(text),
		submit: SUBMIT.test(text),
		publish: PUBLISH.test(text),
		complete: Boolean(complete),
		reopen: Boolean(reopen),
		guest: Boolean(guest || fresh || pick),
		correct: CORRECT.test(text.trim()),
	};
	if (!Object.values(asked).some(Boolean)) return null;
	if (last?.error) return say(`I couldn't do that (${String(last.error)}).`);
	if (last?.facts?.loaded === false) return rule(LAUNCH_RULES.unloaded);
	if (asked.setGoal) {
		if (!offers("launch.setTeamGoal")) return say(GOAL_OWNER_ONLY);
		if (proposed && last) return say(goalProposed(last));
		if (goalClear) return propose("launch.setTeamGoal", { goal: null });
		const n = goalSet?.[1];
		if (n === undefined) return say(GOAL_HOW_MANY);
		return propose("launch.setTeamGoal", { goal: Number(n.replace(/,/g, "")) });
	}
	const writes =
		asked.move || asked.postpone || asked.record || asked.submit || asked.publish || asked.guest || asked.correct;
	if (writes && !offers("launch.schedule")) return rule(LAUNCH_RULES.ownerOnly);
	const guestAsk: GuestAsk | null = guest
		? { kind: "add", match: guest }
		: fresh
			? { kind: "fresh", match: fresh }
			: pick && asked_for
				? { kind: "pick", match: pick, name: asked_for }
				: null;
	if (guestAsk) {
		if (!offers("launch.addGuestAttendance")) return rule(LAUNCH_RULES.ownerOnly);
		return guestStep(outputs, guestAsk);
	}
	if (asked.correct) {
		if (!offers("launch.correctOutcome")) return rule(LAUNCH_RULES.ownerOnly);
		return correctStep(outputs, text);
	}
	const toggle = complete ?? reopen;
	if (toggle) {
		const operation = complete ? "launch.completeMilestone" : "launch.reopenMilestone";
		if (!offers(operation)) return rule(LAUNCH_RULES.ownerOnly);
		const name = captured(toggle, 1).trim();
		if (DERIVED.test(name)) return rule(LAUNCH_RULES.derived);
		const workspace = found("launch.readWorkspace");
		if (!workspace) return read("launch.readWorkspace", { filter: "all" });
		const matches = matching(workspace, name);
		const [m] = matches;
		if (proposed) return say(milestoneProposed(Boolean(complete), m));
		if (!m)
			return say(
				`No launch milestone on the Launch plan matches "${name}", so I prepared nothing. Ask me which launch milestones are left to see them by name.`,
			);
		if (matches.length > 1)
			return say(
				`More than one launch milestone matches "${name}":\n${matches.map((m) => `- **${m.label}**`).join("\n")}\n\nWhich one do you mean? I prepared nothing.`,
			);
		const done = m.fields.completed === true;
		const marked = done || m.fields.needsReview === true;
		if (complete && done) return say(`**${m.label}** is already complete on the Launch plan, so I prepared nothing.`);
		if (reopen && !marked)
			return say(`**${m.label}** isn't complete, so there's nothing to reopen. I prepared nothing.`);
		return propose(operation, { milestoneId: m.id });
	}
	if (proposed && last) return say(proposedText(asked, last));

	const countdown = found("launch.readCountdown");
	if (move) {
		if (!countdown) return read("launch.readCountdown");
		const date = dateOn(captured(move, 1), String(countdown.facts?.today));
		if (!date) return say(`I couldn't read "${move[1]}" as a date. Say it like "March 14".`);
		const reason = reasonOf(move[2] ?? "");
		if (!reason && countdown.facts?.countdown !== "none")
			return say("Why is Launch Sunday moving? The reason stays in the Launch history, so tell me in your own words.");
		return propose("launch.schedule", { date, reason });
	}
	if (asked.postpone) {
		const reason = reasonOf(/\b(?:because|since|due to|[,:;–—-])\s*(.+)$/i.exec(text)?.[1] ?? "");
		if (!reason)
			return say(
				"Why is the launch being postponed? The reason stays in the Launch history, so tell me in your own words.",
			);
		return propose("launch.postpone", { reason });
	}
	if (asked.record) {
		const attendance = /(\d[\d,]*)\s+(?:people|attended|in attendance|adults)/i.exec(text)?.[1];
		const unnamed = /(\d[\d,]*)\s+guests?\b[^,.;]*\b(?:didn'?t|did not|without|no|weren'?t)\b[^,.;]*\bnames?\b/i.exec(
			text,
		)?.[1];
		const decisions = /(\d[\d,]*)\s+decisions?\b/i.exec(text)?.[1];
		const n = (v: string | undefined) => (v === undefined ? undefined : Number(v.replace(/,/g, "")));
		return propose("launch.recordOutcome", {
			attendance: n(attendance) ?? null,
			...(decisions !== undefined && { decisions: n(decisions) }),
			...(unnamed !== undefined && { guestsNotNamed: n(unnamed) }),
		});
	}
	if (asked.submit) return propose("launch.submitDebrief", {});
	if (asked.publish) {
		const given = /\bsummary\b[^:]*:\s*([\s\S]+)$/i.exec(text)?.[1]?.trim();
		if (given) return propose("launch.publishDebriefSummary", { body: given });
		const debrief = found("launch.readDebrief");
		if (!debrief) return read("launch.readDebrief");
		if (debrief.facts?.recorded !== true)
			return say("Launch Sunday isn't recorded yet, so there's nothing to summarize.");
		return propose("launch.publishDebriefSummary", { body: summaryFrom(debrief.facts) });
	}
	if (asked.ready) {
		const workspace = found("launch.readWorkspace");
		if (!workspace) return read("launch.readWorkspace", { filter: "all" });
		const phases = found("intelligence.readExitCriteria");
		if (!phases && offers("intelligence.readExitCriteria"))
			return call("phases_read", { operation: "intelligence.readExitCriteria", input: {} });
		return say(readinessText(workspace, phases));
	}
	if (asked.goal) {
		const people = outputs.findLast((o) => o.operation === "people.listPeople");
		if (!people) return call("people_read", { operation: "people.listPeople", input: { stages: ["launch_team"] } });
		const n = Number(people.total ?? 0);
		const recorded = /Your church's recorded launch-team goal is [\d,]+ (?:person|people)\./.exec(system)?.[0];
		const goal = recorded ? ` ${recorded}` : system.includes(LAUNCH_RULES.noGoal) ? ` ${LAUNCH_RULES.noGoal}` : "";
		return say(`${counted(n, "person is", "people are")} in Launch team.${goal}`);
	}
	if (asked.guests) {
		const debrief = found("launch.readDebrief");
		if (!debrief) return read("launch.readDebrief");
		return say(guestsText(debrief));
	}
	if (asked.changed) {
		if (!offers("launch.readJournal"))
			return say("Launch history is for Owners and Admins. Ask one of them, or open [Launch](/launch).");
		if (!countdown) return read("launch.readCountdown");
		const journal = found("launch.readJournal");
		if (!journal) return read("launch.readJournal", { since: addDays(String(countdown.facts?.today), -7) });
		return say(journalText(journal, system));
	}
	if (asked.milestones) {
		const workspace = found("launch.readWorkspace");
		if (!workspace) return read("launch.readWorkspace", { filter: BLOCKED.test(text) ? "blocked" : "open" });
		return say(milestonesText(workspace));
	}
	if (asked.countdown) {
		if (!countdown) return read("launch.readCountdown");
		return say(countdownText(countdown.facts ?? {}));
	}
	return null;
}

const strip = (name: string) =>
	name
		.trim()
		.replace(/^["“”']+|["“”']+$/g, "")
		.trim();
type GuestAsk =
	| { kind: "add"; match: RegExpExecArray }
	| { kind: "fresh"; match: RegExpExecArray }
	| { kind: "pick"; match: RegExpExecArray; name: string };
function guestStep(outputs: Output[], ask: GuestAsk): LanguageModelV4Content[] {
	const wait = "Nothing changes until you approve it.";
	const read = (input: Record<string, unknown>) => call("launch_read", { operation: "launch.readDebrief", input });
	const propose = (input: unknown) => call("propose_change", { operation: "launch.addGuestAttendance", input });
	const reads = outputs.filter((o) => o.operation === "launch.readDebrief");
	const proposals = outputs.filter((o) => typeof o.proposalId === "string");
	if (reads[0]?.facts?.recorded === false) return say(NOT_RECORDED_GUESTS);
	const matchesOf = (name: string) =>
		(reads.find((o) => o.facts?.guestName === name)?.rows ?? []).filter((r) => r.fields.match === name);

	if (ask.kind === "pick") {
		const { match: pick, name } = ask;
		const out = reads.find((o) => o.facts?.guestName === name);
		if (!out) return read({ guestName: name });
		const matches = matchesOf(name);
		const at = ORDINAL[captured(pick, 1).toLowerCase()] ?? Number(pick[1]) - 1;
		const m = matches[at];
		if (proposals.length)
			return say(
				`I prepared a review card to list **${m?.label ?? name}**, already in People, as a Launch Sunday guest. No new Person is added. ${wait}`,
			);
		if (!m)
			return say(
				`I found ${counted(matches.length, "Person", "People")} matching **${name}**, so I can't tell which one you mean. I prepared nothing.`,
			);
		if (m.fields.alreadyGuest === true)
			return say(`**${m.label}** is already named as a Launch Sunday guest, so I prepared nothing.`);
		return propose({ personId: m.id });
	}
	if (ask.kind === "fresh") {
		const name = strip(captured(ask.match, 1));
		if (!reads.length) return read({});
		if (proposals.length)
			return say(
				`I prepared a review card to add **${name}** to People as a new Person with only that name, listed as a Launch Sunday guest. ${wait}`,
			);
		return propose({ displayName: name });
	}

	const names = captured(ask.match, 1)
		.split(/\s*,\s*(?:and\s+)?|\s+and\s+/)
		.map(strip);
	const valid = names.filter((n) => n && n.length <= GUEST_NAME_MAX);
	for (const name of valid) if (!reads.some((o) => o.facts?.guestName === name)) return read({ guestName: name });
	const carded = new Set(proposals.map((o) => o.rows?.[0]?.label));
	const next = valid.find((n) => !matchesOf(n).length && !carded.has(n));
	if (next) return propose({ displayName: next });
	const lines = names.map((name) => {
		if (!name) return "A guest needs a name. A first name is enough. I prepared nothing for it.";
		if (name.length > GUEST_NAME_MAX)
			return `Keep a guest's name to ${GUEST_NAME_MAX} characters or fewer. I prepared nothing for that name.`;
		const matches = matchesOf(name);
		if (!matches.length)
			return `I prepared a review card to add **${name}** to People as a new Person with only that name, listed as a Launch Sunday guest.`;
		const list = matches
			.map(
				(m, n) =>
					`${n + 1}. **${m.label}**${m.fields.detail ? ` · ${String(m.fields.detail)}` : ""}${m.fields.alreadyGuest === true ? " (already a Launch Sunday guest)" : ""}`,
			)
			.join("\n");
		return `People already ${matches.length === 1 ? "has a Person" : `has ${matches.length} People`} matching **${name}**:\n${list}\n\nIs your guest one of them? Say which (like "the first one"), or say "add ${name} as a new person". I prepared nothing for ${name} yet.`;
	});
	return say(
		[...lines, ...(proposals.length ? [`Attendance and decisions stay as recorded. ${wait}`] : [])].join("\n\n"),
	);
}

function correctStep(outputs: Output[], text: string): LanguageModelV4Content[] {
	const debrief = outputs.findLast((o) => o.operation === "launch.readDebrief");
	if (!debrief) return call("launch_read", { operation: "launch.readDebrief", input: {} });
	const f = debrief.facts ?? {};
	const last = outputs.at(-1);
	if (typeof last?.proposalId === "string") {
		const changes = ((last.rows?.[0]?.fields.changes ?? []) as { field: string; before: unknown; after: unknown }[])
			.filter((c) => c.field !== "reason")
			.map((c) => `${CORRECTED[c.field] ?? c.field} ${countSaid(c.before)} → ${countSaid(c.after)}`);
		return say(
			`I prepared a review card to correct Launch Sunday: ${changes.join(", ")}, with your reason. Anything you didn't name stays as recorded. Nothing changes until you approve it.`,
		);
	}
	if (f.recorded !== true)
		return say("Launch Sunday isn't recorded yet, so there's nothing to correct. Record it first. I prepared nothing.");
	const { fields, reason, unread } = correctionOf(text, String(f.today));
	const named = Object.keys(fields) as (keyof typeof fields)[];
	if (!named.length)
		return say("Tell me what to correct: the date it was held, attendance or decisions. I prepared nothing.");
	if (fields.actualDate === null) return say(`I couldn't read "${unread}" as a date. Say it like "Nov 8".`);
	if (fields.actualDate && fields.actualDate > String(f.today))
		return say("Launch Sunday can't be recorded for a date after today. I prepared nothing.");
	for (const k of ["attendance", "decisions"] as const) {
		const n = fields[k];
		if (typeof n === "number" && (!Number.isInteger(n) || n < 0 || n > 1_000_000))
			return say("Counts are whole numbers from 0 to 1,000,000. I prepared nothing.");
	}
	const was = (k: (typeof named)[number]) =>
		k === "actualDate"
			? fields.actualDate
				? dayText(fields.actualDate, { weekday: "short" }) === f.actualDate
				: false
			: fields[k] === f[k];
	if (named.every(was))
		return say(
			`Launch Sunday already has ${named.map((k) => `${CORRECTED[k]} ${k === "actualDate" ? String(f.actualDate) : countSaid(f[k])}`).join(" and ")} on the Launch plan, so there's nothing to correct. I prepared nothing.`,
		);
	if (!reason)
		return say(
			"Why is Launch Sunday's outcome being corrected? The reason stays in Launch history, so tell me in your own words. I prepared nothing yet.",
		);
	if (reason.length > 2_000) return say("Keep the reason to 2,000 characters or fewer. I prepared nothing.");
	return call("propose_change", { operation: "launch.correctOutcome", input: { ...fields, reason } });
}
const CORRECTED: Record<string, string> = {
	actualDate: "the date held",
	attendance: "attendance",
	decisions: "decisions",
};

function milestoneProposed(completing: boolean, m: Row | undefined) {
	const wait = "Nothing changes until you approve it.";
	const label = m?.label ?? "the milestone";
	if (!completing) return `I prepared a review card to reopen **${label}**. Its prep tasks stay as they are. ${wait}`;
	const open = Number(m?.fields.openTasks ?? 0);
	const tasks = open
		? ` ${open} of its ${String(m?.fields.total)} prep tasks ${countWord(open, "is still open and stays", "are still open and stay")} open.`
		: "";
	const review = m?.fields.needsReview === true ? " It confirms the earlier completion." : "";
	return `I prepared a review card to mark **${label}** complete.${tasks}${review} ${wait}`;
}

const refusedCard = (out: Output) =>
	typeof out.refusal === "string"
		? `${out.refusal} I prepared a card that can't be approved, and nothing changed.`
		: null;

function goalProposed(out: Output) {
	const refused = refusedCard(out);
	if (refused) return refused;
	const [plan] = (out.rows ?? []) as Row[];
	const [goal] = (plan?.fields.changes ?? []) as { before: unknown; after: unknown }[];
	const shown = (v: unknown) => (v === "No goal" ? "no goal" : String(v));
	return `I prepared a review card to change the launch-team goal from ${shown(goal?.before)} to ${shown(goal?.after)}. Nothing changes until you approve it.`;
}

function proposedText(asked: Record<string, boolean>, out: Output) {
	const [plan] = (out.rows ?? []) as Row[];
	const changes = (plan?.fields.changes ?? []) as { field: string; before: unknown; after: unknown }[];
	const of = (field: string) => changes.find((c) => c.field === field);
	const wait = "Nothing changes until you approve it.";
	const refused = refusedCard(out);
	if (refused) return refused;
	if (asked.move) {
		const date = of("launchDate");
		return `I prepared a review card to move Launch Sunday from ${String(date?.before ?? "no date")} to ${String(date?.after)}, with your reason. Prep tasks and your phase stay as they are. ${wait}`;
	}
	if (asked.postpone) return `I prepared a review card to postpone the launch, with your reason. ${wait}`;
	if (asked.record) {
		const attendance = of("attendance"),
			answer = of("guestAnswer");
		return `I prepared a review card to record Launch Sunday${attendance ? ` with attendance ${String(attendance.after)}` : ""}${answer ? ` and the debrief's guest answer "${String(answer.after)}"` : ""}. No people are created from these numbers. ${wait}`;
	}
	if (asked.submit)
		return `I prepared a review card to submit the Launch debrief. Submitting publishes nothing. ${wait}`;
	const body = of("summary")?.after;
	return `I prepared a review card to publish this summary, exactly as your sending church and network will see it:\n\n${String(
		body,
	)
		.split("\n")
		.map((l) => `> ${l}`)
		.join("\n")}\n\n${wait}`;
}
