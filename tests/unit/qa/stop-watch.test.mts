import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { mount } from "../evry/fake-dom.mts";

const { QaStopWatch } = await import("../../../apps/web/src/components/QaStopWatch.tsx");
const { QA_STOP_MESSAGE } = await import("../../../apps/web/src/components/qa-stop.ts");
const { createElement } = createRequire(new URL("../../../apps/web/package.json", import.meta.url))("react");
const notice = createElement("p", null, QA_STOP_MESSAGE);

const refusal = () =>
	new Response(QA_STOP_MESSAGE, { status: 503, headers: { "Content-Type": "text/plain", "X-QA-Stop": "STOP-P0" } });
let answer = () => new Response(null, { status: 204 });
const network: typeof fetch = async () => answer();
globalThis.fetch = network;

test("a write the preview refuses shows the STOP notice at once, and a write that goes through takes it away", async () => {
	const page = await mount(QaStopWatch, { stopped: false, children: notice });
	assert.equal(page.text(), "", "the notice showed with no stop");

	answer = refusal;
	await page.run(() => window.fetch("/tasks", { method: "POST", body: "[]" }));
	assert.ok(page.text().includes(QA_STOP_MESSAGE), page.text());

	answer = () => new Response("<html></html>", { status: 200 });
	await page.run(() => window.fetch("/tasks"));
	assert.ok(page.text().includes(QA_STOP_MESSAGE), "a page read took the notice away while writes were refused");

	answer = () => new Response(null, { status: 204 });
	await page.run(() => window.fetch(new Request("https://app.example.test/api/invitation", { method: "POST" })));
	assert.equal(page.text(), "", "the notice stayed after a write went through");

	await page.unmount();
	assert.equal(globalThis.fetch, network, "unmounting left fetch wrapped");
});

test("a page served while the preview is stopped shows the notice before any write", async () => {
	const page = await mount(QaStopWatch, { stopped: true, children: notice });
	assert.ok(page.text().includes(QA_STOP_MESSAGE), page.text());
	await page.unmount();
});
