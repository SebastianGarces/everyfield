import type { LanguageModelV4CallOptions } from "@ai-sdk/provider";
import { counted } from "@everyfield/contracts/common";
import { RESIDENCY_RULES } from "@everyfield/evry";
import { call, propose, refusedText, say, turnOf, type Content, type Output, type Row } from "./scripted-turn.ts";

const ADD_PERSON = /^add (.+?) to people\.?$/i;
const CHECK_IN = /^check in (.+?) at (?:the )?(.+?)\.?$/i;
const APPOINT = /^appoint (.+?) as (?:the )?leader of (?:the )?(.+?)(?: ministry)?\.?$/i;
const CREATE_MINISTRY = /^create a ministry called (.+?)\.?$/i;
const PLAN = /^plan a vision meeting on (\d{4}-\d{2}-\d{2}) at (\d{1,2})\s*(am|pm)\.?$/i;
const SEND_DRAFT = /^send the ["“]?(.+?)["”]? draft now\.?$/i;
const MINISTRIES = /^what ministries do we have\??$/i;
const MESSAGES = /^which (draft|scheduled) messages do we have\??$/i;
const CHURCH_TEMPLATE = /^make a church document from the (.+?) template\.?$/i;
const DEBRIEF_DRAFT = /^save the debrief draft: (what went well|what to change) is (.+?)\.?$/i;
const CHURCH_DOCUMENTS = /^which documents does our church have\??$/i;
const ARCHIVE_CHURCH = /^archive the (.+?) church document\.?$/i;
const SETTINGS_READ = /^what does settings show for (the church|my account)\??$/i;
const OVERVIEW: Record<string, RegExp> = {
	"dashboard.metrics": /^what are the key numbers on overview\??$/i,
	"dashboard.activity": /^what are the recent changes on overview\??$/i,
	"dashboard.availableActions": /^what next steps does overview offer me\??$/i,
};
const AT_PLANT = /^(?:list|show) (?:me )?the (tasks|ministries|messages) (?:at|in) (.+?)\s*[?.!]?$/i;

const RESIDENCY =
	/\b(?:residency|residents?|milestones?|program|cohort|next meeting|director|feedback|private notes?)\b|\bmark\b.+\bdone\b/i;
const REVIEWED = "I prepared a review. Nothing changes until you approve it.";
const CHURCH_ONLY = "Only an Owner or Admin of this church can do that, so I didn't prepare it.";
const DISCOVERY_ONLY =
	"That is church work: People, Meetings, Launch and church settings open when you start your church, so I didn't prepare it.";
const COMPLETE = /^complete (.+?)\.?$/i;
const REOPEN = /^reopen (.+?)\.?$/i;
const MILESTONE = /\bmilestones?\b/i;
const IN_PROGRESS = /^mark (.+?) as in progress\.?$/i;
const rowsOf = (out: Output | undefined, kind?: string) =>
	(out?.rows ?? []).filter((r) => !kind || (r as Row & { kind?: string }).kind === kind);
const named = (rows: Row[], name: string) =>
	rows.find((r) => r.label.toLowerCase() === name.toLowerCase()) ??
	rows.find((r) => r.label.toLowerCase().includes(name.toLowerCase()));
const clock = (hour: string, half: string) =>
	`${String((Number(hour) % 12) + (/^p/i.test(half) ? 12 : 0)).padStart(2, "0")}:00`;

export function screenStep(options: LanguageModelV4CallOptions, text: string): Content | null {
	const { offers, last, of } = turnOf(options);
	const tools = options.tools ?? [];
	const reads = (group: string) => tools.some((t) => t.name === `${group}_read`);
	const can = (operation: string) =>
		JSON.stringify(tools.find((t) => t.name === "propose_change") ?? {}).includes(`"${operation}"`);
	const read = (group: string, operation: string, input: unknown) => call(`${group}_read`, { operation, input });
	const OWNER_ONLY = offers("discovery.getProfile") ? DISCOVERY_ONLY : CHURCH_ONLY;
	const system = options.prompt.flatMap((m) => (m.role === "system" ? [m.content] : [])).join("\n");
	const residency = Object.values(RESIDENCY_RULES).find((rule) => system.includes(rule));
	if (residency && RESIDENCY.test(text)) return say(residency);
	const settled = () => {
		if (typeof last?.proposalId === "string") return say(REVIEWED);
		if (last?.error) return say(refusedText(last));
		return null;
	};

	const overview = Object.entries(OVERVIEW).find(([operation, asked]) => asked.test(text) && offers(operation));
	if (overview) {
		const [operation] = overview;
		const got = of(operation);
		if (!got) return read("dashboard", operation, {});
		if (got.error || got.status !== "available") return say("I can't read this church's Overview.");
		const rows = rowsOf(got);
		if (operation === "dashboard.metrics")
			return say(`Overview's key numbers: ${rows.map((r) => `${r.label} ${String(r.fields.count)}`).join("; ")}.`);
		if (operation === "dashboard.activity")
			return say(
				rows.length
					? `Overview's recent changes, newest first: ${rows.map((r) => r.label).join("; ")}.`
					: "Overview shows no recent changes.",
			);
		if (rows.length) return say(`Overview's next steps for you: ${rows.map((r) => r.label).join("; ")}.`);
		return say(
			got.facts?.role === "member"
				? "Overview offers your seat no next steps: an Owner or Admin takes those."
				: "Overview has no next steps for you right now.",
		);
	}

	if (CHURCH_DOCUMENTS.test(text) && offers("documents.listOwned")) {
		const listed = of("documents.listOwned");
		if (!listed) return read("documents", "documents.listOwned", {});
		const rows = rowsOf(listed);
		return say(
			rows.length
				? `Your church's documents: ${rows.map((r) => r.label).join("; ")}.`
				: "Your church has no documents yet.",
		);
	}

	const archive = ARCHIVE_CHURCH.exec(text);
	if (archive && offers("documents.listOwned")) {
		if (!can("documents.archive")) return say(OWNER_ONLY);
		const done = settled();
		if (done) return done;
		const title = archive[1]?.trim() ?? "";
		const listed = of("documents.listOwned");
		if (!listed) return read("documents", "documents.listOwned", { title });
		const found = named(rowsOf(listed), title);
		if (!found) return say(`I can't find ${title} in your church's documents.`);
		return propose("documents.archive", { documentId: found.id });
	}

	const setting = SETTINGS_READ.exec(text);
	if (setting && offers("settings.getSection")) {
		const section = /church/i.test(setting[1] ?? "") ? "church" : "account";
		const got = of("settings.getSection");
		if (!got) return read("settings", "settings.getSection", { section });
		const rows = rowsOf(got);
		if (!rows.length) return say("Only an Owner or Admin of this church can read the church's settings.");
		const fields = (id: string) => rows.find((r) => r.id === id)?.fields ?? {};
		if (section === "account") return say(`Your account name in Settings is ${String(fields("account").name)}.`);
		const profile = fields("profile");
		return say(
			`Settings shows ${String(profile.name)}: city ${String(profile.city ?? "none")}, time zone ${String(profile.timeZone)}, church digest ${String(fields("digest").schedule)}.`,
		);
	}

	const plant = AT_PLANT.exec(text);
	if (plant && reads("oversight")) {
		const [, what = "", where = ""] = plant;
		if (what.toLowerCase() === "messages")
			return say(`Oversight doesn't show a church plant's messages, so I can't list ${where}'s messages.`);
		const plants = of("oversight.listPlants");
		if (!plants) return read("oversight", "oversight.listPlants", {});
		const found = named(rowsOf(plants), where.replace(/^the\s+/i, ""));
		if (!found) return say(`I can't find ${where} among your church plants.`);
		const view = of("oversight.getPlant");
		if (!view) return read("oversight", "oversight.getPlant", { plantId: found.id });
		const f = rowsOf(view)[0]?.fields ?? {};
		return say(
			what.toLowerCase() === "tasks"
				? `**${found.label}** tasks: ${String(f.tasks)}. Oversight shows totals only, never a task's title or who has it.`
				: `**${found.label}** ministry teams: ${String(f.ministryTeams)}. Oversight shows totals only, never who serves.`,
		);
	}

	const template = CHURCH_TEMPLATE.exec(text);
	if (template && offers("documents.templates.list")) {
		if (!can("documents.createFromTemplate")) return say(OWNER_ONLY);
		const done = settled();
		if (done) return done;
		const title = template[1]?.trim() ?? "";
		const listed = of("documents.templates.list");
		if (!listed) return read("documents", "documents.templates.list", { title });
		const found = named(rowsOf(listed), title);
		if (!found) return say(`No built-in template is called ${title}.`);
		return propose("documents.createFromTemplate", { templateId: found.id });
	}

	const debrief = DEBRIEF_DRAFT.exec(text);
	if (debrief && offers("launch.readCountdown")) {
		if (!can("launch.saveDebriefDraft")) return say(OWNER_ONLY);
		const [, area = "", words = ""] = debrief;
		return (
			settled() ??
			propose("launch.saveDebriefDraft", { [/went well/i.test(area) ? "wentWell" : "toChange"]: words.trim() })
		);
	}

	const person = ADD_PERSON.exec(text);
	if (person) {
		if (!can("people.createPerson")) return say(OWNER_ONLY);
		return settled() ?? propose("people.createPerson", { displayName: person[1]?.trim() });
	}

	const ministry = CREATE_MINISTRY.exec(text);
	if (ministry) {
		if (!can("teams.create")) return say(OWNER_ONLY);
		return settled() ?? propose("teams.create", { name: ministry[1]?.trim() });
	}

	const plan = PLAN.exec(text);
	if (plan) {
		if (!can("meetings.schedule")) return say(OWNER_ONLY);
		const [, date = "", hour = "", half = ""] = plan;
		return settled() ?? propose("meetings.schedule", { type: "vision_meeting", date, time: clock(hour, half) });
	}

	const checkIn = CHECK_IN.exec(text);
	if (checkIn) {
		const [, guest = "", meeting = ""] = checkIn;
		if (!can("meetings.checkIn")) return say(OWNER_ONLY);
		const done = settled();
		if (done) return done;
		const meetings = of("meetings.list");
		if (!meetings) return read("meetings", "meetings.list", { window: "upcoming" });
		const found = named(rowsOf(meetings, "meeting"), meeting);
		if (!found) return say(`I can't find ${meeting} in Meetings.`);
		const guests = of("meetings.listGuests");
		if (!guests) return read("meetings", "meetings.listGuests", { meetingId: found.id });
		const who = named(rowsOf(guests, "person"), guest);
		if (!who) return say(`${guest} isn't on the guest list for ${found.label}.`);
		return propose("meetings.checkIn", { meetingId: found.id, personId: who.id });
	}

	const appoint = APPOINT.exec(text);
	if (appoint) {
		const [, leader = "", team = ""] = appoint;
		if (!can("teams.appointLeader")) return say(OWNER_ONLY);
		const done = settled();
		if (done) return done;
		const teams = of("teams.list");
		if (!teams) return read("teams", "teams.list", {});
		const found = named(rowsOf(teams), team);
		if (!found) return say(`I can't find a ministry called ${team}.`);
		const people = of("people.listPeople");
		if (!people) return read("people", "people.listPeople", { search: leader });
		const who = named(rowsOf(people), leader);
		if (!who) return say(`I can't find ${leader} in People.`);
		return propose("teams.appointLeader", { teamId: found.id, personId: who.id });
	}

	if (COMPLETE.test(text) && !reads("tasks")) return say(OWNER_ONLY);

	const reopen = MILESTONE.test(text) ? null : (REOPEN.exec(text) ?? IN_PROGRESS.exec(text));
	if (reopen) {
		const operation = REOPEN.test(text) ? "tasks.reopen" : "tasks.changeStatus";
		if (!can(operation)) return say(OWNER_ONLY);
		const done = settled();
		if (done) return done;
		const title = reopen[1]?.trim() ?? "";
		const tasks = of("tasks.list");
		if (!tasks)
			return read("tasks", "tasks.list", {
				search: title,
				statuses: ["not_started", "in_progress", "blocked", "complete", "no_longer_needed"],
			});
		const found = named(rowsOf(tasks), title);
		if (!found) return say(`I can't find a task called "${title}".`);
		return propose(
			operation,
			operation === "tasks.reopen" ? { taskId: found.id } : { taskId: found.id, status: "in_progress" },
		);
	}

	if (MINISTRIES.test(text) && reads("teams")) {
		const teams = of("teams.list");
		if (!teams) return read("teams", "teams.list", {});
		const rows = rowsOf(teams);
		return say(
			rows.length ? `Your ministries: ${rows.map((r) => r.label).join("; ")}.` : "You have no ministries yet.",
		);
	}

	const send = SEND_DRAFT.exec(text);
	if (send) {
		const subject = send[1]?.trim() ?? "";
		if (!can("communication.sendReviewed")) return say(OWNER_ONLY);
		const done = settled();
		if (done) return done;
		const drafts = of("communication.list");
		if (!drafts) return read("communication", "communication.list", { subject, state: "draft" });
		const found = named(rowsOf(drafts), subject);
		if (!found) return say(`I can't find a draft called ${subject}.`);
		return propose("communication.sendReviewed", { communicationId: found.id });
	}

	const messages = MESSAGES.exec(text);
	if (messages && offers("communication.list")) {
		const state = messages[1]?.toLowerCase();
		const listed = of("communication.list");
		if (!listed) return read("communication", "communication.list", { state, limit: 50 });
		const rows = rowsOf(listed);
		return say(
			rows.length
				? `${counted(rows.length, `${state} message`)}: ${rows.map((r) => r.label).join("; ")}.`
				: `You have no ${state} messages.`,
		);
	}
	return null;
}
