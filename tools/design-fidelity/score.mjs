// All buffers contain packed RGB in viewport order.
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
	const equal = (a, b, i) => a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2];
	for (let p = 0; p < total; p++) {
		const i = p * 3;
		if (ignored[p]) {
			diff.writeUIntBE(0x8650cb, i, 3);
			continue;
		}
		eligible++;
		const exact = equal(app, design, i);
		const layout = equal(appLayout, designLayout, i);
		const text = !equal(app, appLayout, i) || !equal(design, designLayout, i);
		if (exact) raw++;
		if (layout) structural++;
		if (text) masked++;
		const mismatch = comparable ? !exact : !layout;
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
			"100 * equal RGB triples / eligible pixels, tolerance 0. Exclude union of unbuilt rectangles. Structural uses layout PNGs. Mask is union of pixels changed by suppressing glyphs on either side.",
		exclusions,
	};
	return { result, diff };
}
