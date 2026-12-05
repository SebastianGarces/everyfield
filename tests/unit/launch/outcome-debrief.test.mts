import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const web = createRequire(root + "apps/web/package.json");
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
import { plan as launchPlan, type Plan } from "../../../packages/contracts/src/launch/index.ts";
const lostReply = async () => ({ status: "lost" });
mock.module(new URL("../../../apps/web/src/features/launch/actions.ts", import.meta.url).href, {
	namedExports: { recordOutcome: lostReply, correctOutcome: lostReply, addGuest: lostReply, saveDebrief: lostReply },
});
const { OutcomeCard } = await import("../../../apps/web/src/features/launch/Outcome.tsx");
const { areaLength, createDebriefStore } = await import("../../../apps/web/src/features/launch/DebriefForm.store.ts");

const text = (element: unknown) =>
	renderToStaticMarkup(element)
		.replace(/<[^>]+>/g, " ")
		.replace(/&#x27;/g, "'")
		.replace(/\s+/g, " ")
		.trim();
const plan = (today: string, targetDate: string): Plan =>
	launchPlan.parse({
		today,
		timeZone: "America/Chicago",
		launch: { status: "scheduled", targetDate, revision: "2" },
		path: { kind: "launch_sunday" },
		revision: "2",
		milestones: [],
		outcome: null,
		guests: { count: 0, named: [] },
		launchTeam: { count: 0, goal: null },
		evidence: {
			guestNamesEntered: { status: "unknown", remaining: null },
			debriefDone: { status: "unknown" },
			submittedAt: null,
		},
		debrief: { draft: null, submitted: null },
		summary: { draft: null, published: [] },
		preparation: { launched: false, daysToLaunch: null, unfilledRoles: null, outstandingTraining: null },
	});
const keys = { keyFor: () => "k", settle() {} };
const card = (p: Plan, admin = true) => text(createElement(OutcomeCard, { plan: p, admin, keys, onPlan() {} }));

test("Launch Sunday 39 days away shows when recording opens and no Record button; on the planned day the button is there", () => {
	const ahead = card(plan("2026-12-02", "2027-01-10"));
	assert.doesNotMatch(ahead, /Record Launch Sunday/);
	assert.match(ahead, /You can record Launch Sunday from Sun, Jan 10, 2027\./);
	assert.doesNotMatch(card(plan("2026-12-02", "2027-01-10"), false), /You can record/);

	const today = card(plan("2027-01-10", "2027-01-10"));
	assert.match(today, /Record Launch Sunday/);
	assert.doesNotMatch(today, /You can record/);
	assert.match(card(plan("2027-01-12", "2027-01-10")), /Record Launch Sunday/);
});

test("a debrief area shows its count from 9,000 characters and says how far over 10,000 it is, without cutting", () => {
	assert.deepEqual(areaLength("x".repeat(8_999)), { hint: null, error: null });
	assert.deepEqual(areaLength("x".repeat(9_000)), { hint: "9,000 of 10,000 characters", error: null });
	assert.deepEqual(areaLength("x".repeat(10_000)), { hint: "10,000 of 10,000 characters", error: null });
	assert.deepEqual(areaLength("x".repeat(10_050)), {
		hint: null,
		error: "50 characters over the 10,000-character limit. Shorten it to save. Nothing has been cut.",
	});
});

const debriefStore = () => {
	const sent: unknown[] = [];
	const store = createDebriefStore({
		debrief: { draft: null, submitted: null },
		timeZone: "America/Chicago",
		port: {
			save: async (_key, _revision, _draftId, answers, submit) => {
				sent.push({ answers, submit });
				return { status: "lost" } as never;
			},
			keys,
			onPlan() {},
			onSubmitted() {},
		},
	});
	return { store, sent };
};

test("a debrief area over 10,000 characters keeps every character and refuses a draft or submit, naming the area", async () => {
	const { store, sent } = debriefStore();
	const long = "y".repeat(10_050);
	store.getState().actions.edit({ wentWell: long, missingNames: "no" });
	for (const submit of [true, false]) {
		await store.getState().actions.save(submit);
		assert.equal(
			store.getState().error,
			'"What went well" is over 10,000 characters. Shorten it to save. Nothing has been cut.',
		);
		assert.equal(store.getState().form.wentWell, long);
	}
	assert.deepEqual(sent, []);
	store.getState().actions.hold(null)();
});

test("a debrief area of exactly 10,000 characters is sent whole", async () => {
	const { store, sent } = debriefStore();
	const full = "z".repeat(10_000);
	store.getState().actions.edit({ wentWell: full, missingNames: "no" });
	await store.getState().actions.save(true);
	assert.equal(sent.length, 1);
	assert.equal((sent[0] as { answers: { wentWell: string } }).answers.wentWell, full);
	store.getState().actions.hold(null)();
});
