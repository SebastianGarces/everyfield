import "../../support/check-local.mts";
import test from "node:test";
import assert from "node:assert/strict";
import { scriptedModel } from "../../../packages/evry-scripted/src/scripted.ts";

async function firstRead(text: string) {
	const reply = await scriptedModel().doGenerate({
		prompt: [{ role: "user", content: [{ type: "text", text }] }],
		tools: [{ type: "function", name: "people_read", inputSchema: {} }],
	} as never);
	const call = reply.content.find((c) => c.type === "tool-call");
	assert.ok(call && call.type === "tool-call", `no tool call for ${JSON.stringify(text)}`);
	return { tool: call.toolName, ...JSON.parse(call.input) };
}

test("INV-scripted-model: the scripted model asks people.listPeople for the page size the words ask for", async () => {
	const page = (input: unknown) => ({ tool: "people_read", operation: "people.listPeople", input });
	assert.deepEqual(await firstRead("Which people should I call?"), page({ limit: 24 }));
	assert.deepEqual(await firstRead("Show me all people"), page({ limit: 100 }));
	assert.deepEqual(await firstRead("Show me every person and their members"), page({ limit: 100 }));
	assert.deepEqual(await firstRead("Show me people 10 at a time"), page({ limit: 10 }));
	assert.deepEqual(await firstRead("List everyone"), page({ limit: 24 }));
});

test("INV-scripted-model: the people words match whole words only", async () => {
	const reply = await scriptedModel().doGenerate({
		prompt: [{ role: "user", content: [{ type: "text", text: "Tell me about Peoplesoft" }] }],
		tools: [{ type: "function", name: "people_read", inputSchema: {} }],
	} as never);
	assert.equal(
		reply.content.some((c) => c.type === "tool-call"),
		false,
	);
});

async function step(
	text: string,
	tools: string[],
	system = "Current time (trusted server clock): 2026-11-11T15:00:00.000Z. ",
) {
	const reply = await scriptedModel().doGenerate({
		prompt: [
			{ role: "system", content: system },
			{ role: "user", content: [{ type: "text", text }] },
		],
		tools: tools.map((name) => ({ type: "function", name, inputSchema: {} })),
	} as never);
	return reply.content.map((c) =>
		c.type === "tool-call" ? { tool: c.toolName, ...JSON.parse(c.input) } : c.type === "text" ? c.text : c.type,
	);
}

test("INV-scripted-model: a task titled with prayer is task data, read from the Tasks tools", async () => {
	const classify = await scriptedModel().doGenerate({
		prompt: [{ role: "user", content: [{ type: "text", text: 'Find the task titled "Pray for the launch"' }] }],
		responseFormat: { type: "json" },
	} as never);
	assert.deepEqual(classify.content, [{ type: "text", text: '{"kind":"application"}' }]);
	const [first] = await step('Find the task titled "Pray for the launch"', ["tasks_read", "people_read"]);
	assert.deepEqual(first, {
		tool: "tasks_read",
		operation: "tasks.list",
		input: {
			search: "Pray for the launch",
			statuses: ["not_started", "in_progress", "blocked", "complete", "no_longer_needed"],
		},
	});
});

test("INV-scripted-model: a weekly reminder is one tasks.create review due on the church's next Monday", async () => {
	const [first] = await step("remind me every monday to review the pipeline", ["tasks_read", "propose_change"]);
	assert.deepEqual(first, {
		tool: "propose_change",
		operation: "tasks.create",
		input: {
			title: "Review the pipeline",
			due: "2026-11-16",
			assigneeIds: ["me"],
			recurrence: { frequency: "weekly" },
		},
	});
});

test("INV-scripted-model: a context with no task tools says it can't read tasks", async () => {
	assert.deepEqual(await step("whats overdue", []), [
		"I can't read tasks or follow-ups in this context. Switch to a church to ask about its tasks.",
	]);
});

test("INV-scripted-model: a seat whose propose tool offers only notification changes is told an Owner or Admin sends email, and nothing is proposed", async () => {
	const reply = (text: string, operations: string[]) =>
		scriptedModel().doGenerate({
			prompt: [{ role: "user", content: [{ type: "text", text }] }],
			tools: [
				{ type: "function", name: "communication_read", inputSchema: {} },
				{
					type: "function",
					name: "propose_change",
					inputSchema: { type: "object", properties: { operation: { type: "string", enum: operations } } },
				},
			],
		} as never);
	const member = ["notifications.markSelectedRead", "notifications.setPreferences"];
	const send = await reply("send the welcome email again to everyone", member);
	assert.deepEqual(send.content, [
		{
			type: "text",
			text: "Sending or changing email needs an Owner or Admin of this church. Ask one of them to do it.",
		},
	]);
	const draft = await reply("draft an email to the launch team", member);
	assert.equal(
		draft.content.some((c) => c.type === "tool-call" && c.toolName === "propose_change"),
		false,
	);
	const owner = await reply("send the welcome email again to everyone", [...member, "communication.retryProvenFailed"]);
	const call = owner.content.find((c) => c.type === "tool-call");
	assert.ok(call && call.type === "tool-call");
	assert.deepEqual(JSON.parse(call.input), { operation: "communication.get", input: { subject: "welcome email" } });
});

test("INV-scripted-model: the stream sends the reply's text word by word, then its tool calls and the finish, with no timer", async () => {
	const tools = [{ type: "function", name: "people_read", inputSchema: {} }];
	const options = (text: string, abortSignal?: AbortSignal) =>
		({ prompt: [{ role: "user", content: [{ type: "text", text }] }], tools, abortSignal }) as never;
	const plain = (part: Record<string, unknown>) => {
		const { id: _id, toolCallId: _call, ...rest } = part;
		return rest;
	};
	const timers = { setTimeout, setInterval, setImmediate };
	const refuse = () => {
		throw new Error("the scripted stream started a timer");
	};
	for (const ask of ["formatting demo", "Which people should I call?"]) {
		const generated = await scriptedModel().doGenerate(options(ask));
		Object.assign(globalThis, { setTimeout: refuse, setInterval: refuse, setImmediate: refuse });
		try {
			const { stream } = await scriptedModel().doStream(options(ask));
			const parts = (await Array.fromAsync(stream)) as Record<string, unknown>[];
			const expected = [
				{ type: "stream-start", warnings: [] },
				...generated.content.flatMap((c) =>
					c.type === "text"
						? [
								{ type: "text-start" },
								...(c.text.match(/\S+\s*/g) ?? []).map((delta) => ({ type: "text-delta", delta })),
								{ type: "text-end" },
							]
						: [c],
				),
				{ type: "finish", finishReason: generated.finishReason, usage: generated.usage },
			];
			assert.deepEqual(parts.map(plain), expected.map(plain), ask);
		} finally {
			Object.assign(globalThis, timers);
		}
	}
	const words = await scriptedModel().doGenerate(options("formatting demo"));
	assert.ok(words.content.some((c) => c.type === "text" && c.text.split(/\s+/).length > 10));
	const aborted = new AbortController();
	aborted.abort();
	const { stream } = await scriptedModel().doStream(options("formatting demo", aborted.signal));
	assert.deepEqual(await Array.fromAsync(stream), []);
});

test("INV-scripted-model: an intervening tool breaks an immediate team reference but leaves a guest question in history", async () => {
	const user = (text: string) => ({ role: "user" as const, content: [{ type: "text" as const, text }] });
	const tool = {
		role: "tool" as const,
		content: [
			{
				type: "tool-result" as const,
				toolCallId: "old",
				toolName: "tasks_read",
				output: { type: "json" as const, value: { operation: "tasks.eligibleAssignees", rows: [] } },
			},
		],
	};
	const reply = async (answer: string, follow: string) =>
		(
			await scriptedModel().doGenerate({
				prompt: [
					user("Show the earlier results"),
					{ role: "assistant", content: [{ type: "text", text: answer }] },
					tool,
					user(follow),
				],
				tools: [{ type: "function", name: "tasks_read", inputSchema: {} }],
			})
		).content;
	assert.deepEqual(await reply("People: Alex Chen and Alex Rivera\n\nTeam: Worship", "put those two on that team"), [
		{ type: "text", text: "Which two people and which team do you mean?" },
	]);
	const [read] = await reply(
		"Who should split the 6 new guests? Please give both full names.",
		"Carlos Mendez and Ana Rivera",
	);
	assert.ok(read?.type === "tool-call");
	assert.equal(read.toolName, "tasks_read");
	assert.deepEqual(JSON.parse(read.input), { operation: "tasks.eligibleAssignees", input: {} });
});
