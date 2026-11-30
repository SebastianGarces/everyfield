import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, readdir, cp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";

const root = resolve(import.meta.dirname, "../../..");
const seedRoot = resolve(root, "docs/reference/wiki");
type Article = { id: string; slug: string; section_id: string; sort_order: number; [key: string]: unknown };
type Seed = { articles: Article[]; sections: unknown[]; templates: unknown[] };
type Manifest = { articles: { id: string; recordSHA256: string }[]; seedPayloadSHA256: string; [key: string]: unknown };

function wiki(...args: string[]) {
	const result = spawnSync(process.execPath, [resolve(root, "tools/wiki/main.ts"), ...args], { encoding: "utf8" });
	return { status: result.status, output: result.stdout + result.stderr };
}

async function copy() {
	const dir = await mkdtemp(join(tmpdir(), "wiki-sort-order-"));
	const seed = join(dir, "seed");
	await mkdir(seed);
	for (const file of ["seed.json", "manifest.json"]) await cp(join(seedRoot, file), join(seed, file));
	return { dir, seed };
}

const read = async (seed: string) => ({
	payload: await readFile(join(seed, "seed.json")),
	manifest: await readFile(join(seed, "manifest.json")),
});

function plantCollisionWithConsistentHashes(seed: string, slug: string, number: number) {
	const script = [
		"import json, sys",
		"sys.path.insert(0, sys.argv[1])",
		"import seed",
		"from pathlib import Path",
		"pp, mp, payload, manifest = seed.load(Path(sys.argv[2]))",
		"row = next(a for a in payload['articles'] if a['slug'] == sys.argv[3])",
		"row['sort_order'] = int(sys.argv[4])",
		"next(a for a in manifest['articles'] if a['id'] == row['id'])['recordSHA256'] = seed.record(row)",
		"seed.write_pair(pp, mp, payload, manifest)",
	].join("\n");
	execFileSync("python3", ["-I", "-c", script, resolve(root, "tools/wiki"), seed, slug, String(number)]);
}

const legal = "administrative/legal";

test("INV-wiki: check-seed refuses two published articles sharing a sort_order in a section and names them", async () => {
	const { dir, seed } = await copy();
	try {
		const clean = wiki("check-seed", "--seed-dir", seed);
		assert.equal(clean.status, 0, clean.output);
		assert.match(clean.output, /no two published articles in a section share a sort_order/);
		plantCollisionWithConsistentHashes(seed, `${legal}/setting-up-501c3`, 1);
		const bad = wiki("check-seed", "--seed-dir", seed);
		assert.equal(bad.status, 1, bad.output);
		assert.match(
			bad.output,
			new RegExp(
				`sort_order collision in ${legal} at 1: ${legal}/setting-up-501c3, ${legal}/setting-up-nonprofit-corporation`,
			),
		);
		assert.doesNotMatch(bad.output, /mismatch/);
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
});

test("INV-wiki: sort-order rewrites one row's sort_order and its hashes, nothing else, then checks the seed", async () => {
	const { dir, seed } = await copy();
	try {
		const realBefore = await read(seedRoot);
		const before = await read(seed);
		const slug = `${legal}/getting-your-churchs-ein`;
		const result = wiki("sort-order", slug, "40", "--seed-dir", seed);
		assert.equal(result.status, 0, result.output);
		assert.match(result.output, new RegExp(`Moved ${slug} from sort_order 4 to 40`));
		const after = await read(seed);
		const oldSeed = JSON.parse(before.payload.toString()) as Seed;
		const newSeed = JSON.parse(after.payload.toString()) as Seed;
		const index = oldSeed.articles.findIndex((a) => a.slug === slug);
		assert.deepEqual(newSeed.articles[index], { ...oldSeed.articles[index]!, sort_order: 40 });
		newSeed.articles[index]!.sort_order = oldSeed.articles[index]!.sort_order;
		assert.deepEqual(newSeed, oldSeed);
		const textDiff = after.payload
			.toString()
			.split("\n")
			.filter((line, i) => line !== before.payload.toString().split("\n")[i]);
		assert.deepEqual(textDiff, ['      "sort_order": 40,']);
		const oldManifest = JSON.parse(before.manifest.toString()) as Manifest;
		const newManifest = JSON.parse(after.manifest.toString()) as Manifest;
		const id = oldSeed.articles[index]!.id;
		const entry = oldManifest.articles.findIndex((a) => a.id === id);
		assert.notEqual(newManifest.articles[entry]!.recordSHA256, oldManifest.articles[entry]!.recordSHA256);
		assert.notEqual(newManifest.seedPayloadSHA256, oldManifest.seedPayloadSHA256);
		newManifest.articles[entry]!.recordSHA256 = oldManifest.articles[entry]!.recordSHA256;
		newManifest.seedPayloadSHA256 = oldManifest.seedPayloadSHA256;
		assert.deepEqual(newManifest, oldManifest, "no releases entry or other manifest change");
		assert.equal(wiki("check-seed", "--seed-dir", seed).status, 0);
		assert.deepEqual((await readdir(seed)).sort(), ["manifest.json", "seed.json"], "no lock or staging file left");
		assert.deepEqual(await read(seedRoot), realBefore);
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
});

test("INV-wiki: sort-order reports collisions that remain after its write", async () => {
	const { dir, seed } = await copy();
	try {
		plantCollisionWithConsistentHashes(seed, `${legal}/setting-up-501c3`, 1);
		const result = wiki("sort-order", `${legal}/getting-your-churchs-ein`, "40", "--seed-dir", seed);
		assert.equal(result.status, 0, result.output);
		assert.match(result.output, new RegExp(`Still to fix: sort_order collision in ${legal} at 1:`));
		const moved = wiki("sort-order", `${legal}/setting-up-501c3`, "2", "--seed-dir", seed);
		assert.equal(moved.status, 0, moved.output);
		assert.doesNotMatch(moved.output, /Still to fix/);
		assert.equal(wiki("check-seed", "--seed-dir", seed).status, 0);
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
});

test("INV-wiki: sort-order refuses an unknown slug, a bad number, a used number and a held lock without writing", async () => {
	const { dir, seed } = await copy();
	try {
		const before = await read(seed);
		const slug = `${legal}/getting-your-churchs-ein`;
		const cases: [string, string[], RegExp][] = [
			["unknown slug", [`${legal}/no-such-article`, "40"], /Unknown published article/],
			["negative number", [slug, "-1"], /must be a nonnegative integer/],
			["fraction", [slug, "1.5"], /must be a nonnegative integer/],
			["not a number", [slug, "five"], /must be a nonnegative integer/],
			[
				"used number",
				[slug, "1"],
				new RegExp(`already used in this section by ${legal}/setting-up-nonprofit-corporation`),
			],
			["own number", [slug, "4"], new RegExp(`already used in this section by ${slug}`)],
			["missing number", [slug], /Use wiki sort-order <seed-slug> <n>/],
		];
		for (const [name, args, message] of cases) {
			const result = wiki("sort-order", ...args, "--seed-dir", seed);
			assert.equal(result.status, 1, `${name}: ${result.output}`);
			assert.match(result.output, message, name);
			assert.deepEqual(await read(seed), before, name);
		}
		await mkdir(join(seed, ".wiki-promote.lock"));
		const locked = wiki("sort-order", slug, "40", "--seed-dir", seed);
		assert.equal(locked.status, 1, locked.output);
		assert.match(locked.output, /EEXIST/);
		assert.deepEqual(await read(seed), before);
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
});
