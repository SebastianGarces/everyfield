import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { evryOff } from "../../../apps/web/src/features/intelligence/path.ts";
import {
	complete,
	draftOf,
	historyOf,
	missingAreas,
	refusalText,
	savedTime,
	submitLabel,
	supportNote,
	weekNote,
	weekStartIn,
	withAnswer,
	withResult,
} from "../../../apps/web/src/features/intelligence/model.ts";

const STEADY = { spiritual: "steady", family: "steady", financial: "steady", pace: "steady" };
const STRAINED = { ...STEADY, pace: "strained" };
const week = (ordinal, startsOn, answers, revisions = [], current = false) => ({
	id: answers ? `00000000-0000-4000-8000-00000000000${ordinal}` : null,
	ordinal,
	zone: "America/Chicago",
	startsOn,
	endsOn: startsOn,
	current,
	answer: answers
		? { answers, note: null, revision: revisions.length || 1, answeredAt: "2026-10-06T02:12:00.000Z" }
		: null,
	revisions,
});
const rev = (revision, kind, answers, recordedAt = "2026-09-24T15:00:00.000Z") => ({
	revision,
	kind,
	answers,
	note: null,
	recordedAt,
});
const page = (weeks) => ({ zone: "America/Chicago", revision: "3", page: 1, pageCount: 1, weeks });

test("INV-privacy: Evry is off only where a plant Owner or Admin has their private check-in open", () => {
	const owner = { context: "plant", role: "owner" };
	const admin = { context: "plant", role: "admin" };
	assert.equal(evryOff("/me/check-in", owner), true);
	assert.equal(evryOff("/me/check-in/anything", admin), true);
	assert.equal(evryOff("/me/check-inbox", owner), false);
	assert.equal(evryOff("/intelligence", owner), false);
	assert.equal(evryOff("/people", owner), false);
	assert.equal(evryOff("/me/check-in", { context: "organization", role: "owner" }), false);
	assert.equal(evryOff("/me/check-in", { context: "plant", role: "member" }), false);
	assert.equal(evryOff("/me/check-in", { context: "account" }), false);
	assert.equal(evryOff("/me/check-in", null), false);
});

test("INV-checkin: the strip shows a save at once, then the confirmed week; a refusal is explained", () => {
	const open = week(2, "2026-10-12", null, [], true),
		past = week(1, "2026-10-05", STEADY, [rev(1, "save", STEADY)]);
	const before = page([open, past]);
	const optimistic = withAnswer(before, open, STRAINED, "  ", "2026-10-13T15:00:00.000Z");
	assert.deepEqual(optimistic.weeks[0].answer.answers, STRAINED);
	assert.equal(optimistic.weeks[0].answer.answeredAt, "2026-10-13T15:00:00.000Z");
	assert.equal(optimistic.weeks[0].answer.note, null);
	assert.deepEqual(optimistic.weeks[1], past);
	assert.equal(before.weeks[0].answer, null);
	const confirmed = { ...open, id: "00000000-0000-4000-8000-000000000002", answer: optimistic.weeks[0].answer };
	const after = withResult(optimistic, { outcome: "saved", revision: "4", week: confirmed });
	assert.deepEqual(after, { ...optimistic, revision: "4", weeks: [confirmed, past] });
	assert.match(refusalText({ code: "revision_conflict" }), /another window/);
	assert.match(refusalText(null), /could not be reached/);
});

test("INV-checkin: the form needs all four answers and keeps a saved week's answers", () => {
	assert.deepEqual(missingAreas({ answers: { spiritual: "steady" }, note: "" }), ["family", "financial", "pace"]);
	assert.equal(complete({ answers: STEADY, note: "" }), true);
	assert.deepEqual(draftOf(week(1, "2026-10-05", STRAINED)), { answers: STRAINED, note: "" });
	assert.deepEqual(draftOf(week(1, "2026-10-05", null)), { answers: {}, note: "" });
});

test("INV-checkin: a corrected week says when and what changed; this week and skipped weeks say so", () => {
	const corrected = week(1, "2026-09-21", STEADY, [rev(1, "save", STRAINED), rev(2, "correction", STEADY)]);
	assert.deepEqual(weekNote(corrected, "America/Chicago"), {
		text: "Corrected Sep 24 · Pace was Strained",
		tone: "amber",
	});
	assert.deepEqual(weekNote(week(2, "2026-09-28", null), "America/Chicago"), { text: "Skipped", tone: "plain" });
	assert.deepEqual(weekNote(week(3, "2026-10-05", null, [], true), "America/Chicago"), {
		text: "this week",
		tone: "plain",
	});
	assert.equal(weekNote(week(1, "2026-09-21", STEADY, [rev(1, "save", STEADY)]), "America/Chicago"), null);
});

const STRUGGLING_PACE = { ...STEADY, pace: "struggling" };
const SPIRIT_STRAINED = { ...STRUGGLING_PACE, spiritual: "strained" };
const twiceCorrected = () => {
	const revisions = [
		rev(1, "save", STRAINED, "2026-11-26T01:00:00.000Z"),
		rev(2, "correction", STRUGGLING_PACE, "2026-12-03T22:10:00.000Z"),
		rev(3, "correction", SPIRIT_STRAINED, "2026-12-05T00:57:00.000Z"),
	];
	const w = week(1, "2026-11-23", SPIRIT_STRAINED, revisions);
	return { ...w, answer: { ...w.answer, answeredAt: "2026-12-05T00:57:00.000Z" } };
};

test("C-PI-PI-040: a week corrected twice lists its save and both corrections, oldest first, with who, when and what changed", () => {
	assert.deepEqual(historyOf(twiceCorrected(), "America/Chicago"), [
		{ revision: 1, title: "Saved", who: "You", when: "Nov 25, 7:00 PM CT", changes: [] },
		{
			revision: 2,
			title: "Correction",
			who: "You",
			when: "Dec 3, 4:10 PM CT",
			changes: ["Pace: Strained → Struggling"],
		},
		{
			revision: 3,
			title: "Correction",
			who: "You",
			when: "Dec 4, 6:57 PM CT",
			changes: ["Spiritual: Steady → Strained"],
		},
	]);
	const noteOnly = week(1, "2026-11-23", STRAINED, [
		rev(1, "save", STRAINED, "2026-11-26T01:00:00.000Z"),
		{ ...rev(2, "correction", STRAINED, "2026-12-03T22:10:00.000Z"), note: "Tired." },
	]);
	assert.deepEqual(historyOf(noteOnly, "America/Chicago")[1].changes, ["Note changed"]);
	const resaved = week(1, "2026-11-23", STEADY, [
		rev(1, "save", STEADY, "2026-11-24T01:00:00.000Z"),
		rev(2, "save", STRAINED, "2026-11-26T01:00:00.000Z"),
		rev(3, "correction", STEADY, "2026-12-03T22:10:00.000Z"),
	]);
	assert.deepEqual(
		historyOf(resaved, "America/Chicago").map((e) => [e.revision, e.title, e.changes]),
		[
			[2, "Saved", []],
			[3, "Correction", ["Pace: Strained → Steady"]],
		],
	);
});

test("C-PI-PI-040: a corrected week's Saved time is its last save, not a correction; an uncorrected week keeps its own", () => {
	assert.equal(savedTime(twiceCorrected()), "2026-11-26T01:00:00.000Z");
	const plain = week(1, "2026-11-23", STEADY, [rev(1, "save", STEADY, "2026-11-26T01:00:00.000Z")]);
	assert.equal(savedTime(plain), "2026-10-06T02:12:00.000Z");
	assert.deepEqual(historyOf(plain, "America/Chicago"), []);
	assert.equal(weekNote(plain, "America/Chicago"), null);
	assert.equal(savedTime(week(2, "2026-11-30", null, [], true)), null);
});

test("C-PI-PI-040: a row corrected more than once says how many times and when last; one correction names what changed", () => {
	assert.deepEqual(weekNote(twiceCorrected(), "America/Chicago"), {
		text: "Corrected 2 times · last Dec 4",
		tone: "amber",
	});
	const once = week(1, "2026-11-23", STRUGGLING_PACE, twiceCorrected().revisions.slice(0, 2));
	assert.deepEqual(weekNote(once, "America/Chicago"), { text: "Corrected Dec 3 · Pace was Strained", tone: "amber" });
});

test("BUG-58bc5acb8: the button saves an unsaved week, changes a saved one and corrects an earlier one", () => {
	const open = week(2, "2026-10-12", null, [], true);
	assert.equal(submitLabel(open, false), "Save check-in");
	const optimistic = withAnswer(page([open]), open, STEADY, "", "2026-10-13T15:00:00.000Z").weeks[0];
	assert.equal(submitLabel(optimistic, false), "Save check-in");
	const saved = week(2, "2026-10-12", STEADY, [rev(1, "save", STEADY)], true);
	assert.equal(submitLabel(saved, false), "Save changes");
	const past = week(1, "2026-10-05", STEADY, [rev(1, "save", STEADY)]);
	assert.equal(submitLabel(past, true), "Save correction");
	assert.equal(submitLabel(week(1, "2026-10-05", null), true), "Save correction");
});

test("BUG-58bc5acb8: weekStartIn is the Monday of the week that holds the instant in the chosen zone", () => {
	assert.equal(weekStartIn("2026-11-09T05:30:00.000Z", "America/Chicago"), "2026-11-02");
	assert.equal(weekStartIn("2026-11-09T05:30:00.000Z", "UTC"), "2026-11-09");
	assert.equal(weekStartIn("2026-11-09T05:30:00.000Z", "Asia/Tokyo"), "2026-11-09");
	assert.equal(weekStartIn("2026-11-09T06:00:00.000Z", "America/Chicago"), "2026-11-09");
	assert.equal(weekStartIn("2026-11-09T05:59:59.999Z", "America/Chicago"), "2026-11-02");
	assert.equal(weekStartIn("2027-01-01T12:00:00.000Z", "Europe/London"), "2026-12-28");
});

const STRUGGLING = { ...STEADY, pace: "struggling" };
test("AC:PI-CARE-002 three adjacent hard weeks in one area show the support question; a Steady or missing week breaks it; an ended run is dated, never current", () => {
	const weeks = (...answers) =>
		answers.map((a, i) =>
			week(answers.length - i, ["2026-10-26", "2026-10-19", "2026-10-12", "2026-10-05"][i], a, [], i === 0),
		);
	const current = supportNote(weeks(STRAINED, STRUGGLING, STRAINED, STEADY));
	assert.deepEqual(current, {
		current: true,
		title: "Would it help to talk with someone you trust?",
		body: "Your own check-ins show Strained or Struggling for Pace three weeks or more in a row, through the week of Oct 26. Only you see this.",
	});
	assert.equal(supportNote(weeks(STRAINED, STEADY, STRAINED, STRAINED)), null);
	assert.equal(supportNote(weeks(STRAINED, null, STRAINED, STRAINED)), null);
	const ended = supportNote(weeks(STEADY, STRAINED, STRAINED, STRAINED));
	assert.deepEqual(
		[ended.current, ended.body],
		[false, "Your check-ins had three or more Strained or Struggling weeks in a row, ending the week of Oct 19."],
	);
	assert.doesNotMatch(ended.title, /talk with someone/);
});

const grep = (pattern) =>
	spawnSync("git", ["grep", "-lE", pattern, "--", "apps", "packages"], {
		cwd: fileURLToPath(new URL("../../..", import.meta.url)),
		encoding: "utf8",
	})
		.stdout.trim()
		.split("\n");
test("INV-privacy: the support question is read only on the author's own check-in page, never by Plant Intelligence, Evry or an organization view", () => {
	assert.deepEqual(grep(String.raw`supportOf|readTrends|supportNote`), [
		"apps/web/src/features/intelligence/CheckInScreen.tsx",
		"apps/web/src/features/intelligence/model.ts",
		"apps/web/src/features/intelligence/server.ts",
		"packages/contracts/src/intelligence/index.ts",
		"packages/domain/src/intelligence/care.ts",
	]);
	assert.deepEqual(grep("createPrivateCare"), [
		"apps/web/src/features/intelligence/server.ts",
		"packages/domain/src/intelligence/care.ts",
		"packages/domain/src/intelligence/index.ts",
	]);
});
