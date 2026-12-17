import {
	appCookie,
	appModule,
	closeAppPools,
	flight,
	html,
	inRequest,
	useApp,
} from "../target/wp-056/security-web.mts";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after, before } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import {
	createAssessmentJob,
	createAssessments,
	createSignals,
	runAssessmentBatch,
} from "../../../packages/domain/src/intelligence/index.ts";
import { scriptedAssessmentDrafter } from "../../../packages/evry-scripted/src/scripted-assessment.ts";
import { ok, refused, type Actor } from "../../support/fixture.mts";
import { sendingFixtures } from "../organizations/sending-world.mts";
import { church, type Church, type ChurchPlant } from "./assessment-church.mts";

const roles = {
	ML: "Member who leads a team",
	MB: "Member",
	OD: "Organization director",
	OM: "Organization staff member",
	RD: "Residency director",
	DS: "Discovery planter",
	RS: "Linked resident",
	XT: "Another church plant's Owner",
	SO: "Signed-out visitor",
	TR: "Feedback triager",
};
type Role = keyof typeof roles;
type Page = () => Promise<Parameters<typeof html>[0]>;
let pages: { PlantIntelligencePage: Page; AttestationsPage: Page };
let feedback: typeof import("../../../apps/web/src/features/intelligence/assessment-actions.ts");
let signals: typeof import("../../../apps/web/src/features/intelligence/signals-actions.ts");
let w: Church;
let plant: ChurchPlant;
let actors: Record<Exclude<Role, "SO"> | "Owner" | "Admin", Actor>;
let runId: string;
const key = "prayer_leader_assigned";
const detail = "Harbor prayer coordinator";

before(async () => {
	w = await church("assessment_access");
	const f = w.database;
	useApp(f.logins.runtime.url.href);
	pages = await appModule("features/intelligence/routes.tsx");
	feedback = await appModule("features/intelligence/assessment-actions.ts");
	signals = await appModule("features/intelligence/signals-actions.ts");
	const org = sendingFixtures(f);
	const { O, A, D, R, seats } = await org.scene("owner");
	await org.residency(A, seats.D, D);
	await org.link(O, await org.place(A, "Casey Lee"), R);
	await w.release("methodology-2026.11");
	plant = await w.harvest("Harbor", { network: O });
	const lead = await f.actor(plant, "member");
	const linked = await w.rows(
		sql`UPDATE person SET linked_account_id=${lead.id} WHERE id IN
			(SELECT t.person_id FROM team_tenure t JOIN team_role r ON r.id=t.role_id
			 WHERE t.plant_id=${plant.id} AND r.responsibility_key='worship' AND r.leadership) RETURNING id`,
	);
	assert.equal(linked.length, 1);
	const triager = await f.actor(null);
	await w.admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);
	actors = {
		Owner: plant.owner,
		Admin: await f.actor(plant, "admin"),
		ML: lead,
		MB: await f.actor(plant, "member"),
		OD: A,
		OM: await f.actor(O, "member"),
		RD: D,
		DS: await f.actor(null),
		RS: R,
		XT: f.actors.owner,
		TR: triager,
	};
	ok(
		await createSignals().attest(w.db, plant.actor, {
			requestKey: randomUUID(),
			expectedRevision: "0",
			input: { key, value: "yes", detail },
		}),
	);
	const assessments = createAssessments();
	ok(await assessments.requestRefresh(w.db, plant.actor, { requestId: randomUUID() }));
	await runAssessmentBatch(createAssessmentJob({ embedder: null }), w.db, scriptedAssessmentDrafter(), 20);
	const { current } = ok(await assessments.readAssessment(w.db, plant.actor, {}));
	assert.ok(current);
	runId = current.runId;
	assert.equal(
		(await w.rows(sql`SELECT ordinal FROM assessment_insight WHERE run_id=${runId} AND ordinal=0`)).length,
		1,
	);
});
after(async () => {
	await closeAppPools();
	await w?.database.close();
});

const ratings = () =>
	w.rows(sql`SELECT account_id,rating FROM assessment_feedback WHERE run_id=${runId} AND ordinal=0`);
async function attestation() {
	const page = ok(await createSignals().readAttestations(w.db, plant.actor, {}));
	const entry = page.signals.find((s) => s.key === key);
	assert.ok(entry);
	return { value: entry.value, revision: entry.revision, detail: entry.detail };
}
const request = async (role: Role | "Owner" | "Admin") => ({
	cookie: role === "SO" ? "" : await appCookie(w.admin, actors[role].session),
});

async function blocked(role: Role, req: { cookie: string }, page: Page, path: string) {
	const result = inRequest(req, page);
	if (role === "SO") {
		await assert.rejects(result, { digest: `NEXT_REDIRECT;replace;/signin?returnTo=${encodeURIComponent(path)};307;` });
	} else if (role === "XT") {
		// These pages select the caller's own plant. Its blank form cannot edit Harbor's answer.
		const rendered = await html(await result, path);
		if (path === "/intelligence") {
			assert.match(rendered, /assessment is on its way/);
			assert.doesNotMatch(rendered, /Was this useful\?/);
		} else {
			assert.match(rendered, /aria-label="Answer: Prayer leader assigned"/);
			assert.doesNotMatch(rendered, /aria-label="(?:Update|Renew): Prayer leader assigned"/);
			assert.ok(!rendered.includes(detail));
		}
	} else {
		const rendered = await flight(await result);
		assert.match(
			rendered,
			role === "ML" || role === "MB" ? /for Owners and Admins/ : /no current seat in a church plant/,
		);
	}
}

for (const role of Object.keys(roles) as Role[]) {
	test(`INV-assessment: ASMT.02.${role} ${roles[role]} cannot rate the insight`, async () => {
		const req = await request(role);
		await blocked(role, req, pages.PlantIntelligencePage, "/intelligence");
		const result = await inRequest(req, () =>
			feedback.submitAssessmentFeedback({ runId, ordinal: 0, rating: "useful", comment: "" }),
		);
		if (role === "SO") assert.equal(result.status, "signed_out");
		else refused(result, role === "XT" ? "not_found" : "access_denied");
		assert.deepEqual(await ratings(), []);
	});
	test(`INV-assessment: ASMT.03.${role} ${roles[role]} cannot change the attestation`, async () => {
		const req = await request(role);
		const prior = await attestation();
		assert.deepEqual(prior, { value: "yes", revision: "1", detail });
		await blocked(role, req, pages.AttestationsPage, "/intelligence/attestations");
		const result = await inRequest(req, () =>
			signals.correctSignal(randomUUID(), prior.revision, {
				action: "correct",
				key,
				value: "not_yet",
				detail: "Waiting on Grace",
			}),
		);
		refused(result, role === "XT" ? "not_current" : "access_denied");
		assert.deepEqual(await attestation(), prior);
	});
}

for (const [role, rating, label] of [
	["Owner", "useful", "Useful"],
	["Admin", "not_useful", "Not useful"],
] as const) {
	test(`INV-assessment: ${role} sees the saved “${label}” rating`, async () => {
		const req = await request(role);
		const saved = ok(
			await inRequest(req, () => feedback.submitAssessmentFeedback({ runId, ordinal: 0, rating, comment: "" })),
		);
		assert.equal(saved.feedback?.rating, rating);
		const rendered = await html(await inRequest(req, pages.PlantIntelligencePage), "/intelligence");
		const buttons = rendered.match(/<button[^>]*aria-pressed="true"[^>]*>.*?<\/button>/gs);
		assert.ok(buttons?.some((b) => b.includes(label)));
		assert.deepEqual(
			(await ratings()).filter((r) => r.account_id === actors[role].id),
			[{ account_id: actors[role].id, rating }],
		);
	});
}
