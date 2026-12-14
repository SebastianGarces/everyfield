const equal = (a, b, i) => a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2];

const noise = 3;
const rgb = (pixels, i) => (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];

function near(a, i, b, j, limit = noise) {
	return (
		Math.abs(a[i] - b[j]) <= limit && Math.abs(a[i + 1] - b[j + 1]) <= limit && Math.abs(a[i + 2] - b[j + 2]) <= limit
	);
}

function surfaceShift(a, b, width, height, ignored) {
	const radius = Math.min(36, Math.floor(Math.min(width, height) / 6));
	const stride = (width + 1) * 5;
	const summedArea = new Int32Array(stride * (height + 1));
	for (let y = 0; y < height; y++) {
		let red = 0,
			green = 0,
			blue = 0,
			small = 0,
			n = 0;
		for (let x = 0; x < width; x++) {
			const p = y * width + x,
				i = p * 3;
			if (!ignored[p] && near(a, i, b, i, noise + 1)) {
				red += a[i] - b[i];
				green += a[i + 1] - b[i + 1];
				blue += a[i + 2] - b[i + 2];
				n++;
				if (near(a, i, b, i, 1)) small++;
			}
			const j = y * stride + (x + 1) * 5;
			summedArea[j + stride] = summedArea[j] + red;
			summedArea[j + stride + 1] = summedArea[j + 1] + green;
			summedArea[j + stride + 2] = summedArea[j + 2] + blue;
			summedArea[j + stride + 3] = summedArea[j + 3] + n;
			summedArea[j + stride + 4] = summedArea[j + 4] + small;
		}
	}
	return (x, y) => {
		const top = Math.max(0, y - radius) * stride,
			bottom = Math.min(height, y + radius + 1) * stride;
		const left = Math.max(0, x - radius) * 5,
			right = Math.min(width, x + radius + 1) * 5;
		const sum = (c) =>
			Math.abs(
				summedArea[bottom + right + c] -
					summedArea[top + right + c] -
					summedArea[bottom + left + c] +
					summedArea[top + left + c],
			);
		const count = sum(3);
		if (count < (((bottom - top) / stride) * (right - left)) / 5) return false;
		const red = sum(0) / count,
			green = sum(1) / count,
			blue = sum(2) / count;
		const total = red + green + blue,
			peak = Math.max(red, green, blue);
		if (peak === total && sum(4) === count) return peak > 0.75;
		return total / 3 > 0.5 || (peak > 0.5 && Math.min(red, green, blue) < 0.25);
	};
}

function matches(a, b, i, width, height, ignored, shifted) {
	if (!near(a, i, b, i)) return false;
	const x = (i / 3) % width;
	const y = Math.floor(i / 3 / width);
	const exact = equal(a, b, i);
	if (shifted(x, y)) {
		const row = width * 3;
		return (
			exact &&
			x > 0 &&
			x + 1 < width &&
			y > 0 &&
			y + 1 < height &&
			equal(a, b, i - 3) &&
			equal(a, b, i + 3) &&
			equal(a, b, i - row) &&
			equal(a, b, i + row)
		);
	}
	if (exact) return true;
	const delta = rgb(a, i) - rgb(b, i);
	let variedDelta = false;
	const pairs = new Set();
	let left = false,
		right = false,
		above = false,
		below = false;

	for (let row = Math.max(0, y - 6); row <= Math.min(height - 1, y + 6); row++) {
		for (let col = Math.max(0, x - 6); col <= Math.min(width - 1, x + 6); col++) {
			const j = (row * width + col) * 3;
			if (ignored[j / 3] || !near(a, j, b, j) || !near(a, i, a, j, 2 * noise) || !near(b, i, b, j, 2 * noise)) continue;
			const appColor = rgb(a, j),
				designColor = rgb(b, j);
			if (appColor === designColor) {
				left ||= col <= x;
				right ||= col >= x;
				above ||= row <= y;
				below ||= row >= y;
				if (left && right && above && below) return true;
			}
			if (Math.abs(col - x) > 4 || Math.abs(row - y) > 4) continue;
			variedDelta ||= delta !== appColor - designColor;
			pairs.add(appColor * 0x1000000 + designColor);
			if (variedDelta && pairs.size >= 6) return true;
		}
	}
	return false;
}

export function score(width, height, { app, design, appLayout, designLayout }, exclusions, comparable) {
	const total = width * height;
	const ignored = new Uint8Array(total);
	for (const { feature, reason, rect } of exclusions) {
		if (
			!feature?.trim() ||
			!reason?.trim() ||
			!Array.isArray(rect) ||
			rect.length !== 4 ||
			!rect.every(Number.isInteger)
		)
			throw Error("Expected feature, reason and integer rect for each unbuilt area.");
		const [x, y, w, h] = rect;
		if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > width || y + h > height)
			throw Error("Unbuilt area outside viewport.");
		for (let row = y; row < y + h; row++) ignored.fill(1, row * width + x, row * width + x + w);
	}
	const rawShift = surfaceShift(app, design, width, height, ignored),
		layoutShift = surfaceShift(appLayout, designLayout, width, height, ignored);
	const diff = Buffer.alloc(total * 3);
	let eligible = 0,
		raw = 0,
		structural = 0,
		masked = 0;
	for (let p = 0; p < total; p++) {
		const i = p * 3;
		if (ignored[p]) {
			diff.writeUIntBE(0x8650cb, i, 3);
			continue;
		}
		eligible++;
		const original = matches(app, design, i, width, height, ignored, rawShift);
		const layout = matches(appLayout, designLayout, i, width, height, ignored, layoutShift);
		const text = !equal(app, appLayout, i) || !equal(design, designLayout, i);
		if (original) raw++;
		if (layout) structural++;
		if (text) masked++;
		const mismatch = comparable ? !original : !layout;
		diff.writeUIntBE(mismatch ? (text ? 0xff9200 : 0xe02046) : text ? 0x28bddd : 0xf2f2f2, i, 3);
	}
	if (!eligible) throw Error("No comparable pixels.");
	const percent = (n) => (100 * n) / eligible;
	const method = comparable ? "raw" : "structural";
	const result = {
		total,
		eligible,
		excluded: total - eligible,
		masked,
		rawMatches: raw,
		structuralMatches: structural,
		raw: percent(raw),
		structural: percent(structural),
		method,
		goal: percent(comparable ? raw : structural),
		rationale: comparable
			? "Caller confirmed matching content. Include glyphs."
			: "QA records and prototype examples differ. Compare surfaces beneath text.",
		calculation:
			"100 * matching pixels / eligible pixels. Exact RGB or local gradient noise (up to 3 levels per channel, see README). Exclude union of unbuilt rectangles. Structural uses layout PNGs. Mask is union of pixels changed by suppressing glyphs on either side.",
		exclusions,
	};
	return { result, diff };
}
