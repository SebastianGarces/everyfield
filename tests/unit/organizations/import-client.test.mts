import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { previewOf, saveImport } from "../../../apps/web/src/features/organizations/import/import-client.ts";
import { NOBODY, type Review } from "../../../apps/web/src/features/organizations/import/model.ts";

const STAGE = "3a4b5c6d-7e8f-4a1b-9c2d-3e4f5a6b7c8d";
const CASEY = "8d7c6b5a-4f3e-4d2c-9b1a-0f9e8d7c6b5a";
const preview = {
	fileName: "rows.csv",
	fileDigest: "f".repeat(64),
	reviewDigest: "r".repeat(64),
	columns: [
		{ title: "Full name", choice: "name", locked: false },
		{ title: "Email address", choice: "email", locked: false },
		{ title: "Have you completed a background check?", choice: "skip", locked: true },
	],
	rows: [
		{
			row: 1,
			status: "ready",
			name: "Jordan Reyes",
			email: "jordan@example.test",
			stageId: STAGE,
			problems: [],
			existing: [],
			sameAs: [],
		},
		{
			row: 2,
			status: "duplicate",
			name: "Casey Lee",
			email: "casey@example.test",
			stageId: STAGE,
			problems: [],
			existing: [{ personId: CASEY, name: "Casey Lee" }],
			sameAs: [],
		},
		{
			row: 3,
			status: "invalid",
			name: null,
			email: "nobody@example.test",
			stageId: null,
			problems: ["name_required"],
			existing: [],
			sameAs: [],
		},
	],
	counts: { rows: 3, ready: 1, invalid: 1, duplicates: 1 },
};
const result = {
	added: [{ row: 1, personId: CASEY }],
	skipped: [2],
	refused: [{ row: 3, problems: ["name_required"] }],
};

type Reply = { body: string; status: number };
const json = (body: unknown, status = 200): Reply => ({ body: JSON.stringify(body), status });
const notJson: Reply = { body: "<!doctype html><title>502</title>", status: 502 };
function serve(reply: Reply) {
	const sent: string[] = [];
	globalThis.fetch = (async (url: string, init?: RequestInit) => {
		sent.push(`${init?.method} ${url}`);
		return new Response(reply.body, { status: reply.status, headers: { "content-type": "application/json" } });
	}) as typeof fetch;
	return sent;
}

const file = new File(["Full name,Email address\nJordan Reyes,jordan@example.test\n"], "rows.csv");
const review: Review = {
	file,
	preview: preview as Review["preview"],
	stageId: STAGE,
	seatId: NOBODY,
	decisions: new Map([[2, "skip"]]),
	importId: "4a1f7c2e-0b3d-4e5f-8a9b-1c2d3e4f5a6b",
	checking: false,
	problem: null,
};
const fetchers = [
	{ name: "preview", path: "preview", run: () => previewOf(file, null), value: preview },
	{ name: "save", path: "save", run: () => saveImport(review), value: result },
];

for (const { name, path, run, value } of fetchers) {
	test(`pipeline import ${name}: the route's ok body is returned as sent`, async () => {
		const sent = serve(json({ status: "ok", value }));
		assert.deepEqual(await run(), { status: "ok", value });
		assert.deepEqual(sent, [`POST /organization/pipeline/import/${path}`]);
	});
	test(`pipeline import ${name}: a refusal is returned with its code beside the refusal`, async () => {
		for (const refusal of [
			{ code: "invalid_input", field: "columns.10" },
			{ code: "file_refused", problem: "file_too_large" },
			{ code: "unavailable" },
			{ code: "review_stale" },
		]) {
			serve(json({ status: "refused", refusal }));
			assert.deepEqual(await run(), { status: "refused", refusal, code: refusal.code });
		}
	});
	test(`pipeline import ${name}: the route's lost body, a body that is not JSON and a wrong shape are lost`, async () => {
		for (const reply of [
			json({ status: "lost" }, 503),
			notJson,
			json({ status: "ok", value: { ...value, rows: "all" } }),
			json({ status: "refused", refusal: { code: "storage_down" } }),
			json({ status: "refused", code: "unavailable" }),
			json([]),
		]) {
			serve(reply);
			assert.deepEqual(await run(), { status: "lost" }, reply.body);
		}
	});
}
