import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { uploadBytes } from "../../../apps/web/src/features/settings/brand/bytes.ts";

const UPLOAD = "6e5d4c3b-2a1f-4e0d-9c8b-7a6f5e4d3c2b";
const ID = "0c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const logo = () => new File([new Uint8Array(400)], "logo.svg", { type: "image/svg+xml" });

function serve(body: string | null, status: number) {
	const sent: string[] = [];
	globalThis.fetch = (async (url: string, init?: RequestInit) => {
		sent.push(`${init?.method} ${url}`);
		return new Response(body, { status, headers: body ? { "content-type": "application/json" } : {} });
	}) as typeof fetch;
	return sent;
}
const refusal = (code: string, correlationId: string) => ({
	status: "refused",
	error: { code, details: {}, correlationId, retry: "never" },
});

test("brand bytes: a stored upload answers ok", async () => {
	const sent = serve(null, 204);
	assert.deepEqual(await uploadBytes(UPLOAD, logo()), { status: "ok", value: null });
	assert.deepEqual(sent, [`PUT /api/brand/assets/${UPLOAD}`]);
});

test("brand bytes: the route's refusal codes pass through with their correlation id", async () => {
	for (const [code, status] of [
		["invalid_file", 413],
		["invalid_file", 422],
		["access_denied", 403],
		["unavailable", 503],
	] as const) {
		serve(JSON.stringify({ code, correlationId: ID }), status);
		assert.deepEqual(await uploadBytes(UPLOAD, logo()), refusal(code, ID));
	}
});

test("brand bytes: any other code becomes unavailable, keeping its correlation id", async () => {
	serve(JSON.stringify({ code: "unsupported_media_type", correlationId: ID }), 422);
	assert.deepEqual(await uploadBytes(UPLOAD, logo()), refusal("unavailable", ID));
});

test("brand bytes: a body that is not JSON, a wrong shape or a missing id is unavailable with a fresh correlation id", async () => {
	for (const [body, status, code] of [
		[null, 404, "unavailable"],
		["<!doctype html><title>502</title>", 502, "unavailable"],
		[JSON.stringify({ code: "invalid_file", correlationId: 7 }), 422, "unavailable"],
		[JSON.stringify(["invalid_file"]), 422, "unavailable"],
		[JSON.stringify({ code: "invalid_file" }), 422, "invalid_file"],
		[JSON.stringify({ code: 5 }), 422, "unavailable"],
	] as const) {
		serve(body, status);
		const got = await uploadBytes(UPLOAD, logo());
		assert.equal(got.status, "refused");
		if (got.status !== "refused") return;
		assert.equal(got.error.code, code, body ?? "no body");
		assert.match(got.error.correlationId, UUID);
		assert.notEqual(got.error.correlationId, ID);
	}
});
