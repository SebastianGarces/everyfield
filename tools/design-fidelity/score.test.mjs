import "../../tests/support/check-local.mts";
import test from "node:test";
import assert from "node:assert/strict";
import { score } from "./score.mjs";

const white = 255,
	gray = 251,
	ink = 20;
const pixels = (...values) => Buffer.from(values.flatMap((v) => [v, v, v]));
const blank = pixels(white, white, white);
test("INV-fidelity: four levels count, even beneath variable text", () => {
	const images = { app: blank, design: blank, appLayout: blank, designLayout: blank };
	assert.equal(score(3, 1, images, [], true).result.goal, 100);
	images.app = pixels(ink, white, white);
	const { result } = score(3, 1, images, [], false);
	assert.equal(result.raw, 200 / 3);
	assert.equal(result.goal, 100);
	assert.equal(score(3, 1, images, [], true).result.goal, 200 / 3);
	images.appLayout = pixels(gray, white, white);
	assert.equal(score(3, 1, images, [], false).result.goal, 200 / 3);
	images.appLayout = pixels(white, ink, white);
	images.designLayout = pixels(ink, white, white);
	assert.equal(score(3, 1, images, [], false).result.goal, 100 / 3);
});
test("INV-fidelity: remove both agreements and differences inside overlapping unbuilt areas", () => {
	const app = pixels(white, gray, gray);
	const images = { app, design: blank, appLayout: app, designLayout: blank };
	const area = (w) => ({ feature: "example", reason: "unbuilt", rect: [0, 0, w, 1] });
	const { result } = score(3, 1, images, [area(1), area(2)], false);
	assert.equal(result.eligible, 1);
	assert.equal(result.raw, 0);
	assert.equal(result.goal, 0);
	assert.throws(() => score(3, 1, images, [area(3)], false), /No comparable/);
});

test("BUG-09b44df89: repaint noise matches in both modes, four levels in any channel still count", () => {
	const gradient = pixels(40, 41, 42, 43, 44, 45);
	const repaint = Buffer.from([41, 41, 41, 40, 40, 40, 45, 39, 45, 39, 43, 43, 44, 48, 44, 45, 45, 41]);
	for (const [app, design] of [
		[gradient, repaint],
		[repaint, gradient],
	]) {
		const { result, diff } = score(6, 1, { app, design, appLayout: app, designLayout: design }, [], false);
		assert.equal(result.raw, 50);
		assert.equal(result.structural, 50);
		assert.equal(diff.toString("hex"), "f2f2f2".repeat(3) + "e02046".repeat(3));
	}
});

test("BUG-4311709d1: alternating green bands preserve matches and gaps on either side", () => {
	const gradient = Buffer.alloc(40 * 40 * 3).map((_, i) => 40 + Math.floor(i / (3 * 40 * 10)));
	const bands = gradient.map((v, i) => (i % 3 === 1 ? v + (Math.floor(i / 6) % 2 ? 1 : -1) : v));
	for (const gap of [0, 10]) {
		const fixed = Buffer.from(gradient).fill(210, 0, (gradient.length * gap) / 100);
		for (const [appLayout, designLayout] of [
			[fixed, bands],
			[bands, fixed],
		]) {
			const images = { app: gradient, design: gradient, appLayout, designLayout };
			assert.equal(score(40, 40, images, [], false).result.structural, 100 - gap);
		}
	}
});
