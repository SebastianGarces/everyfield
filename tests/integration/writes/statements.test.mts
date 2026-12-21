import { prepareDatabase } from "../../../scripts/test-postgres.ts";
import { assertLocalSettings } from "../../support/test-settings.mts";
import { appendFileSync, globSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { behaviorFailure } from "./failures.mjs";
import { censusPhases, checkElapsed, evfCheckDeadline, withinLimit } from "./limit.mjs";
import { takeTurn } from "./turn.mjs";
import { checkBudgets, checkSamples, readRuns, tighten } from "./budgets.mjs";
import { repeatedShapes, statementShape, statementStep } from "./kinds.cjs";
import { newestAttempts, partSuites, readRun, weigh, weighPart } from "./weights.mjs";

const root = fileURLToPath(new URL("../../../", import.meta.url));

type Census =
	| { kind: "whole" }
	| { kind: "part"; index: number; total: number }
	| { kind: "union"; folder: string; attempt: number };
type Sample = { kind: "sample"; name: string; status: string; count: number; writes: number; [key: string]: unknown };
type Declaration = { kind: "declaration"; name: string; write: boolean };
type Part = { kind: "part"; index: number; total: number; concurrency?: number; ran: string[] };
type Row = Sample | Declaration | Part;

function censusMode(
	part = process.env.EVF_CENSUS_PART,
	union = process.env.EVF_CENSUS_UNION,
	attempt = process.env.EVF_CENSUS_ATTEMPT,
): Census {
	if (part && union) throw Error("Set EVF_CENSUS_PART or EVF_CENSUS_UNION, not both");
	if (union) {
		if (!/^[1-9]\d*$/.test(attempt ?? ""))
			throw Error(`EVF_CENSUS_UNION needs EVF_CENSUS_ATTEMPT, the run attempt, not "${attempt}"`);
		return { kind: "union", folder: union, attempt: Number(attempt) };
	}
	if (!part) return { kind: "whole" };
	const match = /^(\d+)\/(\d+)$/.exec(part);
	const index = Number(match?.[1]),
		total = Number(match?.[2]);
	if (!(index >= 1 && index <= total)) throw Error(`EVF_CENSUS_PART must be i/N with 1 <= i <= N, not "${part}"`);
	return { kind: "part", index, total };
}
assertLocalSettings();
const census = censusMode();
if (census.kind !== "union") {
	const stop = prepareDatabase();
	if (stop) test.after(stop);
}
const CONCURRENCY = 3;
const LIMIT = 30 * 60 * 1000;

const parseRows = (text: string): Row[] =>
	text
		.trim()
		.split("\n")
		.filter(Boolean)
		.map((line) => JSON.parse(line));

const REQUESTS = "tests/integration/writes/requests.mjs";
const NATIVE = "tests/integration/writes/native.mjs";

async function censusSuites(): Promise<string[]> {
	const patterns = JSON.parse(await readFile(new URL("./suites.json", import.meta.url), "utf8"));
	return globSync(patterns, { cwd: root });
}

async function censusUnits(): Promise<string[]> {
	return [REQUESTS, NATIVE, ...(await censusSuites())];
}

async function unionRows(folder: string, units: string[], attempt = Infinity): Promise<Row[]> {
	const files = newestAttempts(folder, attempt).flatMap((artifact) =>
		globSync(`${artifact}/**/counts.jsonl`, { cwd: folder }),
	);
	const rows = (await Promise.all(files.map((file) => readFile(join(folder, file), "utf8")))).flatMap(parseRows);
	const parts = rows.filter((row) => row.kind === "part").map((row) => `${row.index}/${row.total}`);
	const total = Number(parts[0]?.split("/")[1]);
	assert.ok(total > 0, "No passing census part in " + folder);
	assert.deepEqual(
		parts.sort(),
		Array.from({ length: total }, (_, i) => `${i + 1}/${total}`).sort(),
		"The census union needs every part exactly once",
	);
	assert.deepEqual(
		rows
			.filter((row) => row.kind === "part")
			.flatMap((row) => row.ran)
			.sort(),
		[...units].sort(),
		"The census parts must run every suite exactly once",
	);
	return rows;
}

function checkPart(rows: Row[], limits: object) {
	const reserves = rows
		.filter((row) => row.kind === "sample")
		.filter((row) => row.status !== "threw" && row.name === "identity.budget.reserve");
	for (const sample of reserves) assert.ok(sample.count > 0, "identity.budget.reserve counted 0 statements");
	assert.deepEqual(checkSamples(rows, limits), []);
}

function checkWhole(rows: Row[], limits: object) {
	checkPart(rows, limits);
	assert.ok(
		rows.some((row) => row.kind === "sample" && row.name.startsWith("GET ")),
		"No HTTP request was measured",
	);
	assert.deepEqual(checkBudgets(rows, limits), []);
	const covered = new Set(
		rows
			.filter((row) => row.kind === "sample")
			.filter((row) => row.status !== "threw" && (row.writes > 0 || Object.hasOwn(limits, row.name)))
			.map((row) => row.name.split(":")[0]),
	);
	for (const row of rows.filter((row) => row.kind === "declaration").filter((row) => row.write))
		assert.ok(covered.has(row.name), "A declared write has no successful real-database exercise: " + row.name);
}

async function finishWhole(rows: Row[], limits: object, units: string[]) {
	const tightened = tighten(rows, limits, units);
	for (const change of tightened?.changes ?? []) console.log("Census notice: " + change);
	const folder = process.env.EVF_CENSUS_TIGHTENED;
	if (folder && tightened?.changes.length) {
		await mkdir(folder, { recursive: true });
		await writeFile(join(folder, "limits.json"), JSON.stringify(tightened.limits, null, "\t") + "\n");
		await writeFile(
			join(folder, "changes.md"),
			"### Statement budgets tightened\n\nCommit this `tests/integration/writes/limits.json` in the same PR:\n\n" +
				tightened.changes.map((change) => "- " + change + "\n").join(""),
		);
	}
	checkWhole(rows, limits);
}

let counter: Promise<{ output: string; module: typeof import("./counter.mjs") }> | undefined;
function countedDatabase() {
	counter ??= (async () => {
		const output = join(await mkdtemp(join(tmpdir(), "evf-write-pool-")), "counts.jsonl");
		process.env.EVF_WRITE_COUNTS = output;
		const module = await import("./counter.mjs").finally(() => delete process.env.EVF_WRITE_COUNTS);
		return { output, module };
	})();
	return counter;
}
const countedRows = async (output: string) => parseRows(await readFile(output, "utf8"));

test("BUG-PR193: a pooled query counts in the request that issued it", { skip: census.kind === "union" }, async () => {
	const {
		output,
		module: { measure, observeDatabase },
	} = await countedDatabase();
	const pg = createRequire(join(root, "packages/db/package.json"))("pg");
	const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
	observeDatabase({ $client: pool });
	try {
		await Promise.all(["a", "b", "c"].map((name) => measure(name, () => pool.query("SELECT 1"))));
	} finally {
		await pool.end();
	}
	const counts = (await countedRows(output))
		.filter((row): row is Sample => row.kind === "sample" && ["a", "b", "c"].includes(row.name))
		.map((row) => [row.name, row.count]);
	assert.deepEqual(Object.fromEntries(counts), { a: 1, b: 1, c: 1 });
});

test(
	"INV-census: a real write over its budget fails, a per-row loop fails as N+1 where its batched twin passes, and QA outbox statements are not counted",
	{ skip: census.kind === "union" },
	async () => {
		const {
			output,
			module: { measure, observeDatabase },
		} = await countedDatabase();
		const pg = createRequire(join(root, "packages/db/package.json"))("pg");
		const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
		observeDatabase({ $client: pool });
		const ids = [1, 2, 3];
		try {
			await pool.query("CREATE TEMP TABLE census_note (id int PRIMARY KEY, body text NOT NULL)");
			await measure("census.overBudget", async () => {
				await pool.query("SELECT 1");
				await pool.query("INSERT INTO census_note (id, body) VALUES ($1, $2)", [0, "first"]);
				await pool.query("SELECT 2");
			});
			await measure("census.perRow", async () => {
				for (const id of ids) await pool.query("INSERT INTO census_note (id, body) VALUES ($1, $2)", [id, "row"]);
			});
			await pool.query("CREATE TEMP TABLE dev_outbox (id int PRIMARY KEY)");
			await measure("census.devOutbox", async () => {
				await pool.query("SELECT 1");
				for (const id of ids) await pool.query("INSERT INTO dev_outbox (id) VALUES ($1)", [id]);
			});
			await measure("census.batched", () =>
				pool.query("INSERT INTO census_note (id, body) SELECT id, 'set' FROM unnest($1::int[]) AS id", [
					ids.map((id) => id + 10),
				]),
			);
		} finally {
			await pool.end();
		}
		const rows = (await countedRows(output)).filter(
			(row): row is Sample => row.kind === "sample" && row.name.startsWith("census."),
		);
		const limits = {
			"census.overBudget": { limit: 2 },
			"census.perRow": { limit: 6 },
			"census.devOutbox": { limit: 1 },
			"census.batched": { limit: 1 },
		};
		const perRow =
			"census.perRow: N+1, sends the same statement 3 times in one run: INSERT INTO census_note (id, body) VALUES (?); batch it into one set-based statement, or give limits.json a repeats reason";
		assert.deepEqual(checkSamples(rows, limits), [
			"census.overBudget: 3 statements, limit 2 (2 read, 1 write)",
			perRow,
		]);
		assert.deepEqual(
			rows.map((row) => [row.name, row.count]),
			[
				["census.overBudget", 3],
				["census.perRow", 3],
				["census.devOutbox", 1],
				["census.batched", 1],
			],
		);
		assert.deepEqual(checkSamples(rows, { ...limits, "census.overBudget": { limit: 3 } }), [perRow]);
	},
);

test(
	"INV-census: the load hook refuses a listed standalone name its file does not declare",
	{ skip: census.kind === "union" },
	async () => {
		const { instrument } = await import("./counter.mjs");
		const path = join(root, "packages/domain/src/jobs/mail.ts");
		const source = await readFile(path, "utf8");
		const listed = (names: string[]) => ({ "/packages/domain/src/jobs/mail.ts": names });
		assert.match(
			instrument(path, source, listed(["claimUnknownMail"])),
			/measureWrapper\("jobs\/mail\.claimUnknownMail"/,
		);
		assert.throws(() => instrument(path, source, listed(["claimUnknownMail", "claimUnknownMailX"])), {
			message:
				"Statement counter lists claimUnknownMailX for packages/domain/src/jobs/mail.ts, which declares no such function",
		});
	},
);

const sample = (name: string, count: number, writes = 1, rollbacks = 0, repeats?: Record<string, number>) => ({
	kind: "sample",
	name,
	count,
	writes,
	rollbacks,
	status: "ok",
	kinds: { write: writes, read: count - writes },
	...(repeats ? { repeats } : {}),
});

test("INV-census: a budget fails on growth, a write above six without its measured statement mix, a promised review and a growing page", () => {
	const rows = [
		sample("POST people.createPerson", 3),
		sample("people.addNote", 5),
		sample("people.addNote", 7, 1, 1),
		sample("tasks.edit", 9),
		...["tasks.move", "tasks.pause", "tasks.later", "tasks.copy", "tasks.split", "tasks.merge"].map((name) =>
			sample(name, 8),
		),
		sample("GET /people", 4, 0),
		sample("GET /people", 5, 0),
	];
	const limits = {
		"POST people.createPerson": { limit: 2 },
		"people.addNote": { limit: 6, retry: 7 },
		"tasks.edit": { limit: 9 },
		"tasks.move": { limit: 8, reason: "Above the pattern; RT-6 will look at it." },
		"tasks.pause": { limit: 8, reason: "Pending a follow-up review (RT-6)." },
		"tasks.later": { limit: 8, reason: "TODO: RT-6" },
		"tasks.copy": {
			limit: 8,
			reason: "Above the pattern today; RT-6 reviews it. Its largest first run: 7 read, 1 write.",
		},
		"tasks.split": { limit: 8, reason: "One read per field. Its largest first run: 6 read, 2 write." },
		"tasks.merge": { limit: 8, reason: "One read per copied field. Its largest first run: 7 read, 1 write." },
		"GET /people": { limit: 5 },
		"retired.write": { limit: 3 },
	};
	assert.deepEqual(checkBudgets(rows, limits), [
		"POST people.createPerson: 3 statements, limit 2 (1 write, 2 read)",
		"tasks.edit: 9 statements is above the 6-statement write pattern; add a reason",
		...["tasks.move", "tasks.pause", "tasks.later"].map(
			(name) => `${name}: its reason must state the measured statement mix: "Its largest first run: 7 read, 1 write."`,
		),
		'tasks.copy: its reason promises ("today") instead of naming the structural cause of each statement',
		"tasks.split: its reason states a largest first run of 6 read, 2 write, but it sent 7 read, 1 write",
		"GET /people: 4 and 5 statements as its data grows; a page read must be fixed",
		"retired.write: budgeted but never measured; remove it or exercise it",
	]);
});

test("INV-census: a name held to zero writes fails on any run that writes more, and the tightener keeps the field", () => {
	const part = { kind: "part", index: 1, total: 1, ran: ["a.test.mts"] };
	const limits = {
		"GET /overview": { limit: 5, writes: 0 },
		"wiki.search": { limit: 4, retry: 4, writes: 0 },
		"people.addNote": { limit: 5, writes: 1 },
	};
	const within = [sample("GET /overview", 5, 0), sample("wiki.search", 3, 0), sample("people.addNote", 5, 1), part];
	assert.deepEqual(checkSamples(within, limits), []);
	assert.deepEqual(checkBudgets(within, limits), []);
	assert.deepEqual(tighten(within, limits, ["a.test.mts"]), {
		limits: { ...limits, "wiki.search": { limit: 3, retry: 4, writes: 0 } },
		changes: ['wiki.search: 3 statements at most, limit 4; tightened to {"limit":3,"retry":4,"writes":0}'],
	});

	const over = [
		...within,
		sample("GET /overview", 5, 1),
		sample("wiki.search", 4, 2, 1),
		{ ...sample("wiki.search", 2, 1), status: "threw" },
		sample("people.addNote", 5, 2),
	];
	const problems = [
		"GET /overview: 1 writes, budget 0 (1 write, 4 read)",
		"wiki.search: 2 writes, budget 0 (2 write, 2 read)",
		"wiki.search: 1 writes, budget 0 (threw) (1 write, 1 read)",
		"people.addNote: 2 writes, budget 1 (2 write, 3 read)",
	];
	assert.deepEqual(checkSamples(over, limits), problems);
	assert.deepEqual(checkBudgets(over, limits), problems);
});

test("INV-census: slack, a stale reason and an unbudgeted retry pass and print the tightened entry", () => {
	const rows = [
		sample("people.addNote", 5),
		sample("tasks.edit", 4),
		sample("meetings.save", 3),
		sample("meetings.save", 7, 1, 1),
		{ kind: "part", index: 1, total: 1, ran: ["a.test.mts"] },
	];
	const limits = {
		"people.addNote": { limit: 6 },
		"tasks.edit": { limit: 4, reason: "Used to send nine statements." },
		"meetings.save": { limit: 3 },
	};
	assert.deepEqual(checkSamples(rows, limits), []);
	assert.deepEqual(checkBudgets(rows, limits), []);
	assert.deepEqual(tighten(rows, limits, ["a.test.mts"])?.changes, [
		'people.addNote: 5 statements at most, limit 6; tightened to {"limit":5}',
		'tasks.edit: within the 6-statement write pattern, so its reason is stale; tightened to {"limit":4}',
		'meetings.save: a retry run sent 7 statements and had no retry budget; tightened to {"limit":3,"retry":7}',
	]);
});

test("INV-census: a statement sent once per row fails as N+1 inside its budget unless limits.json says why", () => {
	const shape = "insert into note (id, body) values (?)";
	const rows = [
		sample("people.addNotes", 4, 3, 0, { [shape]: 3 }),
		sample("people.addNotes", 6, 5, 0, { [shape]: 5 }),
		sample("people.addNote", 4, 2, 0, { [shape]: 2 }),
		sample("people.addNote", 9, 3, 1, { [shape]: 6 }),
		sample("GET /people", 5, 0, 0, { "select * from person where id = ?": 4 }),
	];
	const limits = {
		"people.addNotes": { limit: 6 },
		"people.addNote": { limit: 4, retry: 9 },
		"GET /people": { limit: 5 },
	};
	assert.deepEqual(checkSamples(rows, limits), [
		`people.addNotes: N+1, sends the same statement 5 times in one run: ${shape}; batch it into one set-based statement, or give limits.json a repeats reason`,
		"GET /people: N+1, sends the same statement 4 times in one run: select * from person where id = ?; batch it into one set-based statement, or give limits.json a repeats reason",
	]);
	const explained = {
		...limits,
		"people.addNotes": { limit: 6, repeats: "One insert per imported file, at most three." },
		"GET /people": { limit: 5, repeats: "One read per fixed section." },
	};
	assert.deepEqual(checkBudgets(rows, explained), []);
});

test("INV-census: a shape strips values but keeps the whole text, so reads behind one long access wrapper differ", () => {
	const wrapper =
		"SELECT g.live, q.* FROM (SELECT EXISTS(SELECT FROM live_session($1::uuid) i WHERE " + "x=1 AND ".repeat(60);
	assert.equal(
		statementShape("SELECT * FROM t WHERE id IN ($1, $2, $3) AND n = 'a''b' AND k > 10"),
		"SELECT * FROM t WHERE id IN (?) AND n = ? AND k > ?",
	);
	const repeats = repeatedShapes(
		new Map([
			[statementShape(wrapper + "true) q FROM person"), 2],
			[statementShape(wrapper + "true) q FROM task"), 2],
		]),
	);
	assert.equal(Object.keys(repeats).length, 2);
	assert.ok(Object.keys(repeats).every((key) => key.length < 320 && /… #[0-9a-f]{10}$/.test(key)));
});

test("INV-census: the tightener rewrites limits.json after every suite ran and leaves a subset alone", async () => {
	const folder = await mkdtemp(join(tmpdir(), "evf-census-tighten-"));
	const units = ["requests.mjs", "people.test.mts"];
	const write = async (part: string, rows: object[]) => {
		await mkdir(join(folder, part), { recursive: true });
		await writeFile(join(folder, part, "counts.jsonl"), rows.map((row) => JSON.stringify(row) + "\n").join(""));
	};
	await write("statement-census-part-1-attempt-1", [
		sample("GET /people", 2, 0),
		{ kind: "part", index: 1, total: 2, ran: ["requests.mjs"] },
	]);
	await write("statement-census-part-2-attempt-1", [
		sample("people.addNote", 4),
		sample("people.addNote", 6, 1, 1),
		sample("people.merge", 3),
		{ kind: "part", index: 2, total: 2, ran: ["people.test.mts"] },
	]);
	const limits = {
		"GET /people": { limit: 3 },
		"people.addNote": { limit: 8, reason: "Reads both people." },
		"people.merge": { limit: 3, repeats: "One update per merged field." },
	};
	const rows = await unionRows(folder, units);
	assert.deepEqual(checkBudgets(rows, limits), []);
	assert.deepEqual(tighten(rows, limits, units)?.limits, {
		"GET /people": { limit: 2 },
		"people.addNote": { limit: 4, retry: 6 },
		"people.merge": { limit: 3 },
	});
	const part2 = rows.filter((row) => !(row.kind === "part" && row.index === 1));
	assert.equal(tighten(part2, limits, units), null);
});

test("INV-census: a missing budget fails the same way with the read rule on", () => {
	const rows = [
		{ kind: "sample", name: "people.unbudgeted", count: 2, writes: 1, rollbacks: 0, status: "ok", kinds: {} },
		{ kind: "sample", name: "people.read", count: 1, writes: 0, rollbacks: 0, status: "ok", kinds: {} },
	];
	assert.deepEqual(checkSamples(rows, {}), ["people.unbudgeted: 2 statements, no budget in limits.json"]);
	assert.deepEqual(checkBudgets(rows, { "people.unbudgeted": { limit: 2 } }), []);
});

const steps = (prefix: string, list: Array<[string, string[], boolean?, string?]>) =>
	list.map(([kind, tables, linked = false, skip], i) => ({
		id: `${prefix}:${i}`,
		kind,
		tables,
		linked,
		...(skip ? { skip } : {}),
	}));
const written = (name: string, list: ReturnType<typeof steps>) => ({
	kind: "sample",
	name,
	count: list.length,
	writes: list.filter((s) => s.kind === "write").length,
	rollbacks: 0,
	status: "ok",
	kinds: {},
	steps: list,
});
const baseTask = ["meeting", "obligation", "person", "plant", "recurrence", "task", "task_assignee", "team"];
const baseFacts = ["contact_outcome", "meeting", "obligation", "person", "task"];

test("INV-census: related reads in a row inside one write fail without a reads reason", () => {
	const gate = ["account", "onboarding_setup", "organization", "plant", "seat"];
	const lean = steps("a", [
		["transaction", []],
		["locked read", gate, false, "write gate"],
		["locked read", ["person", "task"]],
		["write", ["task"], true],
		["transaction", []],
	]);
	const added = steps("b", [
		["transaction", []],
		["locked read", gate, false, "write gate"],
		["locked read", ["person", "task"]],
		["read", ["contact_outcome"], true],
		["write", ["task"], true],
		["transaction", []],
	]);
	const limits = { "tasks.complete": { limit: 5 } };
	assert.deepEqual(checkBudgets([written("tasks.complete", lean)], limits), []);
	assert.deepEqual(checkBudgets([written("tasks.complete", added)], { "tasks.complete": { limit: 6 } }), [
		"tasks.complete: 2 reads in a row on related rows (locked read of person+task, then read of contact_outcome); make them one statement or give a reads reason",
	]);
	assert.deepEqual(
		checkBudgets([written("tasks.complete", added)], {
			"tasks.complete": { limit: 6, reads: "T-1: they wait on a lock" },
		}),
		[],
	);
	const stale = [written("tasks.complete", lean), { kind: "part", ran: ["a.test.mts"] }];
	assert.deepEqual(checkBudgets(stale, { "tasks.complete": { limit: 5, reads: "T-1" } }), []);
	assert.deepEqual(tighten(stale, { "tasks.complete": { limit: 5, reads: "T-1" } }, ["a.test.mts"])?.changes, [
		'tasks.complete: no related reads in a row any more, so its reads reason is stale; tightened to {"limit":5}',
	]);
});

test("INV-census: the read rule flags the base commit's recordOutcome and holds a run to its innermost frame", () => {
	const domain = steps("r", [
		["locked read", baseTask],
		["locked read", baseFacts, true],
		["write", ["seat", "task"], true],
	]);
	const wrapped = [
		{ id: "w:0", kind: "transaction", tables: [], linked: false },
		{ id: "w:1", kind: "locked read", tables: ["account", "plant", "seat"], linked: false, skip: "write gate" },
		...domain,
		{ id: "w:2", kind: "transaction", tables: [], linked: false },
	];
	const limits = {
		"followups.recordOutcome": { limit: 3 },
		"followups/core.withFollowUpWrite": { limit: 6 },
	};
	assert.deepEqual(
		checkBudgets(
			[
				written("followups.recordOutcome", domain),
				written("followups/core.withFollowUpWrite:followups.recordOutcome", wrapped),
			],
			limits,
		),
		[
			"followups.recordOutcome: 2 reads in a row on related rows (locked read of meeting+obligation+person+plant+recurrence+task+task_assignee+team, then locked read of contact_outcome+meeting+obligation+person+task); make them one statement or give a reads reason",
		],
	);
	const merged = steps("m", [
		["locked read", [...new Set([...baseTask, ...baseFacts])].sort()],
		["write", ["seat", "task"], true],
	]);
	assert.deepEqual(
		checkBudgets([written("followups.recordOutcome", merged)], { "followups.recordOutcome": { limit: 2 } }),
		[],
	);
});

test("INV-census: platform statements and unrelated reads start a new run; a passed result value relates two reads", () => {
	assert.deepEqual(
		readRuns(
			steps("u", [
				["read", ["seat"], false, "session lookup"],
				["read", ["seat", "person"]],
				["read", ["meeting"]],
				["locked read", ["venue"], true],
			]),
		).map((run) => run.map((s) => s.id)),
		[["u:2", "u:3"]],
	);
	const id = "6f1c0b9e-6a51-4f0e-9d0b-1b7a3e0d2c11";
	const seen = new Set([id]);
	const facts = statementStep(
		`WITH k AS (SELECT t.id FROM task t JOIN plant pl ON pl.id=t.plant_id WHERE t.id=$1 FOR UPDATE OF t)
		SELECT (SELECT display_name FROM seat_identity($2)), (SELECT 1 FROM "public"."person" p WHERE p.id IN (SELECT id FROM k)
			AND p.state IS DISTINCT FROM 'merged' FOR SHARE), unnest($3::uuid[])`,
		["short", id],
		seen,
	);
	assert.deepEqual(facts, { kind: "locked read", tables: ["person", "plant", "task"], linked: true });
	assert.equal(statementStep("SELECT 1 FROM person WHERE id=$1", ["contacted"], new Set(["contacted"])).linked, false);
	assert.equal(statementStep(`WITH "write_gate" AS (SELECT 1) SELECT 1`, [], undefined).skip, "write gate");
});

test("INV-census: a zero-write replay with a suffixed name is held to its operation's retry budget", () => {
	const save = "people/commitments/index.saveCommitmentDocument";
	const name = save + ":people/core.withPeopleWrite:" + save;
	const rows = [
		{
			kind: "sample",
			name,
			count: 6,
			writes: 1,
			rollbacks: 0,
			status: "ok",
			ms: 271,
			kinds: { read: 1, transaction: 2, "locked read": 2, write: 1 },
		},
		{
			kind: "sample",
			name,
			count: 10,
			writes: 0,
			rollbacks: 2,
			status: "ok",
			ms: 590,
			kinds: { read: 3, transaction: 4, "locked read": 3 },
		},
	];
	assert.deepEqual(checkBudgets(rows, { [save]: { limit: 6, retry: 9 } }), [
		name + ": 10 statements, limit 9 (retry) (3 read, 4 transaction, 3 locked read)",
	]);
	assert.deepEqual(checkBudgets(rows, { [save]: { limit: 6, retry: 10 } }), []);
});

test("INV-census: the weighted split runs every suite in one part, part 1 included, the same on every runner", () => {
	const weights = {
		part1: 10,
		suites: { "a.test.mts": 90, "b.test.mts": 60, "c.test.mts": 30, "d.test.mts": 20, "removed.test.mts": 500 },
	};
	const files = ["d.test.mts", "new.test.mts", "a.test.mts", "c.test.mts", "b.test.mts"];
	const split = (input: string[]) => [1, 2, 3].map((index) => partSuites(input, weights, index, 3, 3));
	assert.deepEqual(split(files), [["new.test.mts", "d.test.mts"], ["a.test.mts"], ["b.test.mts", "c.test.mts"]]);
	assert.deepEqual(split([...files].reverse()), split(files));
	assert.deepEqual(partSuites(files, weights, 1, 1, 3), files);
	assert.deepEqual(
		[1, 2].map((index) => partSuites(files, { part1: 0, suites: {} }, index, 2, 3)),
		[
			["a.test.mts", "c.test.mts", "new.test.mts"],
			["b.test.mts", "d.test.mts"],
		],
	);
});

test("INV-census: a part's weights match each top-level test to its file in path order, plus shared start-up", () => {
	const sources: Record<string, string> = {
		"a.test.mts": 'test("alpha one", f); test("alpha two", f);',
		"b.test.mts": "for (const n of [1, 2]) test(`beta replay ${n} of the model`, f);",
		"c.test.mts": 'describe("gamma", () => test("alpha one", f));',
	};
	const log = [
		"✔ alpha one (100ms)",
		"note printed by a test",
		"✔ alpha two (50.5ms)",
		"✔ beta replay 1 of the model (200ms)",
		"✔ beta replay 2 of the model (100ms)",
		"▶ gamma",
		"  ✔ alpha one (300ms)",
		"✔ gamma (400ms)",
		"ℹ duration_ms 650.25",
	].join("\n");
	const ran = ["tests/integration/writes/requests.mjs", "c.test.mts", "a.test.mts", "b.test.mts"];
	assert.deepEqual(
		weighPart({ log, ran, concurrency: 2 }, (file: string) => sources[file]),
		{ "a.test.mts": 300.5, "b.test.mts": 450, "c.test.mts": 550 },
	);
	assert.throws(() => weighPart({ log: "✔ alpha one (1ms)", ran }, (file: string) => sources[file]), {
		message: "A behaviors.log has no duration_ms line",
	});
});

test("INV-census: the census union fails on a budget no part measured, a missing part and a skipped suite", async () => {
	const folder = await mkdtemp(join(tmpdir(), "evf-census-union-"));
	const two = (name: string) => ({
		kind: "sample",
		name,
		count: 2,
		writes: 1,
		rollbacks: 0,
		status: "ok",
		kinds: {},
	});
	const limits = { "GET /people": { limit: 2 }, "people.addNote": { limit: 2 }, "tasks.edit": { limit: 2 } };
	const write = async (part: string, rows: object[]) => {
		await mkdir(join(folder, part), { recursive: true });
		await writeFile(join(folder, part, "counts.jsonl"), rows.map((row) => JSON.stringify(row) + "\n").join(""));
	};
	const units = ["requests.mjs", "people.test.mts", "tasks.test.mts", "unit.test.mts"];
	const marker = (index: number, ran: string[]) => ({ kind: "part", index, total: 2, concurrency: 3, ran });
	await write("statement-census-part-1-attempt-1", [two("GET /people"), marker(1, ["requests.mjs", "unit.test.mts"])]);
	await write("statement-census-part-2-attempt-1", [
		two("people.addNote"),
		marker(2, ["people.test.mts", "tasks.test.mts"]),
	]);
	const rows = await unionRows(folder, units);
	assert.deepEqual(checkSamples(rows, limits), []);
	assert.deepEqual(checkBudgets(rows, limits), ["tasks.edit: budgeted but never measured; remove it or exercise it"]);
	const measured = [two("people.addNote"), two("tasks.edit")];
	await write("statement-census-part-2-attempt-1", [...measured, marker(2, ["people.test.mts", "tasks.test.mts"])]);
	assert.deepEqual(checkBudgets(await unionRows(folder, units), limits), []);
	await write("statement-census-part-2-attempt-1", [...measured, marker(2, ["people.test.mts"])]);
	await assert.rejects(unionRows(folder, units), /The census parts must run every suite exactly once/);
	await write("statement-census-part-2-attempt-1", [
		...measured,
		marker(2, ["people.test.mts", "tasks.test.mts", "unit.test.mts"]),
	]);
	await assert.rejects(unionRows(folder, units), /The census parts must run every suite exactly once/);
	await write("statement-census-part-2-attempt-1", measured);
	await assert.rejects(unionRows(folder, units), /The census union needs every part exactly once/);
});

test("INV-census: after a rerun the union reads each part's newest attempt up to the current one", async () => {
	const units = ["requests.mjs", "people.test.mts", "tasks.test.mts"];
	const ran = [["requests.mjs"], ["people.test.mts"], ["tasks.test.mts"]];
	const run = async (artifacts: Array<[number, number, "failed"?]>) => {
		const folder = await mkdtemp(join(tmpdir(), "evf-census-attempts-"));
		for (const [part, attempt, failed] of artifacts) {
			const directory = join(folder, `statement-census-part-${part}-attempt-${attempt}`, "evf-write-counts-x");
			await mkdir(directory, { recursive: true });
			const rows = [
				{ kind: "sample", name: `part ${part} attempt ${attempt}`, count: 1, writes: 0, status: "ok" },
				...(failed ? [] : [{ kind: "part", index: part, total: 3, concurrency: 3, ran: ran[part - 1] }]),
			];
			await writeFile(join(directory, "counts.jsonl"), rows.map((row) => JSON.stringify(row) + "\n").join(""));
			await writeFile(join(directory, "behaviors.log"), `✔ part ${part} attempt ${attempt} (10ms)\nℹ duration_ms 10\n`);
		}
		return folder;
	};
	const read = async (folder: string, attempt: number) =>
		(await unionRows(folder, units, attempt)).flatMap((row) => (row.kind === "sample" ? [row.name] : []));
	const failedJobs = await run([
		[1, 1],
		[2, 1],
		[3, 1, "failed"],
		[3, 2],
	]);
	assert.deepEqual(await read(failedJobs, 2), ["part 1 attempt 1", "part 2 attempt 1", "part 3 attempt 2"]);
	const allJobs = await run([
		[1, 1],
		[2, 1],
		[3, 1],
		[1, 2],
		[2, 2],
		[3, 2],
	]);
	assert.deepEqual(await read(allJobs, 2), ["part 1 attempt 2", "part 2 attempt 2", "part 3 attempt 2"]);
	const newer = await run([
		[1, 1],
		[2, 1],
		[3, 1],
		[3, 2],
		[1, 3],
	]);
	assert.deepEqual(await read(newer, 2), ["part 1 attempt 1", "part 2 attempt 1", "part 3 attempt 2"]);
	const onlyNewer = await run([
		[1, 1],
		[2, 1],
		[3, 3],
	]);
	await assert.rejects(read(onlyNewer, 2), /The census union needs every part exactly once/);
	const sources = (file: string) =>
		ran
			.flatMap((files, i) => (files.includes(file) ? [1, 2, 3].map((at) => `part ${i + 1} attempt ${at}`) : []))
			.join(" ");
	const newestOnly = await run([
		[1, 1],
		[2, 1],
		[3, 2],
	]);
	assert.deepEqual(weigh([readRun(failedJobs)], 0, sources), weigh([readRun(newestOnly)], 0, sources));
	assert.deepEqual(
		readRun(failedJobs).map(({ log }) => log.split("\n")[0]),
		["✔ part 1 attempt 1 (10ms)", "✔ part 2 attempt 1 (10ms)", "✔ part 3 attempt 2 (10ms)"],
	);
});

test("INV-census: every request and write stays within its statement budget", async () => {
	const limits = JSON.parse(await readFile(new URL("./limits.json", import.meta.url), "utf8"));
	const units = await censusUnits();
	if (census.kind === "union") return finishWhole(await unionRows(census.folder, units, census.attempt), limits, units);
	const parent = process.env.EVF_CENSUS_LOGS ?? tmpdir();
	await mkdir(parent, { recursive: true });
	const directory = await mkdtemp(join(parent, "evf-write-counts-")),
		output = join(directory, "counts.jsonl");
	await writeFile(output, "");
	const requestsScript = join(root, REQUESTS),
		nativeScript = join(root, NATIVE);
	const suites = (await censusSuites()).map((file) => join(root, file));
	const part = census.kind === "part" ? census : { index: 1, total: 1 };
	const weights = JSON.parse(await readFile(new URL("./weights.json", import.meta.url), "utf8"));
	const files = partSuites(
		suites.map((file) => relative(root, file)),
		weights,
		part.index,
		part.total,
		CONCURRENCY,
	).map((file: string) => join(root, file));
	const typescript = [
		process.env.NODE_OPTIONS ?? "",
		"--conditions=react-server",
		"--import=" + pathToFileURL(join(root, "packages/domain/node_modules/tsx/dist/esm/index.mjs")).href,
	];
	const counted = [...typescript, "--import=" + pathToFileURL(join(root, "tests/integration/writes/counter.mjs")).href];
	const environment: NodeJS.ProcessEnv = { ...process.env, EVF_WRITE_COUNTS: output };
	delete environment.NODE_TEST_CONTEXT;
	const phases = censusPhases({
		directory,
		cwd: join(root, "packages/domain"),
		env: environment,
		files,
	});
	const run = (label: string, args: string[], nodeOptions: string[]) => phases.run(label, args, nodeOptions);
	const deadline = process.env.EVF_EVIDENCE_DIR
		? evfCheckDeadline({
				toml: await readFile(join(root, "evf.toml"), "utf8"),
				elapsed: checkElapsed(),
				now: Date.now(),
			})
		: Infinity;
	const proofs: string[] = [];
	const turn = await takeTurn({ deadline });
	try {
		await withinLimit({ limit: LIMIT, deadline, phases }, async (pending: string[], attempt: number) => {
			if (part.index === 1 && !proofs.includes(requestsScript)) {
				const requests = await run("requests", [requestsScript], typescript);
				if (requests.exit !== 0)
					throw Error(
						`HTTP request proof failed (exit ${requests.exit ?? requests.signal}): ${requests.evidence}\n${requests.log.slice(-2000)}`,
					);
				proofs.push(requestsScript);
			}
			if (part.index === 1 && !proofs.includes(nativeScript)) {
				const native = await run("native", [nativeScript], counted);
				if (native.exit !== 0)
					throw Error(
						`Native boundary proof failed (exit ${native.exit ?? native.signal}): ${native.evidence}\n${native.log.slice(-1000)}`,
					);
				proofs.push(nativeScript);
			}
			if (!pending.length) return;
			const label = attempt === 1 ? "behaviors" : "behaviors-retry";
			const behaviors = await run(
				label,
				["--test", "--test-concurrency=" + CONCURRENCY, ...phases.reporters(label), ...pending],
				counted,
			);
			if (behaviors.exit !== 0) throw Error(behaviorFailure(behaviors.evidence, behaviors.log));
		});
	} finally {
		turn.release();
	}
	console.log("Statement census:", output);
	const ran = [...proofs, ...files];

	const rows = parseRows(await readFile(output, "utf8"));
	const marker: Part = {
		kind: "part",
		index: part.index,
		total: part.total,
		concurrency: CONCURRENCY,
		ran: ran.map((file) => relative(root, file)),
	};
	if (census.kind === "whole") return finishWhole([...rows, marker], limits, units);
	checkPart(rows, limits);
	appendFileSync(output, JSON.stringify(marker) + "\n");
});
