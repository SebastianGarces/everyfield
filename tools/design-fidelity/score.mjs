const equal = (a, b, i) => a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2];

const noise = 3;
const rgb = (pixels, i) => (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];

function near(a, i, b, j, limit = noise) {
	return (
		Math.abs(a[i] - b[j]) <= limit && Math.abs(a[i + 1] - b[j + 1]) <= limit && Math.abs(a[i + 2] - b[j + 2]) <= limit
	);
}

function matches(a, b, i, width, height, ignored) {
	if (equal(a, b, i)) return true;
	if (!near(a, i, b, i)) return false;
	const x = (i / 3) % width;
	const y = Math.floor(i / 3 / width);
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
		const original = matches(app, design, i, width, height, ignored);
		const layout = matches(appLayout, designLayout, i, width, height, ignored);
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
