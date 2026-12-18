import {
	answers,
	check,
	recipientHistory,
	asGuest,
	authority,
	f,
	openInvitation,
	owner,
	pending,
	w,
} from "./guest-world.mts";
import assert from "node:assert/strict";
import test from "node:test";
import { createHash, randomUUID as key } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import {
	createAssessmentJob,
	createAssessments,
	createSignals,
	runAssessmentBatch,
} from "../../../packages/domain/src/intelligence/index.ts";
import { scriptedAssessmentDrafter } from "../../../packages/evry-scripted/src/scripted-assessment.ts";
import { statusWarningsResult } from "../../../packages/contracts/src/people/index.ts";
import { ok, refused } from "../../support/fixture.mts";
import { APP_ORIGIN, appModule, inRequest, flight } from "../target/wp-056/security-web.mts";

await openInvitation();
await pending();
const people =
	await appModule<typeof import("../../../apps/web/src/features/people/actions.ts")>("features/people/actions.ts");
const records = await appModule<typeof import("../../../apps/web/src/features/people/assessments/actions.ts")>(
	"features/people/assessments/actions.ts",
);
const care = await appModule<typeof import("../../../apps/web/src/features/intelligence/actions.ts")>(
	"features/intelligence/actions.ts",
);
type Handler = { GET: (req: Request) => Promise<Response> };
const directory = await appModule<Handler>("features/people/read.ts");
const intelligence = await appModule<Handler>("features/intelligence/read.ts");
async function read(handler: Handler, what: string, input: object) {
	const params = new URLSearchParams({ what, in: JSON.stringify(input) });
	const response = await handler.GET(new Request(APP_ORIGIN + "?" + params));
	assert.equal(response.status, 200);
	return response.json();
}
const person = (displayName: string) => ({ displayName, stage: "prospect", adultClassification: "adult" });
const signal = "prayer_leader_assigned";
const assessments = createAssessments();
const signals = createSignals();
async function retirement(personId: string) {
	const warnings = statusWarningsResult.parse(ok(await read(directory, "warnings", { personId })));
	return { personId, reason: "Moved away", handoffs: [], reviewRevision: warnings.reviewRevision };
}
const png = Buffer.from(
	"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADUlEQVQImWPgEpH7DwABpAE8sdwFIwAAAABJRU5ErkJggg==",
	"base64",
);
const seed = await inRequest(owner, async () => {
	const { personId } = ok(await people.createPerson(key(), person("Avery Quinn")));
	const photo = key();
	await f.admin
		.execute(sql`INSERT INTO file_object(id,tenant_id,purpose,opaque_key,media_type,max_bytes,byte_count,sha256,state,upload_key,claim_generation)
 VALUES(${photo},${w.id},'person_photo',${"private/" + w.id + "/" + photo},'image/png',${png.length},${png.length},${createHash("sha256").update(png).digest("hex")},'ready',${photo},0)`);
	await f.admin.execute(sql`UPDATE person SET photo_object_id=${photo} WHERE id=${personId}`);
	const retiredId = ok(await people.createPerson(key(), person("Robin Reed"))).personId;
	const retired = ok(await people.retirePerson(key(), "1", await retirement(retiredId))).person;
	const { note } = ok(await people.addNote(key(), "1", { personId, body: "Private pastoral note" }));
	const date = { personId, occurredOn: "2026-01-12" };
	const lens = { score: 3, notes: "Private lens" };
	const four = { ...date, committed: lens, compelled: lens, contagious: lens, courageous: lens };
	const { assessment } = ok(await records.recordAssessment(key(), four));
	const pass = { rating: "pass" };
	const interviewInput = {
		...date,
		maturity: pass,
		gifted: pass,
		chemistry: pass,
		rightReasons: pass,
		season: pass,
		result: "qualified",
		nextSteps: "Private interview",
	};
	const { interview, person: updated } = ok(await records.recordInterview(key(), interviewInput));
	ok(await care.saveCheckIn(key(), "0", answers, "Private week"));
	const actor = await authority();
	ok(
		await signals.attest(f.db, actor, {
			requestKey: key(),
			expectedRevision: "0",
			input: { key: signal, value: "yes", detail: "Private prayer leader" },
		}),
	);
	ok(await assessments.requestRefresh(f.db, actor, { requestId: key() }));
	await runAssessmentBatch(createAssessmentJob({ embedder: null }), f.db, scriptedAssessmentDrafter(), 20);
	const current = ok(await assessments.readAssessment(f.db, actor, {})).current;
	assert.ok(current && current.lenses.length > 0);
	assert.equal(
		(await f.admin.execute(sql`SELECT ordinal FROM assessment_insight WHERE run_id=${current.runId} AND ordinal=0`))
			.rows.length,
		1,
	);
	return {
		personId,
		retired,
		note,
		four,
		assessment,
		interviewInput,
		interview,
		revision: updated.revision,
		runId: current.runId,
		retire: await retirement(personId),
	};
});
const { personId, retired, note, four, assessment, interviewInput, interview, revision, runId, retire } = seed;
const corrections = await appModule<typeof import("../../../apps/web/src/features/people/corrections/actions.ts")>(
	"features/people/corrections/actions.ts",
);
const photos = await appModule<typeof import("../../../apps/web/src/features/people/fields/actions.ts")>(
	"features/people/fields/actions.ts",
);
const { exportRoute } = await appModule<{ exportRoute: (req: Request) => Promise<Response> }>(
	"features/people/import-export/server.ts",
);
const feedback = await appModule<typeof import("../../../apps/web/src/features/intelligence/assessment-actions.ts")>(
	"features/intelligence/assessment-actions.ts",
);
const attestation = await appModule<typeof import("../../../apps/web/src/features/intelligence/signals-actions.ts")>(
	"features/intelligence/signals-actions.ts",
);
type Page = () => Promise<unknown>;
const { PlantIntelligencePage, TrendsPage } = await appModule<{ PlantIntelligencePage: Page; TrendsPage: Page }>(
	"features/intelligence/routes.tsx",
);
const { JourneyPage } = await appModule<{ JourneyPage: Page }>("features/phases/routes.tsx");
const list = () => read(directory, "view", { search: "" });
const profile = () => read(directory, "person", { personId });
const history = (what: string) => () => read(directory, what, { personId, page: 1 });
const weeks = () => read(intelligence, "history", { page: 1 });

async function reopen() {
	return inRequest(owner, async () => {
		const actor = await authority();
		return {
			list: await list(),
			retired: await read(directory, "view", { search: "retired=only" }),
			profile: ok(await profile()),
			activities: ok(await history("activities")()),
			four: ok(await history("assessments")()),
			interviews: ok(await history("interviews")()),
			weeks: ok(await weeks()),
			recipientWeeks: await recipientHistory(),
			assessment: ok(await assessments.readAssessment(f.db, actor, {})),
			signals: ok(await signals.readAttestations(f.db, actor, {})),
			people: (await f.admin.execute(sql`SELECT * FROM person WHERE tenant_id=${w.id} ORDER BY id`)).rows,
			ratings: (await f.admin.execute(sql`SELECT * FROM assessment_feedback WHERE run_id=${runId}`)).rows,
		};
	});
}
const baseline = await reopen();
assert.partialDeepStrictEqual(baseline.recipientWeeks, [
	{ id: check.week.id, note: "Recipient week", entry: { note: "Recipient week" } },
]);
for (const [data, marker] of [
	[baseline.list, "Avery Quinn"],
	[baseline.retired, "Robin Reed"],
	[baseline.activities, "Private pastoral note"],
	[baseline.four, "Private lens"],
	[baseline.interviews, "Private interview"],
	[baseline.weeks, "Private week"],
	[baseline.signals, "Private prayer leader"],
] as const)
	assert.ok(JSON.stringify(data).includes(marker), marker);
assert.ok(baseline.people.some((p) => p.id === retired.id && p.state === "retired"));

const denied = { status: "refused", code: "access_denied" };
const readDenied = { ...denied, route: true };
type Attempt = () => Promise<unknown>;
function row(name: string, ...attempts: Attempt[]) {
	test("INV-privacy: " + name, async () => {
		for (const attempt of attempts) {
			await pending();
			try {
				await asGuest(attempt);
			} finally {
				assert.deepEqual(await reopen(), baseline);
				await pending();
			}
		}
	});
}
const refuse =
	(run: Attempt, expected: object = denied) =>
	async () =>
		assert.deepEqual(await run(), expected);
const privateRefusal = (run: Attempt) => async () => {
	const reply = await run();
	const { correlationId } = refused(reply, "access_denied");
	assert.match(String(correlationId), /^[a-f0-9-]{36}$/);
	assert.deepEqual(reply, { ...denied, error: { code: "access_denied", details: {}, retry: "never", correlationId } });
};
const blocked = (page: Page) => async () => {
	const payload = await flight(await page());
	assert.match(payload, /no current seat in a church plant/);
	for (const marker of ["Harbor Plant", "Avery Quinn", "Private ", personId, runId, w.id])
		assert.ok(!payload.includes(marker));
};
const noteInput = { personId, noteId: note.id, reason: "Corrected entry" };
row(
	"PERS.01.GU quick-add",
	refuse(() => people.createPerson(key(), person("Guest addition"))),
);
row("PERS.02.GU list and profile", refuse(list, readDenied), refuse(profile, readDenied));
row(
	"PERS.03.GU edit",
	refuse(() => people.updatePerson(key(), revision, personId, { displayName: "Changed" })),
);
row(
	"PERS.04.GU change stage",
	refuse(() =>
		people.changeStatus(key(), revision, { personId, stage: "attendee", reason: "Attended Sunday", handoffs: [] }),
	),
);
row(
	"PERS.05.GU retire",
	refuse(() => people.retirePerson(key(), revision, retire)),
);
row(
	"PERS.06.GU restore",
	refuse(() => people.restorePerson(key(), retired.revision, retired.id)),
);
row(
	"PERS.07.GU set and remove photo",
	refuse(() => {
		const form = new FormData();
		form.set("requestKey", key());
		form.set("expectedRevision", revision);
		form.set("personId", personId);
		form.set("file", new File([png], "guest.png", { type: "image/png" }));
		return photos.uploadPhoto(form);
	}),
	refuse(() => photos.removePhoto(key(), revision, personId)),
);
row("PERS.08.GU export CSV", async () => {
	const response = await exportRoute(new Request(APP_ORIGIN + "/api/people/export"));
	assert.equal(response.status, 403);
	assert.equal(response.headers.get("content-disposition"), null);
	assert.equal(await response.text(), "");
});
row(
	"NOTE.01.GU create",
	refuse(() => people.addNote(key(), revision, { personId, body: "New note" })),
);
row("NOTE.02.GU read", refuse(history("activities"), readDenied));
row(
	"NOTE.03.GU edit",
	refuse(() => people.editNote(key(), note.revision, { ...noteInput, body: "Changed" })),
);
row(
	"NOTE.04.GU delete",
	refuse(() => people.deleteNote(key(), note.revision, noteInput)),
);
row(
	"FOUR.01.GU record",
	refuse(() => records.recordAssessment(key(), four)),
);
row("FOUR.02.GU read", refuse(history("assessments"), readDenied));
row(
	"FOUR.03.GU correct",
	refuse(() =>
		corrections.correctRecord(key(), assessment.revision, {
			personId,
			recordType: "assessment",
			recordId: assessment.id,
			reason: "Correction",
			changes: { compelled: { score: 5, notes: "Changed" } },
		}),
	),
);
row(
	"INTV.01.GU record",
	refuse(() => records.recordInterview(key(), interviewInput)),
);
row("INTV.02.GU read", refuse(history("interviews"), readDenied));
row(
	"INTV.03.GU correct",
	refuse(() =>
		corrections.correctRecord(key(), interview.revision, {
			personId,
			recordType: "interview",
			recordId: interview.id,
			reason: "Correction",
			changes: { nextSteps: "Changed" },
		}),
	),
);
row(
	"CHKN.01.GU save",
	privateRefusal(() => care.saveCheckIn(key(), check.revision, answers, "Guest week")),
);
row("CHKN.02.GU history", privateRefusal(weeks));
row(
	"CHKN.03.GU correct",
	privateRefusal(() =>
		care.correctCheckIn(key(), check.revision, check.week.id, { ...answers, pace: "strained" }, "Changed"),
	),
);
row("ASMT.01.GU assessment and lenses", blocked(PlantIntelligencePage));
row(
	"ASMT.02.GU rate insight",
	privateRefusal(() => feedback.submitAssessmentFeedback({ runId, ordinal: 0, rating: "useful", comment: "" })),
);
row(
	"ASMT.03.GU toggle attestation",
	privateRefusal(() =>
		attestation.correctSignal(key(), "1", { action: "correct", key: signal, value: "not_yet", detail: "Changed" }),
	),
);
row("ASMT.04.GU journey and trends", blocked(JourneyPage), blocked(TrendsPage));
