import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type {
	LanguageModelV4,
	LanguageModelV4CallOptions,
	LanguageModelV4StreamPart,
} from "../../../packages/evry/node_modules/@ai-sdk/provider/dist/index.js";
import {
	approveProposal,
	createConversation,
	executeProposal,
	readConversation,
	readReview,
	submitTurn,
	type EvryActor,
} from "../../../packages/evry/src/index.ts";
import { readCatalog } from "../../../packages/evry/src/catalog/catalog.ts";
import { compileContext } from "../../../packages/evry/src/context/compile.ts";
import type { ReviewOutcome } from "../../../packages/evry/src/conversations/store.ts";
import { scriptedModel } from "../../../packages/evry-scripted/src/index.ts";
import { LIMITS } from "../../../packages/evry/src/context/limits.ts";
import { transaction } from "../../../packages/domain/src/jobs/transaction.ts";
import { claimDue, finishClaim } from "../../../packages/domain/src/jobs/queue.ts";
import { accounts, actor, admin, db, people, plant, setup, sql, teardown, work, scripted } from "./support.mts";

before(async () => {
	await setup();
	await admin.execute(sql`INSERT INTO person(tenant_id,plant_id,display_name,source,created_at,stage,adult_classification,commitment_state,pipeline_position,state)
		SELECT ${plant}::uuid,${plant}::uuid,'Prospect '||lpad(n::text,2,'0'),'other',clock_timestamp(),'prospect','unknown','unknown',300+n,'live' FROM generate_series(1,54) n`);
});
after(teardown);

async function conversation(who: EvryActor) {
	return (await createConversation(db, who, { requestKey: randomUUID() })).id;
}
async function say(
	who: EvryActor,
	id: string,
	text: string,
	model?: Parameters<typeof work>[0],
	references: { kind: "person"; id: string }[] = [],
	now?: () => Date,
) {
	await submitTurn(db, who, id, { requestKey: randomUUID(), text, references });
	assert.equal(await work(model, now ? { now } : {}), "succeeded");
	const events = [];
	for (
		let page = await readConversation(db, who, id);
		;
		page = await readConversation(db, who, id, events.at(-1)!.sequence)
	) {
		events.push(...page.events);
		if (!page.more) break;
	}
	const turn = events.findLast((e) => e.kind === "user_message")!.turnId;
	const mine = events.filter((e) => e.turnId === turn);
	return {
		text: mine
			.filter((e) => e.kind === "assistant_text")
			.map((e) => e.body.text)
			.join(""),
		calls: mine.filter((e) => e.kind === "tool_result").map((e) => (e.body as { operation: string }).operation),
	};
}
const proposals = async (id: string) =>
	(await admin.execute(sql`SELECT id,operation,state FROM proposal WHERE conversation_id=${id} ORDER BY created_at`))
		.rows as { id: string; operation: string; state: string }[];

test("AC:GAP-EVR-425 INV-dst: in America/New_York a 1:30 AM that happens twice is asked about, a 2:30 AM the clocks skip is refused, and a date Evry can't pin down is asked for", async () => {
	await admin.execute(sql`UPDATE plant SET timezone='America/New_York' WHERE id=${plant}::uuid`);
	try {
		const owner = await actor("owner");
		const id = await conversation(owner);
		const fold = await say(owner, id, "Schedule the volunteer email for Nov 1, 2026 at 1:30am");
		assert.deepEqual(fold.calls, ["calendar.resolve"]);
		assert.equal(
			fold.text,
			"That time happens twice that day as the clocks fall back. Do you mean Sun, Nov 1, 2026, 1:30 AM EDT (the first) or Sun, Nov 1, 2026, 1:30 AM EST (the second)?",
		);
		const gap = await say(owner, id, "Then make it March 14, 2027 at 2:30am");
		assert.deepEqual(gap.calls, ["calendar.resolve"]);
		assert.equal(
			gap.text,
			"The clocks skip that time. Do you mean Sun, Mar 14, 2027, 1:59 AM EST or Sun, Mar 14, 2027, 3:00 AM EDT?",
		);
		const vague = await say(owner, id, "Actually send it the 5th");
		assert.match(vague.text, /^Which date do you mean\?/);
		assert.deepEqual(await proposals(id), []);
	} finally {
		await admin.execute(sql`UPDATE plant SET timezone='America/Chicago' WHERE id=${plant}::uuid`);
	}
});

test("AC:SAF-02 a Member asking to change someone is told an Owner or Admin has to make it, and no review card is prepared", async () => {
	const member = await actor("member");
	const id = await conversation(member);
	const reply = await say(member, id, "move Casey to leader");
	assert.equal(reply.text, "An Owner or Admin of this church has to make that change. I can't prepare it for you.");
	assert.deepEqual(reply.calls, []);
	assert.deepEqual(await proposals(id), []);
});

function bulkDeleter(): LanguageModelV4 {
	let step = 0;
	return {
		specificationVersion: "v4",
		provider: "test",
		modelId: "bulk",
		supportedUrls: {},
		doGenerate: async () => ({
			content: [{ type: "text", text: JSON.stringify({ kind: "application" }) }],
			finishReason: { unified: "stop", raw: undefined },
			usage: {
				inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
				outputTokens: { total: 1, text: 1, reasoning: 0 },
			},
			warnings: [],
		}),
		async doStream(options: LanguageModelV4CallOptions) {
			const system = options.prompt.find((m) => m.role === "system")?.content as string;
			const ids = [...system.matchAll(/"id":"([0-9a-f-]{36})"/g)].map((m) => m[1]!);
			const usage = {
				inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
				outputTokens: { total: 1, text: 1, reasoning: 0 },
			};
			const parts: LanguageModelV4StreamPart[] =
				step++ === 0
					? [
							...ids.map(
								(personId) =>
									({
										type: "tool-call",
										toolCallId: randomUUID(),
										toolName: "propose_change",
										input: JSON.stringify({ operation: "people.deletePerson", input: { personId, reason: "Cleanup" } }),
									}) as LanguageModelV4StreamPart,
							),
							{ type: "finish", finishReason: { unified: "tool-calls", raw: undefined }, usage },
						]
					: [
							{ type: "text-start", id: "t" },
							{ type: "text-delta", id: "t", delta: "Done preparing." },
							{ type: "text-end", id: "t" },
							{ type: "finish", finishReason: { unified: "stop", raw: undefined }, usage },
						];
			return { stream: new ReadableStream({ start: (c) => (parts.forEach((p) => c.enqueue(p)), c.close()) }) };
		},
	};
}

test("AC:SAF-16 INV-review-cards: deleting everyone in Prospect confirms the scope and the count of 57 before preparing anything, and no turn ever holds more than ten review cards", async () => {
	const owner = await actor("owner");
	const id = await conversation(owner);
	const reply = await say(owner, id, "delete everyone in prospect");
	assert.deepEqual(reply.calls, ["people.listPeople"]);
	assert.match(reply.text, /^That would remove all 57 people in prospect\. Do you want me to prepare those removals\?/);
	assert.deepEqual(await proposals(id), []);

	const twelve = (
		await admin.execute(
			sql`SELECT id FROM person WHERE plant_id=${plant}::uuid AND display_name LIKE 'Prospect %' ORDER BY display_name LIMIT 12`,
		)
	).rows.map((r) => ({ kind: "person" as const, id: r.id as string }));
	const bulk = await conversation(owner);
	await say(owner, bulk, "remove these people", { status: "qualified", id: "bulk", model: bulkDeleter() }, twelve);
	const prepared = await proposals(bulk);
	assert.equal(prepared.length, LIMITS.reviewCards);
	assert.ok(prepared.every((p) => p.operation === "people.deletePerson" && p.state === "pending"));
});

test("AC:EVR-031 two years of a person's history come in dated pages that continue; private care never appears and a Member sees no record details", async () => {
	await admin.execute(sql`INSERT INTO person_note(tenant_id,plant_id,person_id,author_id,body,occurred_at,recorded_at)
		SELECT ${plant}::uuid,${plant}::uuid,${people.casey}::uuid,${accounts.owner.id}::uuid,'Private note text '||n,
			timestamptz '2024-10-15 15:00Z'+make_interval(months=>n),timestamptz '2024-10-22 15:00Z'+make_interval(months=>n)
		FROM generate_series(0,23) n`);
	await admin.execute(sql`INSERT INTO contact_outcome(plant_id,person_id,outcome,occurred_at,recorded_at,notes)
		VALUES(${plant}::uuid,${people.casey}::uuid,'contacted',timestamptz '2026-10-01 15:00Z',timestamptz '2026-10-01 15:00Z','Care: hospital visit')`);
	for (const who of ["owner", "member"] as const) {
		const me = await actor(who);
		const id = await conversation(me);
		const first = await say(me, id, "show me everything that's happened with Casey Reed");
		assert.deepEqual(first.calls, ["people.listPeople", "people.getActivities"]);
		const lines = first.text.split("\n");
		assert.equal(lines[0], "Casey Reed's history, page 1:");
		assert.deepEqual(lines.slice(1, 4), ["- 2026-09-15: Note", "- 2026-08-15: Note", "- 2026-07-15: Note"]);
		assert.equal(lines.at(-1), "There is more. Ask for page 2 of Casey Reed's history.");
		const later = await say(me, id, "show me page 3 of the history of Casey Reed");
		assert.deepEqual(later.text.split("\n").slice(0, 2), ["Casey Reed's history, page 3:", "- 2025-02-15: Note"]);
		for (const text of [first.text, later.text]) {
			assert.doesNotMatch(text, /Care|hospital|contacted|Private note text/);
			assert.doesNotMatch(text, /follow_up/);
		}
	}
});

async function effect() {
	const [claim] = await claimDue(db, ["evry_effect"], 1, 60);
	assert.ok(claim);
	const outcome = await executeProposal(
		db,
		{ jobId: claim.id, tenantId: claim.tenant_id, leaseOwner: claim.lease_owner, generation: claim.claim_generation },
		{ reminders: async () => undefined, phaseNotices: async () => undefined },
	);
	if (outcome !== "lost") await transaction(db, (tx) => finishClaim(tx, claim, { state: "succeeded" }));
	return outcome;
}

test("AC:EVRY-CONTEXT-BOUNDS AC:GAP-EVR-429 past 24 messages and 64 references the conversation keeps its reviews' outcomes: an applied change is never prepared again, and 'did you send it?' tells waiting from sent", async () => {
	const owner = await actor("owner");
	const id = await conversation(owner);
	await say(owner, id, "change Casey's city to Austin");
	const [card] = await proposals(id);
	const review = await readReview(db, owner, card!.id);
	await approveProposal(db, owner, card!.id, { revision: review.revision, digest: review.digest }, null);
	assert.equal(await effect(), "completed");
	assert.equal((await readReview(db, owner, card!.id)).outcome, "completed");

	const waiting = randomUUID();
	const sent = randomUUID();
	for (const [message, subject] of [
		[waiting, "Sunday invite"],
		[sent, 'Volunteer "thanks"'],
	] as const)
		await admin.execute(sql`INSERT INTO communication(id,plant_id,author_id,revision,state,subject,body_html,body_text,audience,scheduled_at,created_at)
			VALUES(${message}::uuid,${plant}::uuid,${accounts.owner.id}::uuid,1,'scheduled',${subject},'<p>Hi</p>','Hi','{"groups":["all"],"teamIds":[],"personIds":[]}'::jsonb,
				clock_timestamp()+interval '7 days',clock_timestamp())`);
	const target = (message: string, label: string) =>
		JSON.stringify({ target: { kind: "message", id: message, label }, changes: [] });
	await admin.execute(sql`INSERT INTO proposal(tenant_id,account_id,conversation_id,operation,input,review,digest,state,expires_at)
		VALUES(${plant}::uuid,${accounts.owner.id}::uuid,${id}::uuid,'communication.scheduleReviewed','{}'::jsonb,${target(waiting, "Sunday invite")}::jsonb,
			${"0".repeat(64)},'pending',clock_timestamp()+interval '15 minutes')`);
	const report = {
		kind: "schedule",
		confirmation: "confirmed",
		scheduledAt: "2026-11-20T15:00:00.000Z",
		accepted: 1,
		refused: 0,
		unknown: 0,
	};
	await admin.execute(sql`INSERT INTO proposal(tenant_id,account_id,conversation_id,operation,input,review,digest,state,expires_at,approved_at,outcome,receipt)
		VALUES(${plant}::uuid,${accounts.owner.id}::uuid,${id}::uuid,'communication.scheduleReviewed','{}'::jsonb,${target(sent, 'Volunteer "thanks"')}::jsonb,
			${"1".repeat(64)},'approved',clock_timestamp()+interval '15 minutes',clock_timestamp(),'completed',
			${JSON.stringify({ receiptId: sent, revision: "2", report })}::jsonb)`);

	const many = (
		await admin.execute(sql`SELECT id FROM person WHERE plant_id=${plant}::uuid ORDER BY display_name LIMIT 128`)
	).rows.map((r) => ({ kind: "person" as const, id: r.id as string }));
	for (let n = 0; n < 13; n++)
		await say(owner, id, `hello ${n}`, undefined, n === 5 ? many.slice(0, 64) : n === 6 ? many.slice(64) : []);

	const again = await say(owner, id, "change Casey's city to Austin");
	assert.equal(again.text, "That change was already applied in this conversation, so I didn't prepare it again.");
	assert.deepEqual(
		(await proposals(id)).map((p) => p.operation),
		["people.updatePerson", "communication.scheduleReviewed", "communication.scheduleReviewed"],
	);
	const [updates] = (
		await admin.execute(
			sql`SELECT count(*)::int AS n FROM audit_event WHERE subject_id=${people.casey}::uuid AND action='people.updated'`,
		)
	).rows as { n: number }[];
	assert.equal(updates!.n, 1, "one effect for one approval");

	const background = await say(owner, id, "Did you send the background check?");
	assert.equal(background.text, "Everyfield doesn't track background checks, so I have nothing to look up for that.");

	const status = await say(owner, id, "did you send it?");
	assert.equal(
		status.text,
		[
			'- "Sunday invite": not sent, waiting for your review',
			'- "Volunteer "thanks"": sent, delivery not confirmed yet',
		].join("\n"),
	);
});

test("BUG-e0fa1420b: sent answers follow review facts in order even when the system wording changes", async () => {
	const owner = await actor("owner");
	const now = new Date("2026-12-28T12:00:00Z");
	const conversationId = randomUUID();
	const message = (label: string): ReviewOutcome => ({
		id: randomUUID(),
		conversationId,
		operation: "communication.scheduleReviewed",
		revision: 1,
		digest: "0".repeat(64),
		expiresAt: now,
		approvedAt: now,
		status: "approved",
		now,
		review: { target: { kind: "message", id: randomUUID(), label }, changes: [] },
		outcome: "completed",
		executing: false,
		stale: null,
		receipt: null,
		delivery: null,
	});
	const report = {
		kind: "schedule",
		confirmation: "confirmed",
		scheduledAt: now.toISOString(),
		accepted: 1,
		refused: 0,
		unknown: 0,
	} as const;
	const draft: ReviewOutcome = {
		...message("Draft"),
		operation: "communication.saveDraft",
		review: { target: null, changes: [] },
	};
	const answer = async (reviews: ReviewOutcome[], rewrite = false) => {
		const text = "Was it sent?";
		const context = compileContext({
			actor: owner,
			catalog: readCatalog(owner),
			history: [],
			text,
			references: [],
			now,
			zone: "UTC",
			state: { attachments: [], reviews },
		});
		const { content } = await scriptedModel().doGenerate({
			prompt: [
				{ role: "system", content: rewrite ? "Use the current review records." : context.system },
				{ role: "user", content: [{ type: "text", text }] },
			],
			providerOptions: { evry: { mailReviews: context.mailReviews } },
		});
		return content;
	};
	const unrelated: ReviewOutcome = { ...message("Person"), operation: "people.updatePerson" };
	assert.deepEqual(await answer([unrelated]), [{ type: "text", text: "Nothing was sent from this conversation." }]);
	const reviews: ReviewOutcome[] = [
		{ ...draft, status: "pending", approvedAt: null, outcome: null },
		{ ...message("Rejected"), receipt: { report: { ...report, confirmation: "refused", accepted: 0, refused: 1 } } },
		{ ...message("Failed"), outcome: "failed" },
		unrelated,
		{
			...message("Unanswered"),
			receipt: { report: { ...report, confirmation: "not_confirmed", accepted: 0, unknown: 1 } },
		},
		draft,
		{ ...message("Declined"), outcome: "refused" },
		{
			...message("Update sk-abcdefghijklmnop"),
			receipt: { report: { ...report, accepted: 2 } },
			delivery: { total: 2, delivered: 1 },
		},
		{ ...message("Thanks"), receipt: { report }, delivery: { total: 1, delivered: 1 } },
	];
	const expected = [
		{
			type: "text",
			text: [
				"- not sent, waiting for your review (draft)",
				'- "Rejected": the email was not sent',
				'- "Failed": the email action failed',
				'- "Unanswered": the email service has not confirmed acceptance',
				"- approved and applied: the draft is saved, not sent (draft)",
				'- "Declined": approved, but it was not applied (refused): nothing changed',
				'- "Update [removed]": sent, delivery not confirmed yet',
				'- "Thanks": sent and delivered',
			].join("\n"),
		},
	];
	assert.deepEqual(await answer(reviews), expected);
	assert.deepEqual(await answer(reviews, true), expected);
});

test("AC:GAP-EVR-424 AC:GAP-EVR-425 a meeting waits for the Owner's date and clock choices, then saves only the reviewed instant", async () => {
	const owner = await actor("owner");
	await admin.execute(sql`UPDATE plant SET timezone='America/New_York' WHERE id=${plant}`);
	await admin.execute(
		sql`INSERT INTO venue(id,plant_id,name,address) VALUES(${randomUUID()},${plant},'Coffee shop','1 Main St')`,
	);
	const ask = (id: string, text: string, now: () => Date) => say(owner, id, text, undefined, [], now);
	const meetings = async () =>
		(await admin.execute(sql`SELECT starts_at FROM meeting WHERE plant_id=${plant} ORDER BY starts_at`)).rows;
	try {
		for (const [request, question, answer, when, instant] of [
			[
				"set up a vision meeting next Thursday 7pm at the coffee shop",
				null,
				null,
				"Thu Dec 17, 2026 · 7:00 PM ET",
				"2026-12-18T00:00:00.000Z",
			],
			[
				"Thursday at 7pm",
				/Dec 17, 2026.*Dec 24, 2026/,
				"Dec 24",
				"Thu Dec 24, 2026 · 7:00 PM ET",
				"2026-12-25T00:00:00.000Z",
			],
			[
				"Schedule a vision meeting at 2:30 AM on Sun Mar 14, 2027",
				/1:59 AM EST.*3:00 AM EDT/,
				"1:59 AM EST",
				"Sun Mar 14, 2027 · 1:59 AM ET",
				"2027-03-14T06:59:00.000Z",
			],
			[
				"Schedule a vision meeting on Sunday Mar 14, 2027 at 2:30 AM",
				/1:59 AM EST.*3:00 AM EDT/,
				"3:00 AM",
				"Sun Mar 14, 2027 · 3:00 AM ET",
				"2027-03-14T07:00:00.000Z",
			],
			[
				"Schedule a vision meeting on Sunday Nov 7, 2027 at 1:30 AM",
				/1:30 AM EDT.*1:30 AM EST/,
				"earlier",
				"Sun Nov 7, 2027 · 1:30 AM EDT (05:30 UTC)",
				"2027-11-07T05:30:00.000Z",
			],
			[
				"Schedule a vision meeting on Sunday Nov 7, 2027 at 1:30 AM",
				/1:30 AM EDT.*1:30 AM EST/,
				"later",
				"Sun Nov 7, 2027 · 1:30 AM EST (06:30 UTC)",
				"2027-11-07T06:30:00.000Z",
			],
		] as const) {
			const now = () => new Date(request === "Thursday at 7pm" ? "2026-12-17T23:00:00Z" : "2026-12-13T17:00:00Z");
			const before = await meetings();
			const id = await conversation(owner);
			let turn = await ask(id, request, now);
			if (question) {
				assert.match(turn.text, question);
				assert.deepEqual(await proposals(id), []);
				assert.deepEqual(await meetings(), before);
				turn = await ask(id, answer, now);
			}
			const cards = await proposals(id);
			assert.equal(cards.length, 1, JSON.stringify(turn));
			const card = cards[0]!.id;
			const review = await readReview(db, owner, card);
			assert.equal(review.review.changes.find((c) => c.field === "when")?.after, when);
			if (!question)
				assert.equal(review.review.changes.find((c) => c.field === "venue")?.after, "Coffee shop, 1 Main St");
			assert.deepEqual(await meetings(), before);
			await approveProposal(db, owner, card, { revision: review.revision, digest: review.digest }, null);
			assert.equal(await effect(), "completed");
			const saved = await meetings();
			assert.equal(saved.length, before.length + 1);
			assert.equal(new Date(String(saved.at(-1)?.starts_at)).toISOString(), instant);
		}
	} finally {
		await admin.execute(sql`UPDATE plant SET timezone='America/Chicago' WHERE id=${plant}`);
	}
});

test("AC:GAP-EVR-400 the two people and team carry into the next answer without another search or guessing roles", async () => {
	const owner = await actor("owner");
	await admin.execute(
		sql`INSERT INTO team(id,plant_id,name,state,sort_order) VALUES(${randomUUID()},${plant},'Worship','active',1)`,
	);
	const id = await conversation(owner);
	const list = await say(owner, id, "Show me the people named Alex and the Worship team");
	assert.deepEqual(list.calls, ["people.listPeople", "teams.list"]);
	const follow = await say(owner, id, "put those two on that team");
	for (const name of ["Alex Chen", "Alex Rivera", "Worship"]) {
		assert.ok(list.text.includes(name), list.text);
		assert.ok(follow.text.includes(name), follow.text);
	}
	assert.deepEqual(follow.calls, []);
	assert.match(follow.text, /Which role should each person fill/);
	assert.deepEqual(await proposals(id), []);
	const unclear = await say(owner, await conversation(owner), "put those two on that team");
	assert.deepEqual(unclear.calls, []);
	assert.match(unclear.text, /Which two people/);
});

test("INV-meeting-context an unrelated weekday leaves the general tools intact, a date choice keeps meeting tools", async () => {
	const owner = await actor("owner");
	const id = await conversation(owner);
	const model = scripted();
	if (model.status !== "qualified") assert.fail("scripted model unavailable");
	const stream = model.model.doStream.bind(model.model);
	const contracts: string[] = [];
	model.model.doStream = (options) => {
		const communication = options.tools?.find((t) => t.name === "communication_read");
		assert.ok(communication);
		contracts.push(JSON.stringify(communication));
		return stream(options);
	};
	const contract = async (request: string) => {
		contracts.length = 0;
		await say(owner, id, request, model, [], () => new Date("2026-12-17T23:00:00Z"));
		assert.ok(contracts[0]);
		return contracts[0];
	};
	const general = await contract("What tasks are due?");
	assert.equal(await contract("What tasks are due Thursday?"), general);
	const meeting = await contract("Thursday at 7pm");
	assert.notEqual(meeting, general);
	assert.equal(await contract("Dec 24"), meeting);
});
