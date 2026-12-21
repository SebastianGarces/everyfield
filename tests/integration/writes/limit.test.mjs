import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { checkSamples } from "./budgets.mjs";
import { limitFailure } from "./failures.mjs";
import { CensusStopped, censusPhases, etimeMs, evfCheckDeadline, killTree, sendSignal, withinLimit } from "./limit.mjs";
import { CENSUS_TURNS, censusTurnsFolder, processStart, takeTurn } from "./turn.mjs";

const fixture = (name) => fileURLToPath(new URL("./fixtures/" + name, import.meta.url));

async function census(t, suites, limit, { samples } = {}) {
	const directory = await mkdtemp(join(tmpdir(), "evf-census-limit-"));
	const { NODE_TEST_CONTEXT, NODE_OPTIONS, EVF_EVIDENCE_DIR, ...env } = process.env;
	const child = spawn(process.execPath, ["--test", "--test-reporter=spec", fixture("census-limit.mjs")], {
		env: {
			...env,
			CENSUS_FIXTURE: directory,
			CENSUS_SUITE: suites,
			CENSUS_LIMIT: String(limit),
			...(samples ? { CENSUS_SAMPLES: JSON.stringify(samples) } : {}),
		},
		stdio: ["ignore", "pipe", "inherit"],
		detached: true,
	});
	const pids = () => {
		const file = join(directory, "pids.json");
		const recorded = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
		assert.ok(recorded.every((pid) => Number.isSafeInteger(pid) && pid > 1));
		return recorded;
	};
	const closed = once(child, "close");
	let cleaned = false;
	t.after(async () => {
		if (cleaned || !child.pid) return;
		try {
			if (child.exitCode === null && child.signalCode === null) killTree(child.pid);
		} finally {
			const targets = [-child.pid, ...pids()];
			for (const pid of targets) sendSignal(pid, "SIGKILL");
			await closed;
			assert.deepEqual(await remaining(targets), []);
		}
	});
	let log = "";
	child.stdout.on("data", (chunk) => {
		log += chunk;
		if (log.includes(RETRYING)) writeFileSync(join(directory, "release"), "");
	});
	const [exit, signal] = await closed;
	const recorded = pids();
	assert.deepEqual(await remaining([-child.pid, ...recorded]), [], log);
	cleaned = true;
	return { directory, exit, signal, log, pids: recorded };
}

const causeOf = (log) => /^ +Error: ([^]*?)\n +at /m.exec(log)?.[1].replace(/^ {2}/gm, "") ?? log;
const shapeOf = (text) => text.replace(/\d+ s\b/g, "N s").replace(/load average .*/, "load average N");
const RETRYING = "Census retry: running the";

async function remaining(pids) {
	const maxReapTurns = 1_000;
	const alive = (pid) => sendSignal(pid, 0);
	let left = pids.filter(alive);
	for (let turn = 0; left.length && turn < maxReapTurns; turn++) {
		await setImmediate();
		left = left.filter(alive);
	}
	return left;
}

test(
	"INV-census: a census still running at its limit after its one retry says it timed out, names the phase, the files still running and the evidence, and leaves no child process",
	{ timeout: 90_000 },
	async (t) => {
		const { directory, exit, log, pids } = await census(t, "census-hanging.mjs", 12_000);
		assert.equal(exit, 1, log);
		assert.equal(pids.length, 6, "the hanging suite did not start on both attempts:\n" + log);
		assert.equal(new Set(pids).size, 6);
		assert.match(log, /Census retry: running the 1 suite files that had not finished, once/);
		assert.match(log, /Census retry: 1 suite files stopped in \d+ s/);
		assert.doesNotMatch(log, /AssertionError|null !== 0/);
		assert.equal(
			shapeOf(causeOf(log)),
			[
				`Census timed out under load after its retry: a timeout, not a statement budget failure; evidence: ${directory}`,
				`The census reached its N s limit in its behaviors-retry phase; evidence: ${directory}`,
				"Elapsed: N s (requests N s, behaviors N s, behaviors-retry N s); load average N",
				"Suite files finished: 1 of 2",
				"Still running:",
				`  ${fixture("census-hanging.mjs")} (N s)`,
				"Slowest finished:",
				`  ${fixture("census-passing.mjs")} (N s)`,
			].join("\n"),
		);
	},
);

test(
	"INV-census: inside its limit a passing census passes, and a failing suite keeps its own error",
	{ timeout: 60_000 },
	async (t) => {
		const passing = await census(t, "census-passing.mjs", 50_000);
		assert.equal(passing.exit, 0, passing.log);
		assert.match(passing.log, /the census passed/);
		const failing = await census(t, "census-failing.mjs", 50_000);
		assert.equal(failing.exit, 1, failing.log);
		assert.match(failing.log, /Error: behaviors failed: .*behaviors\.log/);
		assert.doesNotMatch(failing.log, /reached its/);
		assert.match(readFileSync(join(failing.directory, "behaviors.log"), "utf8"), /planted failure/);
	},
);

test("INV-census: the limit message lists the slowest files first and says when no suite file started", () => {
	const at = (event, file, ms) => ({ event, file, at: ms });
	const minute = 60_000;
	const base = { limit: 30 * minute, directory: "/tmp/census", now: 30 * minute, load: [20.04, 18, 9.5] };
	const files = ["a", "b", "c", "d"];
	const requests = { label: "requests", at: 0 };
	assert.equal(
		limitFailure({ ...base, files, phases: [requests], rows: [] }),
		[
			"The census reached its 30 min 0 s limit in its requests phase; evidence: /tmp/census",
			"Elapsed: 30 min 0 s (requests 30 min 0 s); load average 20.0 18.0 9.5",
			"Suite files finished: 0 of 4",
			"Still running: none",
			"Slowest finished: none",
		].join("\n"),
	);
	const rows = [
		at("start", "a", 2 * minute),
		at("start", "b", 2 * minute),
		at("finish", "a", 3 * minute),
		at("start", "c", 3 * minute),
		at("finish", "b", 8 * minute),
	];
	const phases = [requests, { label: "native", at: minute }, { label: "behaviors", at: 2 * minute }];
	assert.equal(
		limitFailure({ ...base, files, phases, rows }),
		[
			"The census reached its 30 min 0 s limit in its behaviors phase; evidence: /tmp/census",
			"Elapsed: 30 min 0 s (requests 1 min 0 s, native 1 min 0 s, behaviors 28 min 0 s); load average 20.0 18.0 9.5",
			"Suite files finished: 2 of 4",
			"Still running:",
			"  c (27 min 0 s)",
			"Slowest finished:",
			"  b (6 min 0 s)",
			"  a (1 min 0 s)",
		].join("\n"),
	);
});

test(
	"INV-census: past its limit with no failing suite, the census retries the unfinished files once and passes when they finish",
	{ timeout: 60_000 },
	async (t) => {
		const { directory, exit, log } = await census(t, "census-released.mjs", 3_000);
		assert.equal(exit, 0, log);
		assert.match(log, /the census passed/);
		const notice = log.slice(log.indexOf("The census reached"), log.indexOf(RETRYING));
		assert.equal(
			shapeOf(notice.replace(/^ +/gm, "").trim()),
			[
				`The census reached its N s limit in its behaviors phase; evidence: ${directory}`,
				"Elapsed: N s (requests N s, behaviors N s); load average N",
				"Suite files finished: 1 of 2",
				"Still running:",
				`${fixture("census-released.mjs")} (N s)`,
				"Slowest finished:",
				`${fixture("census-passing.mjs")} (N s)`,
			].join("\n"),
		);
		assert.match(log, /Census retry: running the 1 suite files that had not finished, once/);
		assert.match(log, /Census retry: 1 suite files ran in \d+ s/);
	},
);

test(
	"INV-census: a suite that fails on the retry, or before the limit, still fails the census with its own error",
	{ timeout: 60_000 },
	async (t) => {
		const late = await census(t, "census-hanging.mjs,census-released-failing.mjs", 3_000);
		assert.equal(late.exit, 1, late.log);
		assert.match(late.log, /Census retry: running the 2 suite files/);
		assert.match(late.log, /Behavior suites failed; evidence: .*behaviors-retry\.log/);
		assert.match(late.log, /The census stopped its behaviors-retry phase because it reached its \d+ s limit/);
		assert.match(late.log, /Failed suite files:\n +.*census-released-failing\.mjs\n/);
		assert.doesNotMatch(late.log, /Census timed out|null !== 0/);
		assert.equal(late.pids.length, 6, late.log);

		const early = await census(t, "census-hanging.mjs,census-failing.mjs", 3_000);
		assert.equal(early.exit, 1, early.log);
		assert.doesNotMatch(early.log, /Census retry|Census timed out|null !== 0/);
		assert.match(early.log, /The census stopped its behaviors phase because it reached its \d+ s limit/);
		assert.match(early.log, /Failed suite files:\n +.*census-failing\.mjs\n/);
		assert.equal(early.pids.length, 3, early.log);
	},
);

test(
	"INV-census: a census that passes on its retry still fails on a statement budget and an N+1",
	{ timeout: 60_000 },
	async (t) => {
		const sample = (name, count, repeats) => ({
			kind: "sample",
			name,
			count,
			writes: 1,
			rollbacks: 0,
			status: "ok",
			repeats,
		});
		const samples = {
			rows: [sample("census.overBudget", 3), sample("census.perRow", 3, { "INSERT INTO note VALUES (?)": 3 })],
			limits: { "census.overBudget": { limit: 2 }, "census.perRow": { limit: 6 } },
		};
		const { exit, log } = await census(t, "census-released.mjs", 3_000, { samples });
		assert.equal(exit, 1, log);
		assert.match(log, /Census retry: 1 suite files ran in/);
		assert.match(log, /census\.overBudget: 3 statements, limit 2/);
		assert.match(log, /census\.perRow: N\+1, sends the same statement 3 times in one run: INSERT INTO note VALUES/);
	},
);

function fakeCensus(files, { deadline, limit = 30_000 } = {}) {
	let clock = 0;
	let reach;
	let stopHang;
	const finished = new Set();
	const failed = new Set();
	const logs = [];
	const counts = [];
	const pendings = [];
	const phases = {
		directory: "/tmp/census",
		failure: (limit) => `The census reached its ${limit} ms limit; finished ${finished.size} of ${files.length}`,
		failed: () => [...failed],
		unfinished: () => files.filter((file) => !finished.has(file)),
		async stop(reason) {
			stopHang?.(new CensusStopped({ label: "behaviors", reason, evidence: "/tmp/census/behaviors.log", log: "" }));
			stopHang = undefined;
		},
		resume() {},
	};
	const behaviors = {
		finish(...done) {
			for (const file of done) finished.add(file);
		},
		fail(file) {
			failed.add(file);
			finished.add(file);
		},
		count(name, count) {
			counts.push({ kind: "sample", name, count, writes: 1, rollbacks: 0, status: "ok" });
		},
		async hangUntilTheLimit() {
			await null;
			const stopped = new Promise((_, reject) => {
				stopHang = reject;
			});
			reach();
			return stopped;
		},
	};
	const drive = (attempts) =>
		withinLimit(
			{
				limit,
				deadline,
				phases,
				now: () => clock,
				expire: (ms) =>
					new Promise((resolve) => {
						reach = () => {
							clock += ms;
							resolve();
						};
					}),
				log: (line) => logs.push(line),
			},
			async (pending, attempt) => {
				pendings.push(pending);
				await attempts[attempt - 1](behaviors, pending);
				return "passed";
			},
		);
	return { drive, logs, counts, pendings, elapsed: () => clock };
}

test("INV-census: a limit reached with no failed file retries exactly the unfinished files, and the budget check reads the counts of both attempts", async () => {
	const census = fakeCensus(["a", "b", "c", "d"]);
	const value = await census.drive([
		async (run) => {
			run.count("people.addNote", 2);
			run.finish("a", "b");
			await run.hangUntilTheLimit();
		},
		async (run, pending) => {
			run.count("tasks.edit", 3);
			run.finish(...pending);
		},
	]);
	assert.equal(value, "passed");
	assert.deepEqual(census.pendings, [
		["a", "b", "c", "d"],
		["c", "d"],
	]);
	assert.deepEqual(census.logs, [
		"The census reached its 30000 ms limit; finished 2 of 4",
		"Census retry: running the 2 suite files that had not finished, once",
		"Census retry: 2 suite files ran in 0 s",
	]);
	const limits = { "people.addNote": { limit: 2 }, "tasks.edit": { limit: 2 } };
	assert.deepEqual(checkSamples(census.counts, limits), ["tasks.edit: 3 statements, limit 2 ()"]);
});

test("INV-census: a limit reached again on the retry ends with a timeout error, not an assertion", async () => {
	const census = fakeCensus(["a", "b"]);
	const hang = async (run) => {
		run.finish("a");
		await run.hangUntilTheLimit();
	};
	const error = await census.drive([hang, hang]).catch((error) => error);
	assert.ok(!(error instanceof assert.AssertionError));
	assert.equal(
		error.message,
		[
			"Census timed out under load after its retry: a timeout, not a statement budget failure; evidence: /tmp/census",
			"The census reached its 30000 ms limit; finished 1 of 2",
		].join("\n"),
	);
	assert.deepEqual(census.pendings, [["a", "b"], ["b"]]);
});

test("INV-census: the fourth check has a full attempt and retry even if both holders use theirs", async () => {
	const toml = readFileSync(new URL("../../../evf.toml", import.meta.url), "utf8");
	const minute = 60_000;
	const limit = 30 * minute;
	const setup = 10 * minute;
	const cutoff = evfCheckDeadline({ toml, elapsed: setup, now: setup });
	assert.ok(Number.isFinite(cutoff));
	const hang = (run) => run.hangUntilTheLimit();
	for (const wait of [0, 2 * limit]) {
		const remainingAtAdmission = cutoff - setup - wait;
		const census = fakeCensus(["slow"], { limit, deadline: remainingAtAdmission });
		await assert.rejects(census.drive([hang, hang]), /timed out under load after its retry/);
		assert.equal(census.elapsed(), 2 * limit);
	}
});

test("INV-census: with no time left before evf's check timeout the census reports a timeout without a retry", async () => {
	const census = fakeCensus(["a", "b"], { deadline: 30_000 + 59_000 });
	const error = await census.drive([async (run) => run.hangUntilTheLimit()]).catch((error) => error);
	assert.match(error.message, /^Census timed out under load before evf's check timeout, with no time left to retry: /);
	assert.equal(census.pendings.length, 1);
});

test("INV-census: a suite that fails before the limit fails at once with its name and is not retried", async () => {
	const census = fakeCensus(["a", "b"]);
	const error = await census
		.drive([
			async (run) => {
				run.finish("a");
				run.fail("b");
				throw Error("Behavior suites failed; evidence: /tmp/census/behaviors.log");
			},
		])
		.catch((error) => error);
	assert.equal(error.message, "Behavior suites failed; evidence: /tmp/census/behaviors.log\nFailed suite files:\n  b");
	assert.equal(census.pendings.length, 1);
});

test("INV-census: a suite that failed when the limit is reached is not retried, and the error names the stop and the file", async () => {
	const census = fakeCensus(["a", "b"]);
	const error = await census
		.drive([
			async (run) => {
				run.fail("a");
				await run.hangUntilTheLimit();
			},
		])
		.catch((error) => error);
	assert.equal(census.pendings.length, 1);
	assert.equal(
		error.message,
		[
			"Behavior suites failed; evidence: /tmp/census/behaviors.log",
			"The census stopped its behaviors phase because it reached its 30 s limit; evidence: /tmp/census/behaviors.log",
			"Failed suite files:",
			"  a",
		].join("\n"),
	);
});

test("INV-census: a suite that fails only on the retry fails the census with its name", async () => {
	const census = fakeCensus(["a", "b"]);
	const error = await census
		.drive([
			async (run) => {
				run.finish("a");
				await run.hangUntilTheLimit();
			},
			async (run) => {
				run.fail("b");
				throw Error("Behavior suites failed; evidence: /tmp/census/behaviors-retry.log");
			},
		])
		.catch((error) => error);
	assert.equal(census.pendings.length, 2);
	assert.equal(
		error.message,
		"Behavior suites failed; evidence: /tmp/census/behaviors-retry.log\nFailed suite files:\n  b",
	);
});

test("INV-census: a child the census stops is reported as stopped, with the reason and the evidence, never as null !== 0", async () => {
	const directory = await mkdtemp(join(tmpdir(), "evf-census-stop-"));
	const phases = censusPhases({ directory, cwd: directory, env: process.env, files: [] });
	const running = phases.run("behaviors", ["-e", "require('node:net').createServer().listen(0)"], []);
	await phases.stop("it reached its 30 min limit");
	const error = await running.catch((error) => error);
	assert.ok(error instanceof CensusStopped);
	assert.equal(
		error.message,
		`The census stopped its behaviors phase because it reached its 30 min limit; evidence: ${join(directory, "behaviors.log")}`,
	);
	assert.doesNotMatch(error.message, /null/);
	await assert.rejects(phases.run("native", ["-e", ""], []), {
		message: `The census stopped its native phase because it reached its 30 min limit; evidence: ${join(directory, "native.log")}`,
	});
	phases.resume();
	const exited = await phases.run("requests", ["-e", "process.exit(3)"], []);
	assert.equal(exited.exit, 3);
});

test("INV-census: under evf the census ends before the census check's timeout, counted from when the check started", () => {
	const toml = [
		"[[check]]",
		'name = "fast-check"',
		"timeout_minutes = 10",
		"",
		"[[check]]",
		'name = "census"',
		'run = ["sh", "-c", "census"]',
		"timeout_minutes = 45",
		"heavy = true",
	].join("\n");
	const minute = 60_000;
	assert.equal(evfCheckDeadline({ toml, elapsed: 5 * minute, now: 100 * minute }), 137 * minute);
	assert.equal(evfCheckDeadline({ toml, elapsed: undefined, now: 0 }), Infinity);
	assert.equal(evfCheckDeadline({ toml, elapsed: 50 * minute, now: 100 * minute }), Infinity);
	assert.equal(
		evfCheckDeadline({ toml: '[[check]]\nname = "fast-check"\ntimeout_minutes = 10', elapsed: 0, now: 0 }),
		Infinity,
	);
	assert.equal(etimeMs("07:45"), (7 * 60 + 45) * 1000);
	assert.equal(etimeMs(" 01:02:03"), ((1 * 60 + 2) * 60 + 3) * 1000);
	assert.equal(etimeMs("2-01:02:03"), (((2 * 24 + 1) * 60 + 2) * 60 + 3) * 1000);
	assert.equal(etimeMs(""), undefined);
});

async function turns() {
	const folder = await mkdtemp(join(tmpdir(), "evf-census-turns-"));
	let clock = 0;
	const live = new Set();
	const logs = [];
	const looks = [];
	const take = (pid, options = {}) => {
		live.add(pid);
		clock += 1000;
		return takeTurn({
			folder,
			cap: 2,
			self: { pid, started: "Sat Dec  5 10:00:00 2026", cwd: `/slots/s${pid}` },
			alive: (ticket) => live.has(ticket.pid),
			pause: (_, ms) =>
				new Promise((resolve) => {
					looks.push(() => {
						clock += ms;
						resolve();
					});
				}),
			now: () => clock,
			log: (line) => logs.push(`${pid}: ${line}`),
			...options,
		});
	};
	const look = async () => {
		while (!looks.length) await null;
		looks.shift()();
	};
	const tickets = () => readdirSync(folder).sort();
	return { folder, live, logs, take, look, tickets };
}

test("INV-census: the census turn folder is shared by every census on the machine, outside each slot's TMPDIR", () => {
	assert.equal(censusTurnsFolder("/Users/me"), "/Users/me/.everyfield/census-turns");
	assert.equal(CENSUS_TURNS, 2);
});

test("INV-census: a census waits while every census turn is busy, says so once, and starts when a holder finishes", async () => {
	const { folder, logs, take, look, tickets } = await turns();
	const first = await take(1);
	const second = await take(2);
	let third;
	const waiting = take(3).then((turn) => (third = turn));
	await look();
	await look();
	assert.equal(third, undefined);
	assert.deepEqual(logs, [
		`3: Census turn: waiting; 2 census runs are active (limit 2 on this machine) and 2 are ahead of this one in ${folder}:\n  pid 1 in /slots/s1\n  pid 2 in /slots/s2`,
	]);
	first.release();
	await look();
	await waiting;
	assert.equal(third.waited, 30_000);
	assert.equal(logs.at(-1), "3: Census turn: started after 30 s of waiting");
	assert.equal(logs.length, 2);
	assert.equal(first.waited, 0);
	second.release();
	third.release();
	assert.deepEqual(tickets(), []);
});

test("INV-census: a census takes over the turn of a holder whose process is gone", async () => {
	const { live, logs, take, tickets } = await turns();
	await take(1);
	await take(2);
	live.delete(1);
	const third = await take(3);
	assert.equal(third.waited, 0);
	assert.deepEqual(logs, []);
	assert.equal(tickets().length, 2);

	const folder = await mkdtemp(join(tmpdir(), "evf-census-turns-"));
	const gone = spawnSync(process.execPath, ["-e", ""]).pid;
	await takeTurn({
		folder,
		cap: 1,
		self: { pid: gone, started: "Sat Dec  5 10:00:00 2026", cwd: "/slots/s0" },
		alive: () => true,
	});
	const mine = await takeTurn({ folder, cap: 1, log: (line) => assert.fail(line) });
	assert.deepEqual(
		readdirSync(folder).map((name) => JSON.parse(readFileSync(join(folder, name), "utf8"))),
		[{ pid: process.pid, started: processStart(process.pid), cwd: process.cwd() }],
	);
	mine.release();
});

test("INV-census: a census still waiting for a turn at evf's check timeout says it timed out and gives up its place", async () => {
	const { take, look, tickets } = await turns();
	await take(1);
	await take(2);
	const waiting = take(3, { deadline: 3000 + 25_000 }).catch((error) => error);
	await look();
	await look();
	await look();
	const error = await waiting;
	assert.match(
		error.message,
		/^Census timed out waiting 25 s for a census turn before evf's check timeout: a timeout under load, not a statement budget failure\n/,
	);
	assert.match(error.message, /pid 1 in \/slots\/s1\n  pid 2 in \/slots\/s2$/);
	assert.equal(tickets().length, 2);
});
