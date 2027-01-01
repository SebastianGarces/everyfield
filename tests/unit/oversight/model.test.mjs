import "../runs-in/react-server.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { totals } from "../../../apps/web/src/features/oversight/report.ts";
import { meetingCounts } from "../../../packages/contracts/src/oversight/index.ts";
import {
	attendanceText,
	directoryView,
	directorySummary,
	prepareDirectory,
	chosenText,
	HOME_HEADING,
	intelligenceWords,
	launchLabel,
	leadLabel,
	linkedLabel,
	locality,
	pathText,
	phaseLabel,
	plantsByLens,
	provenanceLabel,
	sharedCount,
	VIEWS,
} from "../../../apps/web/src/features/oversight/model.ts";

test("a milestone-path row is labelled Milestone with its progress, never read as a Launch Sunday date", () => {
	assert.deepEqual(pathText({ kind: "launch_sunday", date: "2026-11-08" }), {
		label: "Launch Sunday",
		value: "Nov 8, 2026",
		detail: null,
		set: true,
	});
	assert.equal(pathText({ kind: "launch_sunday", date: null }).value, "Not set");
	const milestone = (progress, chosenBy = "Hill Country Network") => ({
		kind: "milestone",
		name: "Constituted as a church",
		chosenBy,
		progress,
	});
	assert.deepEqual(pathText(milestone({ status: "reached", date: "2026-10-11" })), {
		label: "Milestone",
		value: "Constituted as a church",
		detail: "Reached Oct 11, 2026",
		set: true,
	});
	assert.equal(pathText(milestone({ status: "not_reached" })).detail, "Not reached yet");
	assert.equal(pathText(milestone({ status: "withdrawn" })).detail, "No longer offered");
	assert.equal(pathText(milestone({ status: "withheld" })).detail, null);

	assert.equal(chosenText(milestone({ status: "not_reached" }), "Harvest Point"), "chosen by Hill Country Network");
	assert.equal(
		chosenText(milestone({ status: "reached", date: "2026-10-11" }, null), "Harvest Point"),
		"chosen by another organization Harvest Point is linked with",
	);
});

test("INV-attendance: totals cover known observations and the latest count distinguishes zero from unknown", () => {
	const line = (...attended) => {
		const known = attended.filter((n) => n !== null);
		return attendanceText(
			meetingCounts.parse({
				meetings: attended.map((n, i) => ({ date: `2026-09-0${i + 1}`, attended: n })),
				averageDaysBetween: attended.length > 1 ? 1 : null,
				attendedTotal: known.length ? known.reduce((sum, n) => sum + n, 0) : null,
			}),
		);
	};
	assert.equal(line(1, 2, 3, 1, 2, 3), "Attendance at the last 6 meetings · 12 in total · latest 3");
	assert.equal(line(0, 0), "Attendance at the last 2 meetings · 0 in total · latest 0");
	assert.equal(line(14, 0), "Attendance at the last 2 meetings · 14 in total · latest 0");
	assert.equal(line(4), "Attendance at the last 1 meeting · 4 in total · latest 4");
	assert.equal(line(1200, 34), "Attendance at the last 2 meetings · 1,234 in total · latest 34");
	assert.equal(line(3, 2, null), "Attendance at 2 of the last 3 meetings · 5 in total · latest Unknown");
	assert.equal(line(0, null), "Attendance at 1 of the last 2 meetings · 0 in total · latest Unknown");
	assert.equal(line(null, null, null), "Attendance at the last 3 meetings · Unknown · latest Unknown");
	assert.equal(line(null), "Attendance at the last meeting · Unknown · latest Unknown");
});

test("a meetings total that disagrees with its meetings is refused", () => {
	const counts = (attendedTotal, ...attended) => ({
		meetings: attended.map((n) => ({ date: "2026-09-01", attended: n })),
		averageDaysBetween: null,
		attendedTotal,
	});
	assert.equal(meetingCounts.safeParse(counts(0, null)).success, false);
	assert.equal(meetingCounts.safeParse(counts(null, 0)).success, false);
	assert.equal(meetingCounts.safeParse(counts(3, 2, null)).success, false);
	assert.equal(meetingCounts.safeParse(counts(2, 2, null)).success, true);
});

test("AC:ORG55-004 a plant with no lead planter says so and never falls back to another name", () => {
	assert.equal(leadLabel({ leadPlanter: "Marcus Hill" }), "Marcus Hill");
	assert.equal(leadLabel({ leadPlanter: null }), "No lead planter named");
});

test("AC:TARGET-IDN-023 how a plant is linked, its locality, phase and Launch Sunday", () => {
	assert.equal(provenanceLabel({ provenance: { kind: "direct" } }), "Directly");
	const through = { provenance: { kind: "through", sendingChurches: ["Grace Austin"] } };
	assert.equal(provenanceLabel(through), "Through Grace Austin");
	assert.equal(linkedLabel(through), "Linked through Grace Austin");
	assert.equal(
		linkedLabel({ provenance: { kind: "direct", sendingChurches: ["Grace Austin"] } }),
		"Linked directly · Also linked through Grace Austin",
	);
	assert.equal(
		linkedLabel({ provenance: { kind: "direct", sendingChurches: ["A", "B", "C"] } }),
		"Linked directly · Also linked through A, B and C",
	);
	assert.equal(linkedLabel({ provenance: { kind: "direct" } }), "Linked directly");
	assert.equal(
		provenanceLabel({ provenance: { kind: "through", sendingChurches: ["A", "B", "C"] } }),
		"Through A, B and C",
	);
	assert.equal(locality({ city: "Round Rock", stateProvince: "TX", country: "US" }), "Round Rock, TX");
	assert.equal(locality({ city: null, stateProvince: null, country: "US" }), "US");
	assert.equal(phaseLabel(3), "3 · Training");
	assert.equal(launchLabel(null), "Not set");
	assert.equal(launchLabel("2027-03-14"), "Mar 14, 2027");
});

test("AC:TARGET-IDN-024 a sending church's home heading never says network", () => {
	assert.equal(HOME_HEADING.sending_church, "Your church plants");
	assert.doesNotMatch(HOME_HEADING.sending_church, /network/i);
});

const stringsOf = (value) => (typeof value === "string" ? [value] : Object.values(value).flatMap((v) => stringsOf(v)));

test("a sending church's Intelligence page and view switch use its own name and never say network", () => {
	const words = intelligenceWords("sending_church", "Grace Austin");
	assert.equal(words.title, "Grace Austin Intelligence");
	assert.deepEqual(words.levels, {
		region: "Region",
		state: "State",
		country: "Country",
		portfolio: "Your church plants",
	});
	assert.equal(words.notRun, "Grace Austin Intelligence hasn't run yet");
	assert.equal(words.refused, "Only Owners and Admins can refresh Grace Austin Intelligence.");
	assert.equal(words.failed, "We couldn't run Grace Austin Intelligence. Nothing was changed. Try again in a moment.");
	assert.match(
		words.howItWorks,
		/^Everyfield's rubric v1 reads only counts and dates each church plant shares with you/,
	);
	assert.match(words.howItWorks, /It never names a person, ranks or scores church plants\./);
	assert.deepEqual(
		VIEWS.sending_church.tabs.map((t) => [t.label, t.href]),
		[
			["Your church plants", "/network"],
			["Intelligence", "/network/intelligence"],
		],
	);
	for (const text of [
		...stringsOf(words),
		VIEWS.sending_church.label,
		...VIEWS.sending_church.tabs.map((t) => t.label),
	])
		assert.doesNotMatch(text, /network/i, text);
});

test("a network's Intelligence page and view switch keep their wording", () => {
	assert.deepEqual(intelligenceWords("sending_network", "Hill Country Network"), {
		title: "Network Intelligence",
		sharingNote: "Each plant decides what it shares with your network.",
		levels: { region: "Region", state: "State", country: "Country", portfolio: "Whole portfolio" },
		howItWorks:
			"Everyfield's network rubric v1 reads only counts and dates each church plant shares with you: launch dates, unfilled roles, overdue follow-ups, when its newest committed adult signed and required training, plus the concerns of its released Plant Intelligence assessment. It never names a person, ranks or scores church plants. A church plant that doesn't share counts as Not shared, never as zero.",
		notRun: "Network Intelligence hasn't run yet",
		refused: "Only Owners and Admins can refresh Network Intelligence.",
		failed: "We couldn't run Network Intelligence. Nothing was changed. Try again in a moment.",
	});
	assert.equal(VIEWS.sending_network.label, "Network views");
	assert.deepEqual(
		VIEWS.sending_network.tabs.map((t) => t.label),
		["Church plants", "Sending churches", "Network Intelligence"],
	);
});

test("AC:TARGET-IDN-023 a plant shares what it shares, empty included; not shared and unavailable never count", () => {
	const s = (status) => ({ status });
	assert.equal(
		sharedCount({
			people: s("shared"),
			meetings: s("empty"),
			tasks: s("shared"),
			ministryTeams: s("withheld"),
			wiki: s("unavailable"),
		}),
		3,
	);
});

import {
	followUpResult,
	growthResult,
	healthOf,
	nearLaunch,
	nearLaunchSentence,
	NEAR_LAUNCH_RULE,
	trainingResult,
} from "../../../packages/contracts/src/oversight/index.ts";
import { gapText, resultLabels } from "../../../apps/web/src/features/oversight/model.ts";

const prep = (p) => ({ launched: false, daysToLaunch: 20, unfilledRoles: 0, outstandingTraining: 0, ...p });

test("a near Launch Sunday alone is no concern; a recorded role or training gap inside 30 days is", () => {
	assert.equal(nearLaunch(prep({ daysToLaunch: 10 })), "clear");
	assert.equal(nearLaunch(prep({ daysToLaunch: 30, unfilledRoles: 1 })), "gap");
	assert.equal(nearLaunch(prep({ daysToLaunch: 0, outstandingTraining: 2 })), "gap");
	assert.equal(nearLaunch(prep({ daysToLaunch: 31, unfilledRoles: 1 })), "clear");
	assert.equal(nearLaunch(prep({ daysToLaunch: -1, unfilledRoles: 1 })), "clear");
	assert.equal(nearLaunch(prep({ launched: true, daysToLaunch: null, unfilledRoles: 3 })), "clear");
	assert.equal(nearLaunch(prep({ daysToLaunch: null })), "unknown");
	assert.equal(nearLaunch(prep({ unfilledRoles: null })), "unknown");
	assert.equal(nearLaunch(prep({ outstandingTraining: null })), "unknown");
	assert.equal(nearLaunch(prep({ unfilledRoles: null, outstandingTraining: 1 })), "gap");
});

test("not sharing findings is Limited visibility, and silence is never On track", () => {
	assert.equal(healthOf(false, prep({ unfilledRoles: 1 })), "limited_visibility");
	assert.equal(healthOf(true, prep({ unfilledRoles: 1 })), "launch_readiness");
	assert.equal(healthOf(true, prep({})), "not_assessed");
	assert.equal(healthOf(true, prep({ daysToLaunch: null })), "not_assessed");
});

test("Watch and On track come only from a released assessment; a concern the organization may not see is Limited visibility", () => {
	assert.equal(healthOf(true, prep({}), { concerns: 1, withheld: false }), "watch");
	assert.equal(healthOf(true, prep({}), { concerns: 0, withheld: false }), "on_track");
	assert.equal(healthOf(true, prep({}), { concerns: 0, withheld: true }), "limited_visibility");
	assert.equal(healthOf(true, prep({}), null), "not_assessed");
	assert.equal(healthOf(false, prep({}), { concerns: 0, withheld: false }), "limited_visibility");
	assert.equal(
		healthOf(true, prep({ daysToLaunch: 10, unfilledRoles: 1 }), { concerns: 0, withheld: false }),
		"launch_readiness",
	);
});

test("the pattern uses the rubric's NIR-03 wording, and a Not shared row says nothing else", () => {
	assert.equal(
		nearLaunchSentence(2),
		"2 plants within 30 calendar days of an uncompleted launch have a recorded assignment or required-training gap.",
	);
	assert.match(NEAR_LAUNCH_RULE.nextStep, /^Coordinate a bounded preparation support conversation/);
	assert.deepEqual(resultLabels({ status: "not_shared", plantId: "x", name: "Mueller" }), [
		{ label: "Not shared", status: "unknown" },
	]);
	const results = { "NIR-03": "unknown", "NIR-04": "clear", "NIR-05": "stalled", "NIR-06": "gap" };
	assert.deepEqual(
		resultLabels({ status: "shared", plantId: "x", name: "A", results }).map((l) => l.label),
		["Launch unknown", "No overdue follow-ups", "Growth stalled", "Training outstanding"],
	);
	assert.equal(
		gapText(prep({ unfilledRoles: 1, outstandingTraining: 2 })),
		"1 required role unfilled and 2 required trainings not done",
	);
	assert.equal(gapText(prep({})), null);
});

const counts = (c) => ({
	overdueFollowUps: null,
	unownedFollowUps: null,
	growthDays: null,
	requiredTraining: null,
	outstandingTraining: null,
	...c,
});
test("follow-up, growth and training results keep zero, the 21 and 28 day lines and Unknown apart", () => {
	assert.equal(followUpResult(counts({ overdueFollowUps: 0, unownedFollowUps: 0 })), "clear");
	assert.equal(followUpResult(counts({ overdueFollowUps: 2, unownedFollowUps: 1 })), "gap");
	assert.equal(followUpResult(counts({})), "unknown");
	assert.deepEqual(
		[20, 21, 27, 28, 35, null].map((growthDays) => growthResult(counts({ growthDays }))),
		["clear", "slowed", "slowed", "stalled", "stalled", "unknown"],
	);
	assert.equal(trainingResult(counts({ requiredTraining: 3, outstandingTraining: 2 })), "gap");
	assert.equal(trainingResult(counts({ requiredTraining: 3, outstandingTraining: 0 })), "clear");
	assert.equal(trainingResult(counts({ outstandingTraining: 0 })), "unknown");
	assert.equal(trainingResult(counts({ requiredTraining: 3 })), "unknown");
});

test("INV-oversight: a lens lists each sharing plant with a matching released concern once", () => {
	const plant = (plantId, ...lenses) => ({
		plantId,
		name: "Community",
		status: "shared",
		assessment: { status: "released", phase: 2, concerns: lenses.map((lens) => ({ lens })) },
	});
	const groups = plantsByLens([
		plant("a", "leadership", "leadership", "training"),
		plant("b", "leadership"),
		plant("c", null),
		plant("d"),
		{ plantId: "e", status: "not_shared" },
		{ plantId: "f", status: "shared", assessment: { status: "withheld" } },
		{ plantId: "g", status: "shared", assessment: { status: "not_assessed" } },
	]);
	assert.deepEqual(
		[...groups].map(([name, plants]) => [name, plants.map((p) => p.plantId)]),
		[
			["Emerging Leadership", ["a", "b"]],
			["Comprehensive Training", ["a"]],
			["Launch progress", ["c"]],
		],
	);
});

test("directory counts only dated launches from today until the anniversary and distinguishes attention from limited visibility", () => {
	const row = (name, date, health, stateProvince) => ({
		name,
		path: { kind: "launch_sunday", date },
		health,
		stateProvince,
	});
	const rows = [
		row("Past", "2026-11-30", "limited_visibility", "TX"),
		row("Later", "2027-11-30", "watch", "TX"),
		row("Next year", "2027-12-01", "not_assessed", "OK"),
		row("Today", "2026-12-01", "launch_readiness", null),
		row("Undated", null, "on_track", null),
		{ path: { kind: "milestone", progress: { date: "2026-12-03" } } },
	];
	assert.deepEqual(directorySummary(rows, "2026-12-01"), {
		states: 2,
		launching: 2,
		attention: 2,
		next: { name: "Today", date: "2026-12-01" },
	});
	assert.equal(directorySummary(rows.slice(4), "2026-12-01").next, undefined);
});

test("INV-directory: the launch caption, row order and count scopes survive area and search filters", () => {
	const plant = (plantId, name, city, date, status) => ({
		plantId,
		name,
		city,
		region: city === "Dallas" ? null : { title: "Central" },
		path: { kind: "launch_sunday", date },
		assessment: status === "released" ? { status, concernCount: 0 } : { status },
	});
	const plants = [
		plant("b", "Grace", "Dallas", "2027-03-07", "not_assessed"),
		plant("f", "Hope", "Kyle", null, "withheld"),
		plant("d", "Zion", "Austin", "2027-01-03", "released"),
		plant("e", "Hope", "Dallas", null, "not_assessed"),
		plant("a", "Grace", "Austin", "2027-03-07", "withheld"),
		plant("c", "Bethany", "Kyle", "2027-03-07", "not_assessed"),
		plant("g", "Anthem", "Austin", null, "withheld"),
	];
	const caption = "In order of launch date, earliest first. Church plants without a launch date appear last.";
	for (const input of [plants, plants.toReversed()]) {
		const model = prepareDirectory(input, "2026-12-01");
		const view = (search, area) => directoryView(model, search, area);
		const ids = ({ rows }) => rows.map((p) => p.plantId);
		const full = view("", null);
		assert.equal(full.orderCaption, caption);
		assert.deepEqual(ids(full), ["d", "c", "a", "b", "g", "e", "f"]);
		assert.equal(full.all.total, 7);
		assert.deepEqual(full.all.areas, [
			["Central", 5],
			["Dallas", 2],
		]);
		assert.deepEqual(full.visible, { shared: 4, total: 7 });

		const central = view("", "Central");
		assert.equal(central.orderCaption, caption);
		assert.deepEqual(ids(central), ["d", "c", "a", "g", "f"]);
		assert.deepEqual(central.visible, { shared: 2, total: 5 });
		assert.deepEqual(central.all, full.all);
		assert.deepEqual(ids(view("  AUS ", null)), ["d", "a", "g"]);
		assert.deepEqual(ids(view("grace", null)), ["a", "b"]);
		assert.deepEqual(ids(view("grace", "Central")), ["a"]);
		assert.deepEqual(ids(view("kyle", "Dallas")), []);
		assert.deepEqual(view("", null), full);
	}
});

test("INV-oversight: run groups intersect current sharing, phases and scheduled launch months by plant", () => {
	const plant = (plantId, phase, date, sections) => ({
		plantId,
		phase,
		path: { kind: "launch_sunday", date },
		sections,
	});
	const data = totals(
		{
			rows: [
				{ plantId: "a", status: "shared" },
				{ plantId: "b", status: "not_shared" },
				{ plantId: "c", status: "shared" },
			],
		},
		{
			month: "2026-12",
			plants: [
				plant("a", 0, "2027-01-01", ["tasks"]),
				plant("b", 6, null, ["people"]),
				plant("c", 6, "2027-01-31", ["tasks", "wiki"]),
				plant("elsewhere", 2, "2027-01-01", ["wiki"]),
			],
		},
	);
	assert.deepEqual(
		data.shared.map((r) => r.plantId),
		["a", "c"],
	);
	assert.deepEqual(
		data.phases.map((p) => p.count),
		[1, 0, 0, 0, 0, 0, 2],
	);
	assert.deepEqual(
		data.months.filter((m) => m.count).map((m) => [m.month, m.count]),
		[["2027-01", 2]],
	);
	assert.equal(data.coverage("tasks"), 2);
	assert.equal(data.coverage("people"), 1);
	assert.equal(data.coverage("wiki"), 1);
	assert.equal(data.coverage("meetings"), 0);
});
