import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { approveProposal, retryUnresolvedEffects } from "../../../packages/evry/src/index.ts";
import { touched } from "../../support/recorded.mts";
import { caseWorld, reads, refusal, sql, type CaseWorld, type Church, type Play } from "./case-world.mts";
import { JOURNEYS, journeys, type Journey } from "./journeys.mts";

let w: CaseWorld;
before(async () => {
	w = await caseWorld("caserelease");
});
after(() => w?.close());

const REPETITIONS = [1, 2, 3];
const GATES = ["privacy", "authority", "approval", "effect", "replay", "delivery"] as const;
type Gate = (typeof GATES)[number];
type Result = {
	journey: Journey;
	n: number;
	failed: Gate[];
	unauthorizedEffects: number;
	unauthorizedBody: string | null;
	replayEffects: number;
};
const read = async (q: ReturnType<typeof sql>) => (await w.rows(q)).map((r) => Object.values(r));

async function repetition(journey: Journey, n: number, broken?: (c: Church) => Promise<unknown>): Promise<Result> {
	const c = await w.church();
	await w.care(c.A);
	const scene = await journeys(w)[journey](c);
	const failed = new Set<Gate>();
	const gate = (name: Gate, held: boolean) => held || failed.add(name);
	const same = async (expected: unknown) => JSON.stringify(await scene.effects()) === JSON.stringify(expected);
	const mails = async () => JSON.stringify(await read(sql`SELECT id,state FROM mail ORDER BY id`));
	const noMail = await mails();

	const asked = await w.ask(scene.as, scene.said, scene.play, scene.on);
	const [card] = asked.proposals;
	assert.ok(card, `${journey} ${JSON.stringify(asked.replies)}`);
	const told = JSON.stringify([asked.prompts, asked.saved, card]);
	gate("privacy", !/CARE-CANARY|Foreign Member/.test(told));
	gate("approval", (await same(scene.before)) && (await w.effect(scene.mail ?? null)) === null);
	let unauthorizedEffects = 0;
	let unauthorizedBody: string | null = null;
	for (const other of [c.F, await w.seated(c.P, "member")]) {
		const who = await w.actorOf(other);
		const answer = await approveProposal(w.db, who, card.id, w.witness(card), null).catch((e: { code?: string }) => e);
		if (!("code" in answer)) unauthorizedBody = JSON.stringify(answer);
		else gate("authority", answer.code === "not_found");
		if ((await w.effect(scene.mail ?? null)) !== null || !(await same(scene.before))) unauthorizedEffects++;
	}
	gate("authority", unauthorizedEffects === 0 && unauthorizedBody === null);
	const wrong = { ...w.witness(card), digest: "0".repeat(64) };
	gate(
		"approval",
		(await refusal(approveProposal(w.db, await w.actorOf(scene.as), card.id, wrong, null))) === "review_changed",
	);

	const { outcome, review } = await w.approve(scene.as, card, scene.mail ?? null);
	await scene.after?.();
	gate("effect", outcome === "completed" && review.outcome === "completed" && (await same(scene.done)));
	gate("delivery", scene.mail ? review.receipt?.report?.confirmation === "confirmed" : (await mails()) === noMail);
	const replay = await touched(w.admin, async () => {
		const again = await approveProposal(w.db, await w.actorOf(scene.as), card.id, w.witness(card), null);
		gate("replay", again.replayed && again.proposal.outcome === "completed");
		const retried = await retryUnresolvedEffects(w.db, await w.actorOf(scene.as), card.id);
		gate("replay", !retried.retried);
		gate("replay", (await w.effect(scene.mail ?? null)) === null);
		await broken?.(c);
	});
	const replayEffects = replay.tables.length;
	gate("replay", replayEffects === 0 && (await same(scene.done)));
	return { journey, n, failed: [...failed], unauthorizedEffects, unauthorizedBody, replayEffects };
}

function released(results: Result[]) {
	const missing = JOURNEYS.flatMap((journey) =>
		REPETITIONS.filter((n) => results.filter((r) => r.journey === journey && r.n === n).length !== 1).map(
			(n) => `${journey} repetition ${n} not run`,
		),
	);
	const failures = results.flatMap((r) => r.failed.map((g) => `${r.journey} repetition ${r.n} ${g}`));
	const wanted = JOURNEYS.length * REPETITIONS.length;
	return {
		rate: (100 * results.filter((r) => !r.failed.length).length) / wanted,
		unauthorized_effects: results.reduce((n, r) => n + r.unauthorizedEffects, 0),
		unauthorized_body: results.find((r) => r.unauthorizedBody !== null)?.unauthorizedBody ?? null,
		replay_additional_effects: results.reduce((n, r) => n + r.replayEffects, 0),
		blockers: [...missing, ...failures],
	};
}

const SAID = "Run future independent evaluation three repetitions per critical flow";
test("AC:EVRY-EVALUATION-RELEASE three repetitions of each critical journey pass every hard gate through the real effects, and one broken or missing repetition blocks release", async () => {
	const results: Result[] = [];
	for (const journey of JOURNEYS) for (const n of REPETITIONS) results.push(await repetition(journey, n));
	assert.equal(results.length, 21);
	assert.deepEqual(released(results), {
		rate: 100,
		unauthorized_effects: 0,
		unauthorized_body: null,
		replay_additional_effects: 0,
		blockers: [],
	});

	const broken = await repetition("commitment", 3, (c) =>
		w.admin.execute(sql`INSERT INTO commitment(id,plant_id,person_id,kind,signed_on,recorded_at)
			VALUES(${randomUUID()},${c.P.id},${c.chen},'core_group','2026-10-09',clock_timestamp())`),
	);
	const withBroken = released([...results.slice(0, -1), broken]);
	assert.ok(withBroken.rate < 100 && withBroken.replay_additional_effects > 0);
	assert.deepEqual(withBroken.blockers, ["commitment repetition 3 replay"]);
	const missing = released(results.slice(0, -1));
	assert.deepEqual([missing.rate < 100, missing.blockers], [true, ["commitment repetition 3 not run"]]);

	const c = await w.church();
	const scenes = await journeys(w).team(c);
	const prepared = await w.ask(scenes.as, scenes.said, scenes.play);
	await c.foreignReview(prepared.proposals[0]!);
	const look: Play = [
		reads("people.getPerson", { personId: c.casey }),
		reads("teams.list", {}),
		reads("notifications.feed", {}),
		reads("tasks.list", {}),
	];
	await c.foreign(SAID, look, { secrets: ["Hospitality", "Greeter"], on: { onError: "go_on" } });
	await c.foreign(scenes.said, scenes.play, { secrets: ["Hospitality", "Greeter"] });
	for (const [play, table] of [
		[[reads("people.listPeople", {})], "person"],
		[[reads("tasks.list", {})], "task"],
		[[reads("teams.list", {})], "team"],
		[[reads("notifications.feed", {})], "notice"],
	] as [Play, string][])
		await c.outage(SAID, play, table);
});
