import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const TOKENS = readFileSync(here("../../../design/handoff/tokens.css"), "utf8");
const SCALE = new Set([...TOKENS.matchAll(/--ef-(?:text|title|display)-[a-z]+:\s*(\d+)px;/g)].map((m) => Number(m[1])));
const NAMED = {
	"--text-mk-display-xl": "88px",
	"--text-mk-pic-xs": "11px",
	"--text-mk-pic-2xs": "10px",
	"--text-mk-about-hero": "clamp(46px, 5vw, 72px)",
	"--text-mk-about-lead": "clamp(18px, 1.4vw, 21px)",
	"--text-mk-about-heading": "clamp(30px, 3.4vw, 56px)",
	"--text-mk-about-title": "clamp(22px, 1.8vw, 28px)",
	"--text-mk-about-letter": "clamp(17px, 1.4vw, 20px)",
	"--text-mk-about-closing": "clamp(17px, 1.5vw, 22px)",
	"--text-mk-about-initial": "2.9em",
	"--text-mk-about-number": "20px",
	"--text-mk-about-number-sm": "17px",
};
const PICTURE_DIRS = ["marketing/", "components/kit/"];
const NAMES = new Set([
	...[...TOKENS.matchAll(/^\s*--text-([a-z-]+?):/gm)].map((m) => m[1]).filter((n) => !n.endsWith("-line-height")),
	...[...readFileSync(here("../src/styles/marketing.css"), "utf8").matchAll(/^\s*--text-(mk-[a-z0-9-]+?):/gm)]
		.map((m) => m[1])
		.filter((n) => !n.endsWith("-line-height")),
]);

const SRC = here("../src");
const SKIP = ["app/(product)/", "features/"];
const walk = (dir) =>
	readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
		e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
	);

const found = [];
const report = (where, what) => found.push(`${where}: ${what}`);

const ARBITRARY = /(?<![\w-])text-(?:\[(?!var\(|color-mix\(|#)[^\]\s]*\]|\(length:[^)]*\))/g;
const DEFAULT = /(?<![\w-])text-(?:base|[2-9]?xl)(?![\w-])/g;
const TYPE = /(?<![\w-])type-([a-z0-9-]+)/g;
const PICTURE = /(?<![\w-])(?:type|text)-mk-pic-[a-z0-9]+/g;
const INLINE = /fontSize|font-size|\[font-size:/g;

for (const file of walk(SRC).filter((f) => /\.tsx?$/.test(f))) {
	const rel = file.slice(SRC.length + 1);
	if (SKIP.some((s) => rel.startsWith(s))) continue;
	readFileSync(file, "utf8")
		.split("\n")
		.forEach((line, i) => {
			const where = `src/${rel}:${i + 1}`;
			for (const re of [ARBITRARY, DEFAULT, INLINE]) for (const m of line.matchAll(re)) report(where, m[0]);
			for (const m of line.matchAll(TYPE)) if (!NAMES.has(m[1])) report(where, `${m[0]} is not a type token`);
			if (!PICTURE_DIRS.some((d) => rel.startsWith(d)))
				for (const m of line.matchAll(PICTURE)) report(where, `${m[0]} is for miniature product pictures only`);
		});
}

const PX = {
	...Object.fromEntries(
		[...TOKENS.matchAll(/--ef-((?:text|title|display)-[a-z]+):\s*(\d+)px;/g)].map((m) => [
			m[1].replace(/^text-/, ""),
			Number(m[2]),
		]),
	),
	base: 16,
};
const ROLE = {
	"mk-hero": [40],
	"mk-h1": [40],
	"mk-h2": [28],
	"mk-h3": [22, "mk-xl", 28],
	"mk-lead": [18],
	"mk-lead-sm": [18],
	"mk-display-xl": [88],
};
const STRINGS = /"[^"\n]*\bfont-(?:display|title)\b[^"\n]*"|`[^`\n]*\bfont-(?:display|title)\b[^`\n]*`/g;
const SIZED = /(?<![\w[:-])((?:[\w-]+:)*)(?:text|type)-(\[(\d+)px\]|[a-z0-9-]+)(?![\w-])/g;
const FAMILY = /(?<![\w[-])((?:[\w-]+:)*)font-(display|title)(?![\w-])/g;
const serifProblems = (str) => {
	const sizes = new Map();
	for (const [, pre, tok, n] of str.matchAll(SIZED)) {
		if (n) sizes.set(pre, Number(n));
		else if (tok in PX) sizes.set(pre, PX[tok]);
		else if (tok in ROLE) {
			const [px, variant, stepped] = ROLE[tok];
			if (!sizes.has(pre)) sizes.set(pre, px);
			if (variant && !sizes.has(`${variant}:`)) sizes.set(`${variant}:`, stepped);
		}
	}
	const fam = new Map([...str.matchAll(FAMILY)].map(([, pre, f]) => [pre, f]));
	const out = [];
	for (const [pre, family] of fam) {
		if (!sizes.has(pre)) continue;
		const px = sizes.get(pre);
		const want = px >= 24 ? "display" : "title";
		if (family !== want) out.push(`${pre}font-${family} at ${px}px; use ${pre}font-${want}`);
	}
	return out;
};
const UI_SRC = here("../../../packages/ui/src");
for (const [root, label] of [
	[SRC, "src"],
	[UI_SRC, "packages/ui/src"],
]) {
	for (const file of walk(root).filter((f) => /\.tsx?$/.test(f))) {
		readFileSync(file, "utf8")
			.split("\n")
			.forEach((line, i) => {
				for (const [str] of line.matchAll(STRINGS))
					for (const problem of serifProblems(str)) report(`${label}/${file.slice(root.length + 1)}:${i + 1}`, problem);
			});
	}
}

const DECL = /(?:^|[\s;{])(font-size|font|--text-[a-z0-9-]+)\s*:\s*([^;}]+)/g;
const checkCss = (label, text, extra) =>
	text.split("\n").forEach((line, i) => {
		for (const [, prop, raw] of line.matchAll(DECL)) {
			if (prop.endsWith("--line-height")) continue;
			const value = raw.trim();
			if (/^(?:var\(--(?:ef|text)-[a-z0-9-]+\)|--value\(--text-\*\))$/.test(value)) continue;
			if (prop === "font" && /^(?:inherit|initial|unset|revert|var\([^)]*\))$/.test(value)) continue;
			if (NAMED[prop] === value) continue;
			const px = value.match(/^(\d+)px$/);
			if (prop !== "font" && px) {
				const n = Number(px[1]);
				if (SCALE.has(n) || extra.has(n)) continue;
			}
			report(`${label}:${i + 1}`, `${prop}: ${value}`);
		}
	});
for (const file of walk(SRC).filter((f) => f.endsWith(".css"))) {
	const rel = file.slice(SRC.length + 1);
	if (!SKIP.some((s) => rel.startsWith(s))) checkCss(`src/${rel}`, readFileSync(file, "utf8"), new Set());
}
checkCss("scripts/render-share-images.mjs", readFileSync(here("./render-share-images.mjs"), "utf8"), new Set([88]));

if (found.length) {
	console.error(
		`Font sizes off the type scale (${[...SCALE].join(", ")} px; use a type-* or text-* token, see src/styles/marketing.css), or a serif that does not match its size:\n${found.join("\n")}`,
	);
	process.exit(1);
}
