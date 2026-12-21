import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { oversightViewers } from "../../support/oversight-viewers.mts";
import { currentActorResult } from "../../../packages/contracts/src/access/results.ts";
import { sessionId } from "../../../packages/contracts/src/common/values.ts";
import { safeReturn } from "../../../packages/contracts/src/identity/navigation.ts";
import { mock, test } from "node:test";
import { LENSES } from "../../../packages/contracts/src/intelligence/views.ts";
import {
	citationOf,
	intelligencePattern,
	intelligenceView,
	LEVELS,
	patternText,
	PERSON_STAGES,
	plantDirectory,
	plantView,
	RULE_IDS,
	type IntelligencePattern,
	type Level,
	type PlantDirectoryRow,
} from "../../../packages/contracts/src/oversight/index.ts";
import { HEALTH, LAUNCH_STATE } from "../../../apps/web/src/features/oversight/model.ts";
import { mount } from "../evry/fake-dom.mts";

const at = (path: string) => new URL(`../../../apps/web/src/${path}`, import.meta.url).href;
const ID = "11111111-1111-4111-8111-111111111111";
const CHURCH = "Grace Austin";
const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
mock.module(web.resolve("server-only"), { namedExports: {} });
const { RequestActor } = await import("../../../packages/domain/src/access/session.ts");
const { organizationSeatContext } = await import("../../../packages/domain/src/access/organization-seat.ts");
function authority(owner: object, role: string, accountId = randomUUID()) {
	const context =
		role === "account"
			? { kind: "account", owner: { kind: "account", id: accountId } }
			: { kind: "seat", owner, role, seatId: randomUUID(), revision: "1" };
	const actor = currentActorResult.parse({ status: "active", accountId, context });
	assert.equal(actor.status, "active");
	return RequestActor.of(sessionId.parse(randomUUID()), actor);
}
const church = authority({ kind: "organization", organizationKind: "sending_church", id: ID }, "owner");
let signedIn: typeof church | null = null;
let visitor = false;
let loaded: unknown = { status: "lost" };
const load = async () => loaded;
const directoryLoad = mock.fn(load);
const detailLoad = mock.fn(load);
type Action = { status: "refused" } | { status: "lost" } | { status: "ok"; view: unknown } | Error;
let refreshed: Action = { status: "lost" };
let rated: Action = { status: "lost" };
const answer = (action: () => Action) => async () => {
	const reply = action();
	if (reply instanceof Error) throw reply;
	return reply;
};
mock.module(at("server/request-context.ts"), {
	namedExports: {
		getViewer: async () => ({ status: visitor ? "unauthenticated" : "active", authority: signedIn }),
		seatOf: () => null,
		organizationSeat: async () => {
			const seat = signedIn && organizationSeatContext(signedIn);
			return seat && { authority: signedIn, organization: seat.owner, role: seat.role };
		},
	},
});
mock.module(at("features/oversight/server.ts"), {
	namedExports: {
		loadDirectory: directoryLoad,
		loadIntelligence: load,
		loadPlant: detailLoad,
		loadRoster: load,
		loadSendingChurch: load,
		churchSettingsLink: () => "https://everyfield.example/settings/church",
	},
});
mock.module(at("features/oversight/actions.ts"), {
	namedExports: { refreshIntelligence: answer(() => refreshed), ratePattern: answer(() => rated) },
});
const routes = await import("../../../apps/web/src/features/oversight/routes.tsx");
const { IntelligenceScreen } = await import("../../../apps/web/src/features/oversight/screens.tsx");
const { default: Missing } = await import("../../../apps/web/src/app/(product)/(frame)/not-found.tsx");
const { default: Failed } = await import("../../../apps/web/src/app/(product)/(frame)/error.tsx");

const BARE_PLANT = /(?<!\bchurch )\bplants?\b(?! Intelligence)/i;
let rubric: string[] = [];
const says = (lines: readonly string[], where: string) => {
	assert.ok(lines.length > 0, `${where} shows nothing`);
	for (const line of lines) assert.doesNotMatch(line, /network/i, where);
	for (const line of lines.filter((l) => !rubric.some((words) => l.includes(words))))
		assert.doesNotMatch(line, BARE_PLANT, `${where} says church plant: ${line}`);
};
async function seen(element: unknown) {
	const page = await mount(() => element, {});
	const lines = page.lines();
	await page.unmount();
	return lines;
}
const params = Promise.resolve({ plantId: ID });
const searched = (shownLevel: Level = "portfolio") => ({ searchParams: Promise.resolve({ level: shownLevel }) });

const plantNumber = (n: number) =>
	`33333333-3333-4333-8333-${String(n).padStart(12, "0")}` as PlantDirectoryRow["plantId"];
const row = (over: Partial<PlantDirectoryRow> = {}): PlantDirectoryRow => ({
	plantId: plantNumber(0),
	name: "Harvest Point",
	city: "Round Rock",
	stateProvince: "TX",
	country: "US",
	phase: 3,
	path: { kind: "launch_sunday", date: "2027-03-14" as never },
	provenance: { kind: "direct" },
	leadPlanter: "Marcus Hill",
	region: { code: "12420", title: "Austin", type: "metro" },
	health: "watch",
	...over,
});
const milestone = (progress: object, chosenBy: string | null = null) =>
	({ kind: "milestone", name: "Constituted", chosenBy, progress }) as PlantDirectoryRow["path"];
const rows = [
	...(Object.keys(HEALTH) as PlantDirectoryRow["health"][]).map((health) => row({ health })),
	row({ leadPlanter: null, city: null, stateProvince: null, country: null, region: null }),
	row({ provenance: { kind: "through", sendingChurches: ["A", "B", "C"] } }),
	row({ path: { kind: "launch_sunday", date: null } }),
	...[
		{ status: "withheld" },
		{ status: "not_reached" },
		{ status: "withdrawn" },
		{ status: "reached", date: "2026-10-11" },
	].flatMap((progress) => [row({ path: milestone(progress) }), row({ path: milestone(progress, CHURCH) })]),
].map((plant, n) => ({ ...plant, plantId: plantNumber(n) }));

const SHARED = {
	people: { total: 7, byStage: Object.fromEntries(PERSON_STAGES.map((s) => [s, 1])) },
	tasks: { open: 2, overdue: 1 },
	meetings: {
		meetings: [
			{ date: "2026-10-11", attended: 12 },
			{ date: "2026-10-18", attended: null },
		],
		averageDaysBetween: 7,
		attendedTotal: 12,
	},
	ministryTeams: { teams: 2, roles: 4, rolesFilled: 3, trainingAssigned: 2, trainingComplete: 1 },
	wiki: { finished: 3, inProgress: 1 },
};
const sections = (status: string) =>
	Object.fromEntries(
		Object.entries(SHARED).map(([key, counts]) => [key, status === "shared" ? { status, counts } : { status }]),
	);
const launched = (state: string, over: object = {}) => ({
	status: "shared",
	state,
	plannedDate: "2026-11-22",
	milestones: { completed: 1, total: 3 },
	outcome: null,
	preparation: { launched: false, daysToLaunch: 10, unfilledRoles: 1, outstandingTraining: 2 },
	...over,
});
const concern = (ordinal: number, lens: string | null, severity: string) => ({
	id: `${ID}:${ordinal}`,
	ordinal,
	severity,
	lens,
	evidence: [],
});
const released = (concerns: object[], withheld: number) => ({
	status: "released",
	runId: ID,
	asOf: "2026-11-01T00:00:00.000Z",
	phase: 3,
	concerns,
	strengths: [],
	withheld,
});
const raised = [
	...LENSES.map((lens, n) => concern(n, lens.key, n % 2 ? "high" : "medium")),
	concern(LENSES.length, null, "high"),
];
const GUIDED = {
	phases: [
		{ phase: 0, name: "Discovery", done: 3, open: 1 },
		{ phase: 1, name: "Core Group Development", done: 2, open: 2 },
	],
	launchMilestones: { completed: 3, total: 9 },
	organization: { added: 3, finished: 2 },
};
const guided = (over: object = {}) => ({ status: "shared", counts: { ...GUIDED, ...over } });
const view = (over: object) =>
	plantView.parse({
		plant: row(),
		timeZone: "America/Chicago",
		organizationName: CHURCH,
		sections: sections("shared"),
		guidedSteps: guided(),
		launch: launched("scheduled"),
		summary: { version: 1, body: "We launched.", publishedAt: "2026-11-01T00:00:00.000Z" },
		assessment: released(raised, 2),
		...over,
	});
const PLANTS = [
	...rows.map((plant) => view({ plant })),
	...["withheld", "empty", "shared", "unavailable"].map((status) =>
		view({ sections: sections(status), summary: null }),
	),
	...Object.keys(LAUNCH_STATE).map((state) => view({ launch: launched(state) })),
	view({ launch: { status: "withheld" }, assessment: { status: "withheld" } }),
	view({ assessment: { status: "not_assessed" } }),
	...["withheld", "empty", "unavailable"].map((status) => view({ guidedSteps: { status } })),
	view({ guidedSteps: null }),
	view({ guidedSteps: guided({ phases: [] }) }),
	view({ guidedSteps: guided({ launchMilestones: null, organization: null }) }),
	view({ assessment: released([], 0) }),
	...[0, 1, 9].map((daysToLaunch) =>
		view({
			plant: row({ health: "launch_readiness" }),
			launch: launched("scheduled", {
				preparation: { launched: false, daysToLaunch, unfilledRoles: 1, outstandingTraining: 2 },
			}),
		}),
	),
	view({
		launch: launched("completed", { outcome: { actualDate: "2026-11-08", attendance: 120, decisions: null } }),
	}),
];

const base = {
	support: 2,
	observed: 3,
	plants: [{ plantId: ID, name: "Harvest Point" }],
	rating: null,
};
const PATTERNS: IntelligencePattern[] = [
	...LENSES.map((lens) => ({ rule: "NIR-01", theme: "shared_concern", lens: lens.key })),
	{ rule: "NIR-03", theme: "near_launch" },
	{ rule: "NIR-04", theme: "overdue_followup", overdue: 4, unowned: { support: 2, overdue: 2 } },
	{ rule: "NIR-05", theme: "slowed", asOf: "2026-11-01" },
	{ rule: "NIR-05", theme: "stalled", asOf: "2026-11-01" },
	{ rule: "NIR-06", theme: "required_training", outstanding: 3, applicable: 5, complete: 2 },
].map((p, n) => intelligencePattern.parse({ ...base, ...p, key: `p${n}`, citation: citationOf(p.rule as "NIR-01") }));
rubric = PATTERNS.flatMap((p) => [patternText(p).lines[0]!, patternText(p).nextStep]);
const RESULTS = [
	["gap", "gap", "slowed", "gap"],
	["clear", "clear", "stalled", "clear"],
	["unknown", "unknown", "unknown", "unknown"],
];
const findings = [
	{ status: "not_shared", plantId: ID, name: "Mueller" },
	...RESULTS.map((results) => ({
		status: "shared",
		plantId: ID,
		name: "Harvest Point",
		health: "watch",
		assessment: released(raised, 0),
		results: Object.fromEntries(RULE_IDS.map((id, n) => [id, results[n]])),
	})),
].map((finding, n) => ({ ...finding, plantId: plantNumber(n) }));
const run = { runId: ID, ranAt: "2026-11-01T00:00:00.000Z" };
const intelligence = (shownLevel: Level, over: object = {}) => ({
	month: "2026-11",
	plants: [],
	...intelligenceView.parse({
		status: "ready",
		organizationName: CHURCH,
		timeZone: "America/Chicago",
		level: shownLevel,
		run,
		history: [run, { ...run, runId: "22222222-2222-4222-8222-222222222222" }],
		groups: [
			{ key: "portfolio", label: "portfolio", rows: findings, patterns: PATTERNS, placement: "placed" },
			{ key: "r1", label: "Austin", rows: findings, patterns: [], placement: "placed" },
			{ key: "r2", label: "No place", rows: findings, patterns: [], placement: "missing" },
		],
		geographyReleases: [{ key: "g", credit: "US Census Bureau" }],
		canRefresh: true,
		...over,
	}),
});
const VIEWS = LEVELS.flatMap((l) => [
	intelligence(l),
	intelligence(l, { canRefresh: false }),
	intelligence(l, { groups: [] }),
	intelligence(l, { run: null, history: [], groups: [] }),
	intelligence(l, { run: null, history: [], groups: [], canRefresh: false }),
]);

for (const kind of ["sending_network", "sending_church"] as const) {
	const network = kind === "sending_network";
	const caption = network ? "Church plants" : "Your church plants";
	const viewer = authority({ kind: "organization", organizationKind: kind, id: ID }, "owner");

	test(`${kind} names the Directory region in both states and shows its badge consistently on Intelligence`, async () => {
		signedIn = viewer;
		const plant = { ...row(), people: { status: "empty" }, assessment: { status: "withheld" } };
		for (const plants of [[], [plant]]) {
			loaded = { status: "ok", value: plantDirectory.parse({ organizationName: CHURCH, plants }) };
			const element = await routes.NetworkPage();
			const page = await mount(() => element, {});
			assert.equal(page.byTag("H1")[0]?.textContent, CHURCH);
			assert.equal(page.lines().includes("Network view"), network);
			const section = page.byTag("SECTION").find((s) => s.getAttribute("aria-labelledby") === "plants-title");
			assert.ok(section);
			const titles = page.all().filter((node) => node.getAttribute("id") === "plants-title");
			assert.deepEqual(
				titles.map((node) => [node.tagName, node.textContent]),
				[["H2", caption]],
			);
			assert.ok(titles[0] && section.contains(titles[0]));
			const search = page.byTag("INPUT").find((input) => input.getAttribute("aria-label") === "Search church plants");
			assert.equal(Boolean(search), plants.length > 0);
			if (plants.length) {
				assert.equal(page.byTag("UL")[0]?.getAttribute("aria-label"), caption);
				const status = section.all().find((node) => node.getAttribute("role") === "status");
				assert.equal(status?.textContent, `${caption} · 1`);
			} else {
				assert.equal(page.byTag("H3")[0]?.textContent, "No church plants are linked yet");
				assert.equal(
					page
						.byTag("A")
						.find((a) => a.textContent === "Open Connections")
						?.getAttribute("href"),
					"/settings/sharing#connections",
				);
			}
			await page.unmount();
		}
		const report = await mount(IntelligenceScreen, { view: intelligence("portfolio"), kind });
		assert.equal(report.byTag("H1")[0]?.textContent, network ? "Network Intelligence" : `${CHURCH} Intelligence`);
		assert.equal(report.lines().includes("Network view"), network);
		await report.unmount();
	});

	test(`BUG-5e83f3d2c: ${kind} directory links follow Launch Sunday, then name and plant ID, with milestones and undated plants last`, async () => {
		signedIn = viewer;
		const dated = [
			{ ...row(), plantId: plantNumber(1), name: "Zion", path: { kind: "launch_sunday", date: "2025-12-28" } },
			row({ plantId: plantNumber(2), name: "Hope" }),
			row({ plantId: plantNumber(3), name: "Hope" }),
			row({ plantId: plantNumber(4), name: "River" }),
		];
		const undated = [
			row({ plantId: plantNumber(5), name: "Cedar", path: milestone({ status: "not_reached" }) }),
			row({ plantId: plantNumber(6), name: "Cedar", path: { kind: "launch_sunday", date: null } }),
			row({ plantId: plantNumber(7), name: "Oak", path: milestone({ status: "reached", date: "2024-01-07" }) }),
		];
		for (const expected of [[...dated, ...undated], undated]) {
			const plants = expected.toReversed().map((p) => ({
				...p,
				people: { status: "empty" },
				assessment: { status: "withheld" },
			}));
			loaded = { status: "ok", value: plantDirectory.parse({ organizationName: CHURCH, plants }) };
			const element = await routes.NetworkPage();
			const page = await mount(() => element, {});
			const links = page
				.byTag("A")
				.map((a) => a.getAttribute("href"))
				.filter((href) => href?.startsWith("/network/plants/"));
			assert.deepEqual(
				links,
				expected.map((p) => `/network/plants/${p.plantId}`),
			);
			assert.ok(page.lines().some((line) => line.includes("In order of launch date, earliest first.")));
			await page.unmount();
		}
	});
}

test("one directory request loads one or many rows with the full sharing total and visible counts", async () => {
	signedIn = church;
	const plants = [
		{
			...rows[0],
			people: { status: "shared", counts: { core_group: 0 } },
			assessment: { status: "released", concernCount: 0 },
			health: "limited_visibility",
		},
		{ ...rows[1], people: { status: "empty" }, assessment: { status: "not_assessed" } },
		{ ...rows[2], people: { status: "withheld" }, assessment: { status: "withheld" } },
		{ ...rows[3], people: { status: "unavailable" }, assessment: { status: "released", concernCount: 2 } },
	];
	for (const size of [1, 4]) {
		loaded = { status: "ok", value: plantDirectory.parse({ organizationName: CHURCH, plants: plants.slice(0, size) }) };
		directoryLoad.mock.resetCalls();
		detailLoad.mock.resetCalls();
		const text = (await seen(await routes.NetworkPage())).join(" ").replace(/\s+/g, " ");
		assert.equal(directoryLoad.mock.callCount(), 1);
		assert.equal(detailLoad.mock.callCount(), 0);
		assert.match(text, size === 1 ? /1 of 1 church plant shares findings/ : /3 of 4 church plants share findings/);
		assert.match(text, /Core group ?: ?0/);
		assert.match(text, /0 visible concerns/);
		if (size === 4) {
			for (const label of [
				"Empty",
				"Not shared",
				"Unavailable",
				"2 visible concerns",
				"Findings not shared",
				"No findings released",
			])
				assert.ok(text.includes(label), label);
		}
	}
});

test("AC:TARGET-IDN-024 a sending church's plants home, plant page and Intelligence page never say network, filled or empty", async () => {
	signedIn = church;
	for (const plants of [
		[],
		rows.map((p) => ({ ...p, people: { status: "empty" }, assessment: { status: "withheld" } })),
	]) {
		loaded = { status: "ok", value: plantDirectory.parse({ organizationName: CHURCH, plants }) };
		const lines = await seen(await routes.NetworkPage());
		says(lines, `plants home with ${plants.length}`);
		assert.ok(lines.includes("Your church plants"));
	}
	for (const value of PLANTS) {
		loaded = { status: "ok", value };
		says(await seen(await routes.PlantPage({ params })), "plant page");
	}
	for (const value of VIEWS) {
		loaded = { status: "ok", value };
		const lines = await seen(await routes.IntelligencePage(searched(value.level)));
		says(lines, `Intelligence by ${value.level}`);
		assert.ok(lines.includes(`${CHURCH} Intelligence`));
	}
	for (const p of PATTERNS) {
		const text = patternText(p);
		says([text.title, ...text.lines, text.nextStep, text.evidence], p.theme);
	}
});

test("AC:TARGET-IDN-024 a sending church's refused, missing and failed oversight states and page titles never say network", async () => {
	const pages = [
		() => routes.NetworkPage(),
		() => routes.PlantPage({ params }),
		() => routes.IntelligencePage(searched()),
	];
	signedIn = null;
	for (const page of pages) says(await seen(await page()), "no organization seat");
	signedIn = church;
	says(await seen(await routes.RosterPage()), "the sending churches list");
	says(await seen(await routes.SendingChurchPage({ params: Promise.resolve({ churchId: ID }) })), "one sending church");
	loaded = { status: "lost" };
	for (const page of pages) says(await seen(await page()), "a page that did not load");
	loaded = { status: "missing" };
	for (const page of pages) await assert.rejects(page(), /NEXT_HTTP_ERROR_FALLBACK;404/);
	says(await seen(await Missing()), "a page that is missing");
	const failed = await mount(Failed, { error: new Error("x"), unstable_retry() {} });
	says(failed.lines(), "a page that failed");
	await failed.unmount();

	const titles: { title?: unknown }[] = [
		routes.networkMetadata,
		routes.plantMetadata,
		routes.rosterMetadata,
		routes.sendingChurchMetadata,
	];
	for (const seat of [null, church])
		for (const value of [
			{ status: "lost" },
			{ status: "missing" },
			{ status: "ok", value: intelligence("portfolio") },
		]) {
			signedIn = seat;
			loaded = value;
			titles.push(await routes.intelligenceMetadata(searched()));
		}
	says(
		titles.map((m) => JSON.stringify(m)),
		"page titles",
	);
	assert.equal(titles.at(-1)!.title, `${CHURCH} Intelligence`);
});

test("AC:TARGET-IDN-024 a sending church's Intelligence refresh and rating never say network, whatever they answer", async () => {
	const answers: Action[] = [
		{ status: "refused" },
		{ status: "lost" },
		new Error("offline"),
		{ status: "ok", view: intelligence("portfolio") },
	];
	for (const reply of answers) {
		refreshed = reply;
		rated = reply;
		const page = await mount(IntelligenceScreen, { view: intelligence("portfolio"), kind: "sending_church" });
		const before = page.lines();
		const problem = () => page.lines().filter((line) => !before.includes(line));
		await page.click("Refresh");
		says(page.lines(), "refresh");
		assert.equal(problem().length > 0, reply instanceof Error || reply.status !== "ok");
		await page.click("Useful");
		says(page.lines(), "rating");
		await page.unmount();
	}
});

test("AC:TARGET-IDN-023 a plant's Guided steps read Maya's copy in each state, counts only", async () => {
	signedIn = church;
	const text = async (guidedSteps: unknown) => {
		loaded = { status: "ok", value: view({ guidedSteps }) };
		return (await seen(await routes.PlantPage({ params }))).join("");
	};
	const helper =
		"Counts only. Harvest Point decides what it shares. Task names, notes, comments and who did what stay with the church plant.";
	const full = await text(guided());
	for (const line of [
		"Guided steps",
		helper,
		"Discovery · 3 done · 1 open",
		"Core Group Development · 2 done · 2 open",
		"Launch milestones · 3 of 9 completed",
		"Suggested by Grace Austin · 3 added · 2 finished",
		"Open: added to the church plant's tasks, not finished yet.",
	])
		assert.ok(full.includes(line), line);
	assert.ok(
		full.indexOf("Launch milestones") < full.indexOf("Suggested by"),
		"milestones come before the organization's row",
	);

	const unset = await text(guided({ launchMilestones: null }));
	assert.equal(unset.includes("Launch milestones"), false);

	const prelaunch = await text(
		guided({ phases: [{ phase: 4, name: "Pre-Launch (final three to four weeks)", done: 1, open: 2 }] }),
	);
	assert.ok(prelaunch.includes("Pre-launch · 1 done · 2 open"), "Pre-launch as the Overview spells it");
	assert.equal(prelaunch.includes("three to four weeks"), false);

	const none = await text(guided({ phases: [] }));
	assert.ok(none.includes("No guided steps added yet.Launch milestones · 3 of 9 completed"));
	for (const gone of ["Suggested by", "Open: added", " done · "]) assert.equal(none.includes(gone), false, gone);
	assert.ok((await text({ status: "empty" })).includes(`${helper}No guided steps added yet.`));

	const withheld = await text({ status: "withheld" });
	assert.ok(withheld.includes("Not shared. Harvest Point hasn't turned on Tasks sharing with Grace Austin."));
	for (const gone of [helper, "No guided steps", " done · "]) assert.equal(withheld.includes(gone), false, gone);

	assert.equal((await text(null)).includes("Guided steps"), false);
});

test("AC:TARGET-IDN-023 a plant's Guided steps counts rows wrap only before a ·, each · n label piece kept whole", async () => {
	signedIn = church;
	loaded = { status: "ok", value: view({ guidedSteps: guided() }) };
	const element = await routes.PlantPage({ params });
	const page = await mount(() => element, {});
	type Node = ReturnType<typeof page.all>[number];
	const rows = page
		.byTag("LI")
		.filter((li) => li.getAttribute("data-phase") || li.getAttribute("data-guided-row") !== null);
	const kept = (node: Node) => (node.getAttribute("class") ?? "").split(" ").includes("whitespace-nowrap");
	const loose = (node: Node): string =>
		node.nodeType === 3 ? (node.nodeValue ?? "") : kept(node) ? "" : node.childNodes.map(loose).join("");
	const pieces = rows.map((li) =>
		li
			.all()
			.filter(kept)
			.map((n) => n.textContent),
	);
	assert.deepEqual(
		pieces.map((p) => p.length),
		[2, 2, 1, 2],
		"two phases, milestones, the organization's row",
	);
	for (const [i, li] of rows.entries()) {
		assert.equal(loose(li).includes("·"), false, li.textContent);
		for (const piece of pieces[i]!) assert.match(piece, /^· \d+ [^·]+$/, li.textContent);
	}
	assert.equal(rows.at(-1)!.textContent, "Suggested by Grace Austin · 3 added · 2 finished");
	await page.unmount();
});

const { SignInScreen } = await import("../../../apps/web/src/features/identity/SignInScreen.tsx");
const target = row();
const privateDetails =
	/Harvest Point|Marcus Hill|Round Rock|Grace Austin|Watch|Your church plants|We launched|Guided steps|Launch Sunday/i;
for (const [code, label, path, open, value] of [
	[
		"01",
		"oversight list and health",
		"/network",
		routes.NetworkPage,
		plantDirectory.parse({
			organizationName: CHURCH,
			plants: [{ ...target, people: { status: "empty" }, assessment: { status: "withheld" } }],
		}),
	],
	[
		"02",
		"oversight church plant page",
		`/network/plants/${target.plantId}`,
		() => routes.PlantPage({ params: Promise.resolve({ plantId: target.plantId }) }),
		view({ plant: target }),
	],
] as const) {
	test(`INV-oversight: sending church sees populated ${label}`, async () => {
		signedIn = church;
		loaded = { status: "ok", value };
		const text = (await seen(await open())).join(" ");
		assert.match(text, /Harvest Point/);
		assert.match(text, code === "01" ? /Watch/ : /We launched/);
	});
	for (const [suffix, name, role] of oversightViewers) {
		test(`INV-oversight: OVSG.${code}.${suffix} ${label} unavailable to ${name}, no details`, async () => {
			signedIn = authority({ kind: "plant", id: suffix === "XT" ? plantNumber(1) : target.plantId }, role);
			loaded = { status: "ok", value };
			const lines = await seen(await open());
			assert.ok(lines.includes("This page is not available"));
			assert.doesNotMatch(lines.join(" "), privateDetails);
		});
	}
	test(`INV-oversight: OVSG.${code}.SO ${label} sends signed-out visitor to sign in with return path and no details`, async (t) => {
		signedIn = null;
		visitor = true;
		t.after(() => {
			visitor = false;
		});
		loaded = { status: "ok", value };
		let destination = "";
		await assert.rejects(open(), (error: { digest: string }) => {
			const [kind, , url] = error.digest.split(";");
			assert.equal(kind, "NEXT_REDIRECT");
			destination = url!;
			return true;
		});
		const url = new URL(destination, "https://everyfield.example");
		assert.equal(url.pathname, "/signin");
		const returnTo = safeReturn(url.searchParams.get("returnTo"));
		assert.equal(returnTo, path);
		const page = await mount(SignInScreen, { signedIn: null, returnTo });
		const lines = page.lines();
		await page.unmount();
		assert.ok(lines.includes("Sign in to continue."));
		assert.doesNotMatch(lines.join(" "), privateDetails);
	});
}
