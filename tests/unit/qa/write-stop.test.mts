import "../runs-in/domain.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { getPathMatch } = web("next/dist/shared/lib/router/utils/path-match.js");
const { config, sessionPath, SIGNED_OUT_PAGES } = await import("../../../apps/web/src/proxy.ts");
const { writeStopRefusal } = await import("../../../apps/web/src/server/qa-stop.ts");
const { driveSilentMessage, QA_STOP_MESSAGE } = await import("../../../apps/web/src/components/qa-stop.ts");
const STOP = { kind: "STOP-P0" as const, message: QA_STOP_MESSAGE };

const post = (path: string) => new Request(`https://everyfield.test${path}`, { method: "POST", body: "{}" });

test("off a QA preview neither the stop nor the heartbeat is read: production, a non-QA preview and a local app with no preview id", () => {
	let reads = 0;
	const stopped = async () => (++reads, STOP);
	for (const env of [
		{ VERCEL_ENV: "production", QA_PREVIEW_ID: "qa-main-e444" },
		{ VERCEL_ENV: "preview" },
		{ VERCEL_ENV: "preview", QA_PREVIEW_ID: "main" },
		{},
	])
		assert.equal(writeStopRefusal(post("/api/invitation"), env, stopped), null, JSON.stringify(env));
	assert.equal(reads, 0);
});

test("on a QA preview a write reads the stop, and a read, sign-in or Evry question never does", async () => {
	const env = { VERCEL_ENV: "preview", QA_PREVIEW_ID: "qa-main-e444" };
	let reads = 0;
	const stopped = async () => (++reads, STOP);
	for (const request of [
		new Request("https://everyfield.test/people"),
		new Request("https://everyfield.test/api/people/export", { method: "HEAD" }),
		post("/api/auth/sign-in/email"),
		post("/api/auth/sign-out"),
		post("/api/evry/conversations/0b9f/turns"),
		post("/api/qa/stop"),
		post("/api/qa/heartbeat"),
	])
		assert.equal(writeStopRefusal(request, env, stopped), null, `${request.method} ${request.url}`);
	assert.equal(reads, 0);
	for (const path of ["/people", "/api/auth/register", "/api/evry/proposals/0b9f/approve", "/api/evry/photos"]) {
		const refused = await writeStopRefusal(post(path), env, stopped);
		assert.equal(refused?.status, 503, path);
		assert.equal(
			refused?.headers.get("x-qa-stop"),
			"STOP-P0",
			`${path}: the page cannot tell the refusal from an outage`,
		);
	}
	assert.equal(reads, 4);
	assert.equal(await writeStopRefusal(post("/people"), { ...env, VERCEL_ENV: undefined }, async () => null), null);
});

test("on a QA preview whose drive is silent a write gets a 503 with the drive-silent header and the time it was last heard in ET", async () => {
	const env = { VERCEL_ENV: "preview", QA_PREVIEW_ID: "qa-main-e444" };
	const heardAt = new Date("2026-12-05T23:16:05.400Z");
	const refused = await writeStopRefusal(post("/api/invitation"), env, async () => ({
		kind: "drive-silent",
		message: driveSilentMessage(heardAt),
	}));
	assert.equal(refused?.status, 503);
	assert.equal(refused?.headers.get("x-qa-stop"), "drive-silent");
	assert.equal(
		await refused?.text(),
		"Writes are refused on this QA preview: it has not heard from bin/qa drive since Dec 5, 6:16:05 PM ET. Writes resume once drive runs again (for example bin/qa drive --run <run folder>).",
	);
	assert.equal(
		driveSilentMessage(null),
		"Writes are refused on this QA preview: it has never heard from bin/qa drive. Writes resume once drive runs again (for example bin/qa drive --run <run folder>).",
	);
});

test("the proxy applies the session redirect to exactly the paths its session matchers name", () => {
	const sessionMatchers = config.matcher.filter(
		(m): m is string => typeof m === "string" && !m.startsWith("/api") && !SIGNED_OUT_PAGES.includes(m),
	);
	for (const path of [
		"/people",
		"/people/8d0f",
		"/peoplex",
		"/home",
		"/homes",
		"/documents",
		"/documents/written/import",
		"/documents/written/import/preview",
		"/onboarding/church",
		"/confirm-email",
		"/signin",
		"/api/auth/sign-in/email",
		"/wiki/read",
		"/",
		"/register",
	])
		assert.equal(
			sessionPath(path),
			sessionMatchers.some((m) => getPathMatch(m)(path) !== false),
			path,
		);
});

test("the proxy never runs on the routes that take bodies of 10 MB, so Next never cuts those bodies short", () => {
	const matches = (path: string) =>
		config.matcher.some((m) =>
			typeof m === "string" ? getPathMatch(m)(path) !== false : getPathMatch(m.source)(path) !== false,
		);
	for (const path of [
		"/documents/written/import",
		"/api/people/import/upload",
		"/api/evry/conversations/0b9f/attachments",
	])
		assert.equal(matches(path), false, path);
	for (const path of ["/api/people/import", "/api/evry/conversations/0b9f/turns", "/documents/written/new", "/tasks"])
		assert.equal(matches(path), true, path);
});
