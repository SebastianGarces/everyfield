import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { mount } from "../evry/fake-dom.mts";

const { QaStopWatch } = await import("../../../apps/web/src/components/QaStopWatch.tsx");
const { driveSilentMessage, QA_STOP_MESSAGE } = await import("../../../apps/web/src/components/qa-stop.ts");

const titles = { "STOP-P0": "STOP-P0", "drive-silent": "bin/qa drive is silent" };
const SILENT = driveSilentMessage(new Date("2026-12-05T23:16:05Z"));
const refusal = (kind: string, message: string) => () =>
	new Response(message, { status: 503, headers: { "Content-Type": "text/plain", "X-QA-Stop": kind } });
let answer = () => new Response(null, { status: 204 });
const network: typeof fetch = async () => answer();
globalThis.fetch = network;

test("a write the preview refuses shows its notice at once, a silent drive shows its own text, and a write that goes through takes it away", async () => {
	const page = await mount(QaStopWatch, { refusal: null, titles });
	assert.equal(page.text(), "", "the notice showed with no refusal");

	answer = refusal("STOP-P0", QA_STOP_MESSAGE);
	await page.run(() => window.fetch("/tasks", { method: "POST", body: "[]" }));
	assert.ok(page.text().includes(QA_STOP_MESSAGE), page.text());
	assert.ok(page.text().includes("STOP-P0"), page.text());

	answer = () => new Response("<html></html>", { status: 200 });
	await page.run(() => window.fetch("/tasks"));
	assert.ok(page.text().includes(QA_STOP_MESSAGE), "a page read took the notice away while writes were refused");

	answer = refusal("drive-silent", SILENT);
	await page.run(() => window.fetch("/tasks", { method: "POST", body: "[]" }));
	assert.ok(page.text().includes(SILENT), page.text());
	assert.ok(page.text().includes("bin/qa drive is silent"), page.text());
	assert.ok(!page.text().includes(QA_STOP_MESSAGE), "the STOP-P0 text stayed once drive was silent instead");

	answer = () => new Response(null, { status: 204 });
	await page.run(() => window.fetch(new Request("https://app.example.test/api/invitation", { method: "POST" })));
	assert.equal(page.text(), "", "the notice stayed after a write went through");

	await page.unmount();
	assert.equal(globalThis.fetch, network, "unmounting left fetch wrapped");
});

test("a page served while the preview refuses writes shows that notice before any write: STOP-P0 or a silent drive", async () => {
	for (const shown of [
		{ kind: "STOP-P0" as const, message: QA_STOP_MESSAGE },
		{ kind: "drive-silent" as const, message: SILENT },
	]) {
		const page = await mount(QaStopWatch, { refusal: shown, titles });
		assert.ok(page.text().includes(shown.message), page.text());
		await page.unmount();
	}
});
