const equal = (a, b, i) => a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2];

// Build summed areas so every candidate rectangle costs four lookups per field.
// Keep signed offsets, sample count and the number of changes between neighbors.
function offsetTable(a, b, width, height, ignored, matches) {
	const previous = new Uint16Array(width);

	const stride = (width + 1) * 5;
	const sums = new Int32Array(stride * (height + 1));
	for (let y = 0; y < height; y++) {
		let r = 0,
			g = 0,
			blue = 0,
			n = 0,
			transitions = 0;
		for (let x = 0; x < width; x++) {
			const p = y * width + x,
				i = p * 3;
			const dr = a[i] - b[i],
				dg = a[i + 1] - b[i + 1],
				db = a[i + 2] - b[i + 2];
			const above = previous[x];
			previous[x] = 0;
			const peak = Math.max(Math.abs(dr), Math.abs(dg), Math.abs(db));
			// Include one level of surface shift on top of three levels of noise.
			if (!ignored[p] && peak <= 4) {
				r += dr;
				g += dg;
				blue += db;
				n++;
				// Encode three signed digits in [-4,4]. Zero denotes an unavailable neighbor.
				const delta = 1000 + dr * 100 + dg * 10 + db;
				previous[x] = delta;
				if (x && previous[x - 1] && previous[x - 1] !== delta) transitions++;
				if (above && above !== delta) transitions++;
				matches[p] = peak <= 3;
			}
			const j = y * stride + (x + 1) * 5;
			sums[j + stride] = sums[j] + r;
			sums[j + stride + 1] = sums[j + 1] + g;
			sums[j + stride + 2] = sums[j + 2] + blue;
			sums[j + stride + 3] = sums[j + 3] + n;
			sums[j + stride + 4] = sums[j + 4] + transitions;
		}
	}
	return function stats(x, y, w, h) {
		const tl = y * stride + x * 5,
			tr = tl + w * 5,
			bl = tl + h * stride,
			br = bl + w * 5;
		const sum = (c) => sums[br + c] - sums[bl + c] - sums[tr + c] + sums[tl + c];
		const r = sum(0),
			g = sum(1),
			blue = sum(2),
			n = sum(3);
		// Fitting the mean instead of zero reduces squared error by n * |mean|².
		return {
			transitions: sum(4),
			gain: n ? (r * r + g * g + blue * blue) / n : 0,
			offset: n ? Math.max(Math.abs(r), Math.abs(g), Math.abs(blue)) / n : 0,
		};
	};
}

function agreements(a, b, width, height, ignored) {
	const matches = new Uint8Array(width * height);
	const stats = offsetTable(a, b, width, height, ignored, matches);
	// Binary segmentation fits a separate mean on each side of a strong edge.
	// Charge one level squared along a line spanning the equivalent square.
	const splitCost = Math.sqrt(width * height);
	function classify(x, y, w, h) {
		const region = stats(x, y, w, h);
		let best = region.gain + splitCost;
		let children;
		function consider(first, second) {
			const gain = stats(...first).gain + stats(...second).gain;
			if (gain > best) {
				best = gain;
				children = [first, second];
			}
		}
		for (let i = 1; i < w; i++) consider([x, y, i, h], [x + i, y, w - i, h]);
		for (let i = 1; i < h; i++) consider([x, y, w, i], [x, y + i, w, h - i]);
		if (children) {
			for (const child of children) classify(...child);
			return;
		}
		// A rectangle alone has at most two crossings per row and column.
		// Without evidence of repeated variation keep exact pixel comparison.
		const fluctuates = region.transitions > 2 * (w + h);
		for (let j = y; j < y + h; j++)
			for (let i = x; i < x + w; i++) {
				const p = j * width + i;
				matches[p] &&= fluctuates ? region.offset < 0.7 : equal(a, b, p * 3);
			}
	}
	classify(0, 0, width, height);
	return matches;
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
	const rawMatches = agreements(app, design, width, height, ignored),
		layoutMatches = agreements(appLayout, designLayout, width, height, ignored);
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
		const original = rawMatches[p];
		const layout = layoutMatches[p];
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
			"100 * matching pixels / eligible pixels. Exact RGB in quiet regions. In fluctuating regions require a near-zero fitted offset and RGB differences within 3 levels (see README). Exclude union of unbuilt rectangles. Structural uses layout PNGs. Mask is union of pixels changed by suppressing glyphs on either side.",
		exclusions,
	};
	return { result, diff };
}
