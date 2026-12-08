import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath } from "node:url";
import { mount } from "../evry/fake-dom.mts";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { createElement } = web("react");
const { useEveryMinute } = await import("../../../packages/ui/src/foundations/index.ts");

const MINUTE = 60_000;

type Props = { on: boolean; act: () => void };
const Probe = ({ on, act }: Props) => {
	useEveryMinute(on, act);
	return createElement("output", null, on ? "on" : "off");
};

function counter(name: string, log: string[]) {
	return () => void log.push(name);
}

test("while on, the latest act runs once on each minute tick, and never before a minute passes", async (t) => {
	mock.timers.enable({ apis: ["setInterval"] });
	t.after(() => mock.timers.reset());
	const log: string[] = [];
	const page = await mount(Probe, { on: true, act: counter("a", log) });
	mock.timers.tick(MINUTE - 1);
	assert.deepEqual(log, []);
	mock.timers.tick(1);
	assert.deepEqual(log, ["a"]);
	mock.timers.tick(2 * MINUTE);
	assert.deepEqual(log, ["a", "a", "a"]);
	await page.unmount();
	mock.timers.tick(MINUTE);
});

test("while off it never runs, and turning off stops it", async (t) => {
	mock.timers.enable({ apis: ["setInterval"] });
	t.after(() => mock.timers.reset());
	const log: string[] = [];
	const page = await mount(Probe, { on: false, act: counter("a", log) });
	mock.timers.tick(5 * MINUTE);
	assert.deepEqual(log, []);
	await page.update({ on: true, act: counter("a", log) });
	mock.timers.tick(MINUTE);
	assert.deepEqual(log, ["a"]);
	await page.update({ on: false, act: counter("a", log) });
	mock.timers.tick(5 * MINUTE);
	assert.deepEqual(log, ["a"]);
	await page.unmount();
	mock.timers.tick(MINUTE);
});

test("after unmount nothing runs", async (t) => {
	mock.timers.enable({ apis: ["setInterval"] });
	t.after(() => mock.timers.reset());
	const log: string[] = [];
	const page = await mount(Probe, { on: true, act: counter("a", log) });
	await page.unmount();
	mock.timers.tick(5 * MINUTE);
	assert.deepEqual(log, []);
});

test("a re-render with a new act neither runs it early nor drops the tick, and the tick runs the new act", async (t) => {
	mock.timers.enable({ apis: ["setInterval"] });
	t.after(() => mock.timers.reset());
	const log: string[] = [];
	const page = await mount(Probe, { on: true, act: counter("a", log) });
	mock.timers.tick(MINUTE / 2);
	await page.update({ on: true, act: counter("b", log) });
	assert.deepEqual(log, []);
	mock.timers.tick(MINUTE / 2);
	assert.deepEqual(log, ["b"]);
	await page.update({ on: true, act: counter("c", log) });
	await page.update({ on: true, act: counter("d", log) });
	mock.timers.tick(MINUTE);
	assert.deepEqual(log, ["b", "d"]);
	await page.unmount();
	mock.timers.tick(MINUTE);
});

test("the shared minute interval is cleared on the first tick after the last subscriber leaves, and nothing runs while it idles", async (t) => {
	mock.timers.enable({ apis: ["setInterval"] });
	t.after(() => mock.timers.reset());
	const log: string[] = [];
	const first = await mount(Probe, { on: true, act: counter("first", log) });
	const second = await mount(Probe, { on: true, act: counter("second", log) });
	mock.timers.tick(MINUTE);
	assert.deepEqual(log, ["first", "second"]);
	await first.unmount();
	mock.timers.tick(MINUTE);
	assert.deepEqual(log, ["first", "second", "second"], "the interval keeps running for the one left");
	mock.timers.tick(MINUTE / 2);
	await second.unmount();
	mock.timers.tick(MINUTE / 2);
	assert.deepEqual(log, ["first", "second", "second"], "nothing runs on the idle tick");
	mock.timers.tick(MINUTE / 4);
	const third = await mount(Probe, { on: true, act: counter("third", log) });
	mock.timers.tick(MINUTE * 0.75);
	assert.deepEqual(log, ["first", "second", "second"], "the idle tick cleared the old interval, so it no longer fires");
	mock.timers.tick(MINUTE / 4);
	assert.deepEqual(log, ["first", "second", "second", "third"], "a new subscriber starts a fresh minute");
	await third.unmount();
	mock.timers.tick(MINUTE);
});
