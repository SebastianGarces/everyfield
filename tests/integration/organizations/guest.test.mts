import "../platform/setup.mts";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import { pipelineImportPreview } from "../../../packages/contracts/src/organizations/import.ts";
import {
	readMyResidency,
	pipelineWriter,
	readPipelineBoard,
	readPipelineGoals,
	readPipelinePersonRecord,
} from "../../../packages/domain/src/organizations/index.ts";
import { peopleMerge, withPeopleWrite } from "../../../packages/domain/src/people/index.ts";
import { ok, seeds } from "../../support/fixture.mts";
import { fixture } from "../identity/invitations-support.mts";
import {
	APP_ORIGIN,
	appCookie,
	appModule,
	closeAppPools,
	flight,
	html,
	inRequest,
	useApp,
} from "../target/wp-056/security-web.mts";

await import(createRequire(new URL("../../../packages/domain/package.json", import.meta.url)).resolve("tsx/esm"));
const f = await fixture();
after(async () => {
	await closeAppPools();
	await f.close();
});
useApp(f.runtimeUrl);
// The invitation code resolver needs a trusted client IP on the test request.
process.env.VERCEL = "1";
const boardActions = await appModule<typeof import("../../../apps/web/src/features/organizations/board/actions.ts")>(
	"features/organizations/board/actions.ts",
);
const data = await appModule<typeof import("../../../apps/web/src/features/organizations/data/actions.ts")>(
	"features/organizations/data/actions.ts",
);
const links = await appModule<typeof import("../../../apps/web/src/features/organizations/actions.ts")>(
	"features/organizations/actions.ts",
);
type Post = (request: Request) => Promise<Response>;
const { invitationRoute } = await appModule<{ invitationRoute: Post }>("features/identity/invitation/handler.ts");
const invitation = async (body: object) => {
	const response = await invitationRoute(
		new Request(APP_ORIGIN + "/api/invitation", {
			method: "POST",
			headers: { "x-vercel-forwarded-for": "192.0.2.10", origin: APP_ORIGIN, "content-type": "application/json" },
			body: JSON.stringify(body),
		}),
	);
	assert.equal(response.status, 200);
	return response.json();
};

const plant = await f.setup();
const seat = await f.invitation(plant);
// Use the recipient’s pending account throughout, without accepting the seat.
const guest = {
	cookie: await appCookie(f.admin, plant.recipient.session),
	headers: { referer: APP_ORIGIN + "/invitation" },
};
async function openInvitation() {
	const view = await invitation({ op: "read", proof: seat.proof });
	assert.equal(view.session, "pending_domain");
	assert.equal(view.fit?.fit, "recipient");
	assert.equal(view.description.status, "pending");
	assert.equal(view.description.invitationId, seat.claim.input.invitationId);
	assert.equal(view.description.subject.purpose, "seat");
	assert.equal(view.description.subject.workspace.id, plant.w.id);
}
await inRequest(guest, openInvitation);

const seed = seeds(f.admin);
const organization = await seed.organization("sending_church", { name: "Cedar Fellowship" });
const director = await seed.actor(organization, "owner");
const authority = () => f.actor(director.session);
const board = async () => ok(await readPipelineBoard(f.db, await authority(), {}));
const record = async (personId: string) => ok(await readPipelinePersonRecord(f.db, await authority(), { personId }));
const [first, next] = (await board()).stages;
assert.ok(first && next);
const person = (displayName: string, email: string | null = null) => ({
	personId: randomUUID(),
	displayName,
	email,
	stageId: first.id,
	responsibleSeatId: null,
});
async function add(displayName: string, email: string | null = null) {
	const input = person(displayName, email);
	ok(await pipelineWriter.addPerson(f.db, await authority(), input));
	return input.personId;
}
const personId = await add("River Lane", "river@example.test");
const goal = {
	goalId: randomUUID(),
	leaderTarget: 6,
	plantTarget: 2,
	targetYear: 2028,
	rationale: "East side",
	countingFrom: null,
	counts: [],
};
ok(await pipelineWriter.saveGoal(f.db, await authority(), { ...goal, expectedRevision: null }));

const directorRequest = { cookie: await appCookie(f.admin, director.session) };
const { loadMergeReview, loadUnmergeReview } = await appModule<
	typeof import("../../../apps/web/src/features/organizations/pipeline-mount.ts")
>("features/organizations/pipeline-mount.ts");
async function reviewedPair(name: string, email: string) {
	const survivorId = await add(name, email);
	const sourceId = await add(name + " Jr", email);
	const pair = { sourceId, survivorId };
	const { reviewDigest } = ok(await loadMergeReview(await authority(), pair));
	return { requestKey: randomUUID(), input: { ...pair, reviewDigest, fieldChoices: { displayName: "survivor" } } };
}
const earlier = await reviewedPair("Terry Dunn", "terry@example.test");
const merged = ok(await withPeopleWrite(f.db, await authority(), (tx, c) => peopleMerge.mergePeople(tx, c, earlier)));
const separate = await reviewedPair("Sam Cole", "sam@example.test");

const { previewRoute, saveRoute } = await appModule<{ previewRoute: Post; saveRoute: Post }>(
	"features/organizations/import/import-route.ts",
);
function upload(step: "preview" | "save", fields: object) {
	const body = new FormData();
	body.set("file", new File(["Full name,Email address\nTaylor Finch,taylor@example.test\n"], "people.csv"));
	body.set("request", JSON.stringify(fields));
	return new Request(APP_ORIGIN + "/organization/pipeline/import/" + step, {
		method: "POST",
		headers: { origin: APP_ORIGIN },
		body,
	});
}
const previewResponse = await inRequest(directorRequest, () => previewRoute(upload("preview", { columns: null })));
const preview = pipelineImportPreview.parse(ok(await previewResponse.json()));
assert.equal(preview.counts.ready, 1);
const { exportRoute } = await appModule<{ exportRoute: () => Promise<Response> }>(
	"features/organizations/data/export-route.ts",
);
type PageElement = Parameters<typeof html>[0] & { props: { children?: PageElement } };
const pages = await appModule<{
	PipelinePage(props: { searchParams: Promise<object> }): Promise<PageElement>;
	PipelinePersonPage(props: { params: Promise<{ personId: string }> }): Promise<PageElement>;
}>("features/organizations/board/routes.tsx");
async function unavailablePage(page: PageElement) {
	const payload = await flight(page);
	assert.doesNotMatch(
		payload,
		/Cedar Fellowship|Synthetic plant|River Lane|river@example|Mo Reyes|Lee West|Sam Cole|Terry Dunn|Jordan East|residency_linked|residency_invited/,
	);
	for (const id of [
		organization.id,
		personId,
		active.id,
		pending.id,
		...initial.active.history.map((event) => event.id),
	])
		assert.ok(!payload.includes(id));
	while (page.props.children) page = page.props.children;
	assert.match(await html(page, "/organization/pipeline"), /This page is not available/);
	return null;
}
async function residentInvite(name: string) {
	const resident = await seed.actor(null, "owner", { user: { name } });
	const id = await add(name, resident.email);
	const sent = await f.invitations.inviteResident(await authority(), {
		requestKey: randomUUID(),
		expectedRevision: (await record(id)).organizationRevision,
		input: { organization, personId: id, recipientEmail: resident.email },
	});
	const invitationId = sent.invitation.invitationId;
	const accept = {
		requestKey: randomUUID(),
		expectedRevision: "1",
		input: {
			invitationId,
			proof: await f.proof(invitationId),
			decision: "accept",
			choices: { shareFoundations: false, shareMilestones: true },
		},
	};
	return { id, resident, accept };
}
const active = await residentInvite("Mo Reyes");
const accepted = await f.invitations.respondResident(active.resident.session, active.accept);
assert.equal(accepted.status, "accepted");
const pending = await residentInvite("Lee West");
const target = await add("Jordan East", "jordan@example.test");
const inviteRevision = (await record(target)).organizationRevision;
const link = (
	await f.admin.execute(
		sql`SELECT revision::text, consent_revision::text AS consent FROM residency_link WHERE id=${accepted.linkId}`,
	)
).rows[0];
assert.ok(link);
const linkInput = { linkId: accepted.linkId, expectedConsentRevision: link.consent };
const residencyState = async () => ({
	active: await record(active.id),
	pending: await record(pending.id),
	target: await record(target),
	resident: ok(await readMyResidency(f.db, await f.actor(active.resident.session))),
	deliveries: (await f.admin.execute(sql`SELECT id FROM mail ORDER BY id`)).rows,
	invitations: (await f.admin.execute(sql`SELECT id,state FROM invitation ORDER BY id`)).rows,
});
const initial = await residencyState();
assert.equal(initial.active.residency.status, "linked");
assert.ok(initial.active.history.some((event) => event.kind === "residency_linked"));
assert.equal(initial.pending.residency.status, "pending");
assert.equal(initial.target.residency.status, "not_linked");
assert.equal(initial.resident.status, "linked");
assert.deepEqual(initial.resident.sharing, active.accept.input.choices);

const original = await record(personId);
assert.equal(original.name, "River Lane");
const revision = { personId, expectedRevision: original.revision };
const pipelineState = async () => ({
	board: await board(),
	person: await record(personId),
	merged: ok(await loadUnmergeReview(await authority(), { mergeId: merged.mergeId })),
	goals: ok(await readPipelineGoals(f.db, await authority())),
});
const unavailable = { status: "refused", refusal: { code: "unavailable" } };
function attempt(
	name: string,
	action: () => Promise<unknown>,
	expected: unknown = unavailable,
	state: () => Promise<unknown> = pipelineState,
) {
	test("INV-privacy: " + name, async () => {
		const before = await state();
		const result = await inRequest(guest, async () => {
			await openInvitation();
			return action();
		});
		assert.deepEqual(await state(), before);
		assert.deepEqual(result, expected);
		await inRequest(guest, openInvitation);
	});
}
attempt("PIPE.01.GU add", () => boardActions.addPerson(person("Taylor Finch")));
attempt(
	"PIPE.02.GU board",
	async () => unavailablePage(await pages.PipelinePage({ searchParams: Promise.resolve({}) })),
	null,
);
attempt(
	"PIPE.02.GU person",
	async () => unavailablePage(await pages.PipelinePersonPage({ params: Promise.resolve({ personId }) })),
	null,
);
attempt("PIPE.03.GU edit", () =>
	boardActions.editPerson({ ...revision, displayName: "River West", email: null, responsibleSeatId: null }),
);
attempt("PIPE.03.GU move", () =>
	boardActions.movePerson({ ...revision, stageId: next.id, reason: "Ready for next step" }),
);
attempt("PIPE.04.GU conversation", () =>
	boardActions.logConversation({
		conversationId: randomUUID(),
		personId,
		occurredOn: "2026-10-10",
		note: "Met for coffee",
	}),
);
attempt("PIPE.05.GU remove", () => data.removePerson(revision));
attempt(
	"PIPE.06.GU export",
	async () => {
		const response = await exportRoute();
		return [
			response.status,
			response.headers.get("location"),
			response.headers.get("content-disposition"),
			response.headers.get("x-export-people"),
			await response.text(),
		];
	},
	[303, "/organization/pipeline/export/denied", null, null, ""],
);
attempt("PIPE.07.GU import", async () =>
	(
		await saveRoute(
			upload("save", {
				importId: randomUUID(),
				fileDigest: preview.fileDigest,
				reviewDigest: preview.reviewDigest,
				columns: preview.columns.map((c) => c.choice),
				stageId: first.id,
				responsibleSeatId: null,
				duplicates: [],
			}),
		)
	).json(),
);
const mergeDenied = { status: "refused", error: { code: "unavailable" } };
attempt("PIPE.08.GU merge", () => data.mergePeople(separate), mergeDenied);
attempt(
	"PIPE.08.GU unmerge",
	() =>
		data.undoMerge({
			requestKey: randomUUID(),
			expectedRevision: merged.survivorRevision,
			input: { mergeId: merged.mergeId },
		}),
	mergeDenied,
);
attempt("PIPE.09.GU goal", () => boardActions.saveGoal({ ...goal, expectedRevision: "1", leaderTarget: 9 }));
attempt(
	"RLNK.01.GU invite",
	() =>
		boardActions.runLinkInvitation("invite", {
			requestKey: randomUUID(),
			expectedRevision: inviteRevision,
			input: { personId: target, recipientEmail: "jordan@example.test" },
		}),
	{ status: "refused", code: "unavailable", retryAt: null },
	residencyState,
);
attempt(
	"RLNK.02.GU accept",
	() => invitation({ op: "respond_resident", command: pending.accept }),
	{ status: "refused", code: "invitation_unavailable", retryAt: null },
	residencyState,
);
const denied = { status: "refused", code: "unavailable" };
attempt(
	"RLNK.03.GU sharing",
	() =>
		links.saveResidencySharing({
			requestKey: randomUUID(),
			expectedRevision: link.revision,
			input: { ...linkInput, choices: { shareFoundations: true, shareMilestones: false } },
		}),
	{ reply: denied, row: null },
	residencyState,
);
attempt(
	"RLNK.04.GU leave",
	() => links.leaveResidency({ requestKey: randomUUID(), expectedRevision: link.revision, input: linkInput }),
	denied,
	residencyState,
);
attempt(
	"RLNK.05.GU history",
	async () => unavailablePage(await pages.PipelinePersonPage({ params: Promise.resolve({ personId: active.id }) })),
	null,
	residencyState,
);
