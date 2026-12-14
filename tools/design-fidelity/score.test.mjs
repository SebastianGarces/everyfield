import test from "node:test";
import assert from "node:assert/strict";
import { score } from "./score.mjs";

const white = 255,
	gray = 254,
	ink = 20;
const pixels = (...values) => Buffer.from(values.flatMap((v) => [v, v, v]));
const blank = pixels(white, white, white);
test("INV-fidelity: one channel step counts, even beneath variable text", () => {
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
