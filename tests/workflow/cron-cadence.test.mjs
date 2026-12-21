import "../support/check-local.mts";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const COST_REVIEW = "a shorter interval needs a cost review in docs/runbooks/background-jobs.md";
const FLOOR = { "/api/cron/jobs": 15 };
const ANY_FLOOR = 5;

function values(field, size) {
	const out = new Set();
	for (const part of field.split(",")) {
		const [range, step = "1"] = part.split("/");
		const [from, to] =
			range === "*"
				? [0, size - 1]
				: range.includes("-")
					? range.split("-").map(Number)
					: [Number(range), Number(range)];
		const last = range !== "*" && !range.includes("-") && part.includes("/") ? size - 1 : to;
		for (let v = from; v <= last; v += Number(step)) out.add(v);
	}
	return [...out].sort((a, b) => a - b);
}

function shortestGap(schedule) {
	const [minute, hour] = schedule.trim().split(/\s+/);
	const times = values(hour, 24).flatMap((h) => values(minute, 60).map((m) => h * 60 + m));
	if (times.length < 2) return 24 * 60;
	return Math.min(...times.map((t, i) => (times[(i + 1) % times.length] - t + 24 * 60) % (24 * 60) || 24 * 60));
}

function cadenceProblems(crons) {
	return crons.flatMap(({ path, schedule }) => {
		const floor = FLOOR[path] ?? ANY_FLOOR;
		const gap = shortestGap(schedule);
		return gap < floor
			? [`${path} runs every ${gap} minutes ("${schedule}"); the floor is ${floor} minutes, and ${COST_REVIEW}`]
			: [];
	});
}

test("the Vercel crons run no more often than their cost floors", () => {
	const { crons } = JSON.parse(readFileSync(new URL("../../apps/web/vercel.json", import.meta.url), "utf8"));
	assert.deepEqual(cadenceProblems(crons), []);
});

test("a jobs cron faster than every 15 minutes, or any cron faster than every 5, fails with the cost review", () => {
	assert.deepEqual(
		cadenceProblems([
			{ path: "/api/cron/jobs", schedule: "*/15 * * * *" },
			{ path: "/api/cron/access-retention", schedule: "0 5 * * *" },
			{ path: "/api/cron/other", schedule: "*/5 * * * *" },
			{ path: "/api/cron/twice", schedule: "0,30 9 * * *" },
		]),
		[],
	);
	assert.deepEqual(
		cadenceProblems([
			{ path: "/api/cron/jobs", schedule: "* * * * *" },
			{ path: "/api/cron/jobs", schedule: "*/10 * * * *" },
			{ path: "/api/cron/other", schedule: "0,2 * * * *" },
		]),
		[
			`/api/cron/jobs runs every 1 minutes ("* * * * *"); the floor is 15 minutes, and ${COST_REVIEW}`,
			`/api/cron/jobs runs every 10 minutes ("*/10 * * * *"); the floor is 15 minutes, and ${COST_REVIEW}`,
			`/api/cron/other runs every 2 minutes ("0,2 * * * *"); the floor is 5 minutes, and ${COST_REVIEW}`,
		],
	);
});
