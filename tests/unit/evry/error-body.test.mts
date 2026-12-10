import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { EvryRefusal, projectError, type EvryErrorCode } from "../../../packages/evry/src/context/errors.ts";
import { readConversation } from "../../../apps/web/src/features/evry/conversation/api.ts";
import { readStagedPhoto } from "../../../apps/web/src/features/evry/review/api.ts";

const ID = "11111111-1111-4111-8111-111111111111";
const CODES = Object.keys({
	not_found: 1,
	access_denied: 1,
	church_changed: 1,
	discovery_read_only: 1,
	invalid_input: 1,
	run_active: 1,
	model_unavailable: 1,
	model_paused: 1,
	evry_unavailable: 1,
	mail_paused: 1,
	source_unavailable: 1,
	interrupted: 1,
	review_changed: 1,
	review_expired: 1,
	review_closed: 1,
	photo_unavailable: 1,
	attachment_elsewhere: 1,
	attachment_gone: 1,
	file_changed: 1,
	review_limit: 1,
	already_applied: 1,
	not_assigned: 1,
	assignee_ineligible: 1,
	owner_ineligible: 1,
	invalid_subject: 1,
	dependency_cycle: 1,
	protected_owner: 1,
	question_limit: 1,
	unknown: 1,
} satisfies Record<EvryErrorCode, 1>) as EvryErrorCode[];

type Reply = { body: BodyInit | null; status: number };
const json = (body: unknown, status: number): Reply => ({ body: JSON.stringify(body), status });
const notJson: Reply = { body: "<!doctype html><title>502</title>", status: 502 };
function serve(reply: Reply) {
	globalThis.fetch = (async () => new Response(reply.body, { status: reply.status })) as typeof fetch;
}
const routeError = (code: EvryErrorCode) =>
	projectError(code === "unknown" ? new Error("boom") : new EvryRefusal(code));
const page = {
	conversation: {
		id: ID,
		title: "New conversation",
		context: "plant",
		lastSequence: 0,
		activeTurnId: null,
		updatedAt: "2026-11-30T15:00:00.000Z",
		discovery: false,
	},
	run: null,
	events: [],
	reviews: {},
	invitationShares: {},
	signupCodes: {},
	more: false,
};
const photo = new Uint8Array([137, 80, 78, 71]);

const fetchers = [
	{ name: "call", run: () => readConversation(ID), ok: json(page, 200), value: page },
	{ name: "readStagedPhoto", run: () => readStagedPhoto(ID), ok: { body: photo, status: 200 }, value: null },
];

for (const { name, run, ok, value } of fetchers) {
	test(`evry ${name}: the route's ok body is returned`, async () => {
		serve(ok);
		const got = await run();
		assert.equal(got.status, "ok");
		if (got.status !== "ok") return;
		if (value) assert.deepEqual(got.value, value);
		else assert.deepEqual(new Uint8Array(await (got.value as Blob).arrayBuffer()), photo);
	});
	test(`evry ${name}: every refused error the route projects comes back as that refusal, unknown outcomes are lost`, async () => {
		for (const code of CODES) {
			const error = routeError(code);
			serve(json({ error }, 409));
			const got = await run();
			if (error.outcome === "refused") assert.deepEqual(got, { status: "refused", code, error }, code);
			else assert.deepEqual(got, { status: "lost" }, code);
		}
	});
	test(`evry ${name}: a failure body that is not JSON or has the wrong shape is lost`, async () => {
		const error = routeError("not_found");
		for (const reply of [
			notJson,
			{ body: null, status: 500 },
			json({ error: { ...error, code: "teapot" } }, 409),
			json({ error: { ...error, retry: "later" } }, 409),
			json({ error: { code: "not_found", outcome: "refused" } }, 404),
			json(error, 404),
			json({ error: null }, 404),
		]) {
			serve(reply);
			assert.deepEqual(await run(), { status: "lost" }, String(reply.body));
		}
	});
}
