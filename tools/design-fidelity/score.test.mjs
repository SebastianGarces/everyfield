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

function assertNoiseScore(fixed, noisy, expected, tolerance = 0.5) {
	for (const [app, design] of [
		[fixed, noisy],
		[noisy, fixed],
	]) {
		const images = { app, design, appLayout: app, designLayout: design };
		const { result } = score(100, 100, images, [], false);
		assert.ok(Math.abs(result.structural - expected) <= tolerance, String(result.structural));
		assert.equal(result.raw, result.structural);
	}
}

test("BUG-09b44df89: gradient noise on either side preserves existing mismatches", () => {
	const gradient = Buffer.alloc(100 * 100 * 3);
	const noisy = Buffer.alloc(gradient.length);
	for (let i = 0; i < gradient.length; i++) {
		gradient[i] = 40 + Math.floor(i / 3000);
		noisy[i] = gradient[i] + (i % 7) - 3;
	}
	for (const channels of [1, 3]) {
		const shifted = gradient.map((value, i) => (i < gradient.length / 5 && i % 3 < channels ? value + 1 : value));
		assertNoiseScore(shifted, gradient, 80, 0);
		assertNoiseScore(shifted, noisy, 80);

		// A contrasting divider inside the shifted fifth must not erase its penalty.
		shifted.fill(128, 9 * 300, 10 * 300);
		assertNoiseScore(shifted, gradient, 80, 0);
		assertNoiseScore(shifted, noisy, 80);
	}
	const sparseGreen = Buffer.from(gradient);
	for (let i = 1; i < sparseGreen.length; i += 7 * 3) sparseGreen[i]++;
	gradient.fill(210, 0, 3000);
	assertNoiseScore(gradient, noisy, 90);
	assertNoiseScore(gradient, sparseGreen, 90);
	assertNoiseScore(Buffer.alloc(gradient.length, gray), Buffer.alloc(gradient.length, white), 0, 0);
});

test("INV-fidelity: a consistent one-level color shift across a gradient counts", () => {
	const app = Buffer.from(Array.from({ length: 300 }, (_, i) => Math.floor(i / 3)));
	const design = app.map((value) => value + 1);
	const images = { app, design, appLayout: app, designLayout: design };
	const { result } = score(10, 10, images, [], false);
	assert.equal(result.raw, 0);
	assert.equal(result.structural, 0);
});

for (const step of [4, 8, 16]) {
	test(`BUG-a9a1ecb62: green bands preserve gradient scores at one level per ${step} pixels`, () => {
		const gradient = Buffer.alloc(100 * 100 * 3);
		const banded = Buffer.alloc(gradient.length);
		for (let y = 0; y < 100; y++) {
			for (let x = 0; x < 100; x++) {
				const i = (y * 100 + x) * 3;
				banded[i] = gradient[i] = 180 + Math.floor(x / step);
				banded[i + 1] = gradient[i + 1] = 200 + Math.floor(y / step);
				if (x % 10 >= 2 && x % 10 <= 7) banded[i + 1]++;
			}
		}
		const gap = Buffer.from(gradient).fill(255, 0, 3000);
		assertNoiseScore(gradient, banded, 100);
		assertNoiseScore(gap, banded, 90);
	});
}
