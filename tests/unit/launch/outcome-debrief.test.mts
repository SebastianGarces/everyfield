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
	namedExports: {
		recordOutcome: lostReply,
		correctOutcome: lostReply,
		addGuest: lostReply,
		saveDebrief: lostReply,
		saveSummary: lostReply,
	},
});
const { OutcomeCard } = await import("../../../apps/web/src/features/launch/Outcome.tsx");
const { SummaryCard } = await import("../../../apps/web/src/features/launch/Debrief.tsx");
const { areaLength, createDebriefStore } = await import("../../../apps/web/src/features/launch/DebriefForm.store.ts");

const plain = (html: string) =>
	html
		.replace(/<[^>]+>/g, " ")
		.replace(/&#x27;/g, "'")
		.replace(/\s+/g, " ")
		.trim();
const text = (element: unknown) => plain(renderToStaticMarkup(element));
const plan = (today: string, targetDate: string): Plan =>
	launchPlan.parse({
		today,
		timeZone: "America/Chicago",
		phase: 4,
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

test("Record shows from the planned date", () => {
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

test("the summary shows its count from 3,600 characters and says how far over 4,000 it is, without cutting", () => {
	assert.deepEqual(areaLength("x".repeat(3_599), 4_000), { hint: null, error: null });
	assert.deepEqual(areaLength("x".repeat(3_600), 4_000), { hint: "3,600 of 4,000 characters", error: null });
	assert.deepEqual(areaLength("x".repeat(4_000), 4_000), { hint: "4,000 of 4,000 characters", error: null });
	assert.deepEqual(areaLength("x".repeat(4_050), 4_000), {
		hint: null,
		error: "50 characters over the 4,000-character limit. Shorten it to save. Nothing has been cut.",
	});
});

test("the Summary field keeps over-limit text, says so, and keeps the privacy note at every length", () => {
	const p = plan("2027-01-12", "2027-01-10");
	const field = (body: string) => {
		const summary = { draft: { id: "s1", revision: "1", body, savedAt: "2027-01-12T15:00:00Z" }, published: [] };
		const html = renderToStaticMarkup(createElement(SummaryCard, { plan: p, summary, keys, onPlan() {} }));
		const textarea = /<textarea[^>]*>([^<]*)<\/textarea>/.exec(html);
		assert.ok(textarea, "a Summary textarea");
		return { tag: textarea[0], value: textarea[1]!, text: plain(html) };
	};
	const privacy = /Leave out guest names and anything private: it is published as written\./;
	const short = field("We held a service.");
	assert.match(short.text, /Up to 4,000 characters\. Leave out guest names/);
	const near = field("x".repeat(3_600));
	assert.match(near.text, /3,600 of 4,000 characters\./);
	assert.match(near.text, privacy);
	const over = field("x".repeat(4_050));
	assert.doesNotMatch(over.tag, /maxlength/i);
	assert.equal(over.value.length, 4_050);
	assert.match(over.text, /50 characters over the 4,000-character limit\. Shorten it to save\. Nothing has been cut\./);
	assert.match(over.text, privacy);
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

test("an over-limit debrief area is kept and refused", async () => {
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
