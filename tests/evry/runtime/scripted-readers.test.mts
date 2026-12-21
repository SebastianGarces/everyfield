import "../../support/check-local.mts";
import type { JSONObject as Result, LanguageModelV4Message } from "@ai-sdk/provider";
import assert from "node:assert/strict";
import test from "node:test";
import { DISCOVERY_START, EMPTY_CHURCH_START, RESIDENCY_RULES } from "../../../packages/evry/src/index.ts";
import { scriptedModel } from "../../../packages/evry-scripted/src/scripted.ts";

type Part = Result | "text" | "error-text";
const user = (text: string): LanguageModelV4Message => ({ role: "user", content: [{ type: "text", text }] });
const tool = (parts: Part[]): LanguageModelV4Message => ({
	role: "tool",
	content: parts.map((value, i) => ({
		type: "tool-result" as const,
		toolCallId: String(i),
		toolName: "read",
		output: typeof value === "string" ? { type: value, value: "ignored" } : { type: "json" as const, value },
	})),
});

async function ask(
	text: string,
	tools: Record<string, string[]>,
	results: Part[][],
	system: string[] = [],
	stale: Result = { error: "stale" },
) {
	const reply = await scriptedModel().doGenerate({
		prompt: [
			...system.map((content) => ({ role: "system" as const, content })),
			user("Previous request"),
			tool([stale]),
			user(text),
			...results.map(tool),
		],
		tools: Object.entries(tools).map(([name, operations]) => ({
			type: "function" as const,
			name,
			inputSchema: { enum: operations },
		})),
	});
	assert.equal(reply.content.length, 1);
	const [part] = reply.content;
	assert.ok(part);
	if (part.type === "tool-call") return { tool: part.toolName, ...JSON.parse(part.input) };
	assert.equal(part.type, "text");
	return part.text;
}

const clock = "Current time (trusted server clock): 2026-11-11T15:00:00.000Z.";
const countdown = {
	operation: "launch.readCountdown",
	status: "available",
	facts: { countdown: "today", plannedDate: "2026-11-11" },
};

test("INV-scripted-turn: invitation previews follow the current meeting and template in order without sending", async () => {
	const meeting = (id: string) => ({ operation: "meetings.list", rows: [{ kind: "meeting", id }] });
	const preview = (...results: Part[][]) =>
		ask(
			"Show me the invitation for the vision meeting",
			{ meetings_read: [], communication_read: [] },
			results,
			[],
			meeting("old"),
		);
	assert.deepEqual(await preview(), {
		tool: "meetings_read",
		operation: "meetings.list",
		input: { window: "upcoming", types: ["vision_meeting"], statuses: ["planning", "ready"], limit: 1 },
	});
	assert.deepEqual(await preview(["text", meeting("new")]), {
		tool: "communication_read",
		operation: "communication.templates.list",
		input: { meetingId: "new" },
	});
	const template = { operation: "communication.templates.list", facts: { preview: "Join us tonight" } };
	assert.equal(
		await preview([meeting("new"), "error-text", template], [meeting("another")]),
		"Join us tonight\n\nNo guests selected. Nothing sent.",
	);
	assert.deepEqual(
		await ask(
			"Set up a vision meeting Monday at Hope and invite the leaders",
			{ propose_change: ["evry.prepareMeetingInvitation"], meetings_read: [] },
			[[{ rows: [{ kind: "venue", id: "hope" }] }]],
			["Context: church.", clock],
		),
		{
			tool: "propose_change",
			operation: "evry.prepareMeetingInvitation",
			input: {
				meeting: { type: "vision_meeting", date: "2026-11-16", time: "18:30", venueId: "hope" },
				audience: { groups: ["leaders"] },
			},
		},
	);
});

test("INV-scripted-turn: start guidance needs its context and uses the latest matching result", async () => {
	for (const [cue, toolName, result, expected] of [
		[EMPTY_CHURCH_START, "launch_read", countdown, /Launch Sunday is today, 2026-11-11\.[\s\S]*People import/],
		[
			DISCOVERY_START,
			"onboarding_read",
			{ operation: "discovery.getProfile", facts: { startHere: "Meet a coach" } },
			/^Meet a coach$/,
		],
	] as const) {
		const stale = { operation: result.operation, facts: { startHere: "Old", countdown: "none" } };
		const start = (system: string[], ...results: Part[][]) =>
			ask("Where should I start?", { [toolName]: [] }, results, system, stale);
		const read = { tool: toolName, operation: result.operation, input: {} };
		assert.notDeepEqual(await start([]), read);
		assert.deepEqual(await start(["Context", cue]), read);
		assert.match(
			await start(["Context", cue], [stale, "text"], [result, "error-text", { operation: "other" }]),
			expected,
		);
	}
});

test("INV-scripted-turn: page references use only the first system and final tool errors keep their type", async () => {
	const page = 'Verified references on the user\'s page: [{"kind":"article","id":"abc"}]';
	const pdf = (...system: string[]) => ask("Get the PDF", { wiki_read: [] }, [], system);
	assert.equal(await pdf("Context", page), "Open the article on the Wiki page, then ask me again.");
	assert.deepEqual(await pdf(page, "Context"), {
		tool: "wiki_read",
		operation: "wiki.article.exportPdf",
		input: { articleId: "abc" },
	});
	assert.equal(
		await ask("Get the PDF", { wiki_read: [] }, [[{ error: "old" }, "text"]], [page]),
		"I can't find that article in your Wiki.",
	);
	assert.equal(
		await ask("Get the PDF", { wiki_read: [] }, [["error-text"]], [page]),
		"I could not read the Wiki (error-text).",
	);
	assert.equal(
		await ask("Assign Chairs to Alex", { tasks_read: [], propose_change: [] }, [["text"]]),
		"I couldn't prepare that (text).",
	);
});

test("INV-scripted-turn: handlers distinguish the last JSON result from the last matching operation", async () => {
	const failed = { error: "unavailable" };
	const role = "Only an Owner or Admin can make this change.";
	const cases: [string, Record<string, string[]>, Result, RegExp, string?][] = [
		["Undo that merge", { peopleAssessments_read: [] }, failed, /finish that \(unavailable\)/],
		["Teams without leaders", { teams_read: [] }, failed, /couldn't check the full list/],
		[
			"What email templates do we have?",
			{ communication_read: [] },
			{ rows: [{ kind: "template", label: "Welcome", fields: { origin: "system" } }] },
			/Welcome \(system\)/,
		],
		["Change our reporting region", {}, failed, /unavailable/, role],
		[
			"Who did we add?",
			{ dashboard_read: ["dashboard.activity"] },
			{
				operation: "dashboard.activity",
				status: "available",
				facts: { timeZone: "UTC" },
				rows: [{ label: "Ada", fields: { change: "person_added", date: "2026-11-10", href: "/people" } }],
			},
			/Ada/,
			clock,
		],
		["Show our pipeline", { pipeline_read: ["pipeline.listPeople"] }, failed, /unavailable/],
		["What are your planning notes?", { read_planning_notes: [] }, { notes: "Bring chairs" }, /Bring chairs/],
		["Who has access?", { settings_read: ["seats.list"] }, failed, /unavailable/],
		["How many prospects?", { people_read: [] }, { operation: "people.listPeople", total: 7 }, /7 prospects/],
		["What needs me this week?", { tasks_read: ["tasks.readUpNext"] }, failed, /unavailable/],
		[
			"Wiki menu",
			{ wiki_read: ["wiki.navigation"] },
			{ rows: [{ label: "Training", fields: { articles: 3 } }] },
			/Training: 3 articles/,
		],
		[
			"Publish our version of the Hope article",
			{ propose_change: ["wiki.organizationArticles.publish"] },
			failed,
			/unavailable/,
			"Context: sending_network.",
		],
	];
	for (const [text, tools, result, expected, cue] of cases) {
		assert.match(
			await ask(text, tools, [[{ operation: "other" }], [result, "text"]], ["Context", cue ?? ""]),
			expected,
			text,
		);
	}
	assert.deepEqual(
		await ask("Show the import receipt", { tasks_read: [] }, [[{ operation: "tasks.importReceipt" }, "text"]]),
		{ tool: "tasks_read", operation: "tasks.listTemplates", input: {} },
	);
	const metric = (count: number) => ({
		operation: "dashboard.metrics",
		status: "available",
		rows: [{ label: "Guests", fields: { count } }],
	});
	assert.equal(
		await ask("What are the key numbers on Overview?", { dashboard_read: ["dashboard.metrics"] }, [
			[metric(1), "text", metric(4)],
			[failed],
		]),
		"Overview's key numbers: Guests 4.",
	);
});

test("INV-scripted-turn: later system instructions remain separate lines in prompt order", async () => {
	const rule = "Only an Owner or Admin can change this.";
	assert.equal(await ask("Change our reporting region", {}, [], ["Context", rule]), rule);
	assert.equal(
		await ask("Move Alex to Ready", { pipeline_read: ["pipeline.listPeople"] }, [], ["Context", rule]),
		rule,
	);
	assert.equal(
		await ask(
			"Change my password",
			{},
			[],
			["Context", "- Change password: Open Settings.", "- Change password: Other."],
		),
		"Open Settings.",
	);
	const residency = Object.values(RESIDENCY_RULES)[0];
	assert.ok(residency);
	assert.equal(await ask("Tell me about residency", {}, [], ["Context", residency]), residency);
	assert.match(
		await ask(
			"What should I focus on?",
			{ tasks_read: [] },
			[[countdown, { operation: "tasks.list" }, { operation: "tasks.listFollowUpOwners" }]],
			["Context", "When the user asks what to focus on, first read launch.readCountdown", "Not covered: calendar"],
		),
		/Not covered: calendar/,
	);
});
