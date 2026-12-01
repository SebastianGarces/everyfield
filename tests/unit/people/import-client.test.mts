import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	previewUpload,
	readReceipt,
	retryImport,
	stage,
	startImport,
} from "../../../apps/web/src/features/people/import-export/import-client.ts";

const UPLOAD = "2b7e1f4c-6a3d-4e8b-9c1f-0d2e3f4a5b6c";
const KEY = "5d1a2b3c-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const PERSON = "7c3e9a1b-2d4f-4e6a-8b0c-1d2e3f4a5b6c";
const DIGEST = "a".repeat(64);

const signed = {
	uploadId: UPLOAD,
	url: `https://storage.example.test/imports/${UPLOAD}?X-Amz-SignedHeaders=content-length`,
	headers: { "content-type": "text/csv", "if-none-match": "*", "cache-control": "private, no-store" },
	expiresAt: "2026-11-30T13:00:00.000Z",
};
const preview = {
	fileDigest: DIGEST,
	reviewDigest: "b".repeat(64),
	columns: { used: ["first_name", "last_name", "email"], ignored: ["Favorite color"] },
	rows: [
		{
			row: 1,
			status: "valid",
			values: {
				displayName: "Ana1 Stored",
				firstName: "Ana1",
				lastName: "Stored",
				email: "ana1@example.test",
				phone: null,
				street: null,
				city: null,
				stateProvince: null,
				postalCode: null,
				country: null,
				source: "other",
				sourceDetails: null,
				summaryNotes: null,
			},
			existingDuplicates: [{ personId: PERSON, displayName: "Ana Stored" }],
			withinFileDuplicateOf: null,
			suggested: "create_and_review",
		},
		{ row: 2, status: "invalid", problems: [{ column: "email", code: "invalid_email" }] },
	],
	counts: { rows: 2, valid: 1, invalid: 1, existingDuplicates: 1, withinFileDuplicates: 0 },
};
const receipt = {
	importId: "9f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a",
	status: "complete",
	fileKept: true,
	rows: [
		{ row: 1, status: "created", personId: PERSON, reviewWith: null },
		{ row: 2, status: "failed", reason: "invalid", problems: [{ column: "email", code: "invalid_email" }] },
	],
	remaining: [],
	counts: { created: 1, skipped: 0, failed: 1, remaining: 0 },
};

type Reply = { body: string; status: number };
const json = (body: unknown, status = 200): Reply => ({ body: JSON.stringify(body), status });
const notJson: Reply = { body: "<!doctype html><title>502</title>", status: 502 };

function serve(...replies: Reply[]) {
	const sent: string[] = [];
	globalThis.fetch = (async (url: string, init?: RequestInit) => {
		sent.push(`${init?.method ?? "GET"} ${url}`);
		const next = replies.shift() ?? { body: "", status: 200 };
		return new Response(next.body, { status: next.status, headers: { "content-type": "application/json" } });
	}) as typeof fetch;
	return sent;
}

const fetchers = [
	{ name: "preview", run: () => previewUpload(UPLOAD), value: preview },
	{
		name: "import",
		run: () =>
			startImport({ requestKey: KEY, uploadId: UPLOAD, fileDigest: DIGEST, reviewDigest: DIGEST, choices: [] }),
		value: {
			...receipt,
			status: "in_progress",
			rows: [],
			remaining: [1, 2],
			counts: { created: 0, skipped: 0, failed: 0, remaining: 2 },
		},
	},
	{ name: "retry", run: () => retryImport(KEY, undefined), value: receipt },
	{ name: "receipt", run: () => readReceipt(KEY), value: receipt },
];

for (const { name, run, value } of fetchers) {
	test(`people import ${name}: the route's ok body is returned as sent`, async () => {
		serve(json({ status: "ok", value }));
		assert.deepEqual(await run(), { status: "ok", value });
	});
	test(`people import ${name}: a refusal keeps its code and line`, async () => {
		serve(json({ status: "refused", code: "invalid_input", line: 4 }));
		assert.deepEqual(await run(), { status: "refused", code: "invalid_input", line: 4 });
		serve(json({ status: "refused", code: "access_denied" }));
		assert.deepEqual(await run(), { status: "refused", code: "access_denied" });
	});
	test(`people import ${name}: the route's 503 lost body, a body that is not JSON and a wrong shape are lost`, async () => {
		for (const reply of [
			json({ status: "lost" }, 503),
			notJson,
			json({ status: "ok", value: { ...value, counts: "many" } }),
			json({ status: "ok" }),
			json({ status: "refused" }),
			json(null),
		]) {
			serve(reply);
			assert.deepEqual(await run(), { status: "lost" }, reply.body);
		}
	});
}

test("people import stage: a signed upload is put to its url and answers the upload id", async () => {
	const sent = serve(json({ status: "ok", value: signed }), { body: "", status: 200 });
	assert.deepEqual(await stage(new File(["Name\n"], "people.csv", { type: "text/csv" })), {
		status: "ok",
		value: UPLOAD,
	});
	assert.deepEqual(sent, ["POST /api/people/import/upload", `PUT ${signed.url}`]);
});

test("people import stage: a refused signature is returned, and a malformed one is lost with no upload", async () => {
	serve(json({ status: "refused", code: "storage_unavailable" }));
	assert.deepEqual(await stage(new File(["Name\n"], "people.csv")), { status: "refused", code: "storage_unavailable" });
	for (const reply of [notJson, json({ status: "ok", value: { ...signed, url: "not a url" } })]) {
		const sent = serve(reply);
		assert.deepEqual(await stage(new File(["Name\n"], "people.csv")), { status: "lost" });
		assert.deepEqual(sent, ["POST /api/people/import/upload"]);
	}
});
