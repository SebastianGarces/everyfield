import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	addressStep,
	begin,
	editDrafts,
	initialState,
	journeyInput,
	launchInput,
	leadInput,
	leadText,
	skippedFill,
	DEFAULT_LEAD,
	basicsInput,
	basicsProblems,
	needsReload,
	phaseLine,
	prefilledBasics,
	reload,
	setView,
	settle,
	stable,
	stepStatus,
} from "../../../apps/web/src/features/onboarding/model.ts";

const PLANT = "11111111-1111-4111-8111-111111111111";
const ERR = (code, retry) => ({ code, details: {}, correlationId: "22222222-2222-4222-8222-222222222222", retry });

function rng(seed) {
	let s = seed >>> 0;
	return () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 2 ** 32;
	};
}

function server() {
	const s = {
		created: false,
		accountRevision: "1",
		resume: null,
		scheduled: false,
		declared: false,
		completed: false,
		replays: new Map(),
		creations: 0,
		declarations: 0,
		leadYes: 0,
		completions: 0,
	};
	const fresh = () => ({
		status: "available",
		basics: "created",
		plant: { kind: "plant", id: PLANT },
		revision: "1",
		materialRevision: "1",
		currentPhase: 1,
		lead: { answer: "pending" },
		journey: { status: "pending" },
		launch: { status: "pending" },
		scheduledLaunchDate: null,
		scheduleRevision: "1",
		peopleStep: "pending",
		completion: { status: "unfinished" },
		reading: { status: "incomplete" },
		values: "missing",
		practiceService: "missing",
		promotionPlan: "missing",
	});
	const bump = () => (s.resume.revision = String(Number(s.resume.revision) + 1));
	function act(op, cmd) {
		if (op === "createPlant") {
			if (s.created) return { refused: "active_seat_conflict" };
			if (cmd.expectedRevision !== s.accountRevision) return { refused: "conflict" };
			s.created = true;
			s.creations++;
			s.resume = fresh();
			return { value: { status: "created" } };
		}
		if (cmd.expectedRevision !== s.resume.revision) return { refused: "conflict" };
		if (op === "declareJourney") {
			const { journey, launch } = cmd.input;
			if (launch?.answer === "planned" && launch.expectedScheduleRevision !== s.resume.scheduleRevision)
				return { refused: "conflict" };
			if (journey?.answer === "existing") {
				if (s.declared) return { refused: "already_declared" };
				s.declared = true;
				s.declarations++;
				s.resume.currentPhase = journey.phase;
			}
			if (launch?.answer === "planned") {
				if (s.scheduled) s.resume.scheduleRevision = String(Number(s.resume.scheduleRevision) + 1);
				s.scheduled = true;
				s.resume.scheduledLaunchDate = launch.date;
			}
			if (journey) s.resume.journey = { status: "saved", value: journey, savedAt: "2026-10-18T00:00:00.000Z" };
			if (launch) s.resume.launch = { status: "saved", value: launch, savedAt: "2026-10-18T00:00:00.000Z" };
			bump();
			const r = s.resume;
			return {
				value: {
					plant: r.plant,
					revision: r.revision,
					currentPhase: r.currentPhase,
					journey: r.journey,
					launch: r.launch,
					scheduledLaunchDate: r.scheduledLaunchDate,
					scheduleRevision: r.scheduleRevision,
				},
			};
		}
		if (op === "answerLead") {
			if (cmd.input.answer === "yes") s.leadYes++;
			s.resume.lead =
				cmd.input.answer === "yes"
					? { answer: "yes", assignment: { teamId: PLANT, roleId: PLANT, personId: PLANT }, savedAt: "x" }
					: { answer: cmd.input.answer, savedAt: "x" };
			bump();
			return { value: { plant: s.resume.plant, revision: s.resume.revision, lead: s.resume.lead } };
		}
		if (!s.completed) {
			s.completed = true;
			s.completions++;
			bump();
			s.resume.completion = { status: "completed", completedAt: "x", materialRevision: s.resume.revision };
		}
		return { value: { plant: s.resume.plant, revision: s.resume.revision, completion: s.resume.completion } };
	}
	s.call = (op, cmd, fault) => {
		if (fault) return { status: "refused", error: ERR(fault, fault === "temporary" ? "same_request" : "refresh") };
		const digest = stable({ op, cmd });
		const old = s.replays.get(cmd.requestKey);
		if (old)
			return old.digest === digest ? old.reply : { status: "refused", error: ERR("idempotency_conflict", "never") };
		const out = act(op, cmd);
		const reply = out.refused
			? { status: "refused", error: ERR(out.refused, out.refused === "active_seat_conflict" ? "refresh" : "refresh") }
			: { status: "ok", value: out.value };
		if (!out.refused) s.replays.set(cmd.requestKey, { digest, reply });
		return reply;
	};
	s.entry = () =>
		s.created
			? { kind: "plant", plantName: "Harvest Point", resume: structuredClone(s.resume) }
			: { kind: "start", offer: "planter", accountRevision: s.accountRevision };
	return s;
}

const JOURNEYS = [
	{ answer: "existing", phase: 0 },
	{ answer: "existing", phase: 3 },
	{ answer: "existing", phase: 6 },
	{ answer: "unsure" },
	{ answer: "discerning" },
	{ answer: "skip" },
];
const LAUNCHES = [{ answer: "planned", date: "2027-09-12" }, { answer: "no_date" }, { answer: "skip" }];
const LEADS = [
	{ answer: "yes", roleName: "Lead pastor", teamName: "Leadership" },
	{ answer: "no" },
	{ answer: "skip" },
];
const VIEWS = ["church", "journey", "launch", "team", "finish"];

function run(seed) {
	const random = rng(seed);
	const pick = (list) => list[Math.floor(random() * list.length)];
	const srv = server();
	let state = initialState(srv.entry(), null);
	let keys = 0;
	let wire = null;
	let lastTemporary = null;
	const sentJourneys = [];
	const facts = () => (state.entry.kind === "plant" ? state.entry.resume : null);

	function send(op, input) {
		const before = state;
		const out = begin(state, op, input, () => `key-${++keys}`);
		state = out.state;
		if (!("send" in out)) return out.hold;
		assert.equal(wire, null, "invariant 1: a second command was sent while one is on the wire");
		assert.equal(before.pending, null);
		const digest = stable({ op, input, revision: out.send.expectedRevision });
		if (lastTemporary && lastTemporary.op === op && lastTemporary.digest === digest)
			assert.equal(out.send.requestKey, lastTemporary.requestKey, "invariant 2: a retry must reuse its request key");
		else if (lastTemporary)
			assert.notEqual(out.send.requestKey, lastTemporary.requestKey, "invariant 2: new payload, new key");
		if (op === "declareJourney" && out.send.input.journey) sentJourneys.push(out.send.input.journey);
		if (op === "createPlant") assert.equal(srv.created, false, "invariant 6: a second creation was sent");
		wire = { op, cmd: out.send, digest, fault: random() < 0.15 ? pick(["temporary", "conflict"]) : null };
		return "sent";
	}
	function deliver() {
		const { op, cmd, digest, fault } = wire;
		wire = null;
		const reply = srv.call(op, cmd, fault);
		const settled = { op, reply };
		const fresh = needsReload(settled) ? srv.entry() : null;
		state = settle(state, settled, fresh);
		lastTemporary =
			reply.status === "refused" && reply.error.retry === "same_request"
				? { op, digest, requestKey: cmd.requestKey }
				: null;
		if ((reply.status === "ok" || fresh) && state.entry.kind === "plant" && srv.resume) {
			const shown = facts();
			for (const key of [
				"revision",
				"currentPhase",
				"journey",
				"launch",
				"lead",
				"completion",
				"scheduledLaunchDate",
				"scheduleRevision",
			])
				assert.deepEqual(shown[key], srv.resume[key], `invariant 3: ${key} differs from the server after ${op}`);
		}
	}

	for (let step = 0; step < 60; step++) {
		const roll = random();
		if (wire && roll < 0.35) deliver();
		else if (roll < 0.45) state = setView(state, pick(VIEWS));
		else if (roll < 0.5 && srv.resume) {
			srv.resume.revision = String(Number(srv.resume.revision) + 1);
		} else if (roll < 0.55) state = reload(state, srv.entry());
		else if (state.entry.kind === "start") {
			state = editDrafts(state, {
				basics: {
					name: " Harvest Point ",
					city: "Boston",
					stateProvince: "",
					country: "",
					timeZone: "America/New_York",
					confirmed: true,
				},
			});
			send("createPlant", basicsInput(state.drafts.basics));
		} else if (state.entry.kind === "plant") {
			const r = state.entry.resume;
			const which = pick(["journey", "lead", "complete", "double", "journeyOnly", "launchOnly"]);
			if (which === "launchOnly") {
				const l = pick(LAUNCHES);
				state = editDrafts(state, { launch: l });
				send("declareJourney", { launch: launchInput(l, r.scheduleRevision) });
			} else if (which === "journey" || which === "double" || which === "journeyOnly") {
				const j = pick(JOURNEYS);
				const l = pick(LAUNCHES);
				state = editDrafts(state, { journey: j, launch: l });
				const input =
					which === "journeyOnly"
						? { journey: journeyInput(j) }
						: { journey: journeyInput(j), launch: launchInput(l, r.scheduleRevision) };
				const held = send("declareJourney", input);
				if (which === "double") send("declareJourney", input);
				if (r.journey.status === "saved" && r.journey.value.answer === "existing")
					assert.notEqual(held, "sent", "invariant 5: a declared journey was sent again");
			} else if (which === "lead") {
				const held = send("answerLead", leadInput(pick(LEADS)));
				if (r.lead.answer === "yes") assert.notEqual(held, "sent", "invariant 5: a second lead yes was sent");
			} else {
				const held = send("complete", {});
				if (r.completion.status === "completed") assert.notEqual(held, "sent", "invariant 5: finish sent twice");
			}
			assert.notEqual(state.entry.kind, "start", "invariant 6: basics form after creation");
		}
	}
	if (wire) deliver();

	for (const j of sentJourneys) {
		if (j.answer !== "existing") assert.equal("phase" in j, false, "invariant 4: a non-attestation carried a phase");
	}
	if (srv.resume && srv.declarations === 0)
		assert.equal(srv.resume.currentPhase, 1, "invariant 4: phase moved without a declaration");
	assert.ok(
		srv.creations <= 1 && srv.declarations <= 1 && srv.leadYes <= 1 && srv.completions <= 1,
		"invariant 5/6: once-only effect repeated",
	);
	return { requests: keys, created: srv.created };
}

test("INV-onboarding-model: rules hold over 3000 random interleavings", () => {
	let created = 0;
	for (let seed = 1; seed <= 3000; seed++) if (run(seed).created) created++;
	assert.ok(created > 2500, `most runs create a church (${created})`);
});

test("INV-onboarding-model: a pending account creates only what it registered for", () => {
	const start = (offer) => initialState({ kind: "start", offer, accountRevision: "1" }, null);
	const key = () => "k";
	assert.deepEqual(begin(start("discovery"), "createPlant", {}, key).hold, "locked");
	assert.deepEqual(begin(start("planter"), "createDiscovery", {}, key).hold, "locked");
	assert.deepEqual(begin(start("planter"), "createPlant", {}, key).send, {
		requestKey: "k",
		expectedRevision: "1",
		input: {},
	});
	assert.deepEqual(begin(start("discovery"), "createDiscovery", {}, key).send, {
		requestKey: "k",
		expectedRevision: "1",
		input: {},
	});
	assert.deepEqual(begin(start("either"), "createPlant", {}, key).send, {
		requestKey: "k",
		expectedRevision: "1",
		input: {},
	});
	assert.deepEqual(begin(start("either"), "createDiscovery", {}, key).send, {
		requestKey: "k",
		expectedRevision: "1",
		input: {},
	});
});

test("INV-senior-pastor-fill: off by default, sent only with Yes, and summarized in words", () => {
	const sent = (seniorPastor) => ({
		answer: "yes",
		assignment: { kind: "minimal_role", roleName: "Lead pastor", container: { kind: "minimal", name: "Leadership" } },
		seniorPastor,
	});
	assert.deepEqual(leadInput({ answer: "yes", ...DEFAULT_LEAD }), sent(false));
	assert.deepEqual(leadInput({ answer: "yes", ...DEFAULT_LEAD, seniorPastor: true }), sent(true));
	for (const answer of ["no", "skip"]) assert.deepEqual(leadInput({ answer }), { answer });
	const yes = (seniorPastor) => ({
		answer: "yes",
		assignment: {},
		savedAt: "",
		...(seniorPastor ? { seniorPastor } : {}),
	});
	assert.equal(leadText(yes("filled")), "You hold the Senior pastor role");
	assert.equal(leadText(yes("occupied")), "You hold the lead role");
	assert.equal(leadText(yes()), "You hold the lead role");
	assert.equal(skippedFill(yes("filled")), null);
	assert.match(skippedFill(yes("occupied")), /already holds it/);
	assert.equal(skippedFill({ answer: "no", savedAt: "" }), null);
});

test("BUG-58bc5acb8: an organization login's onboarding address carries no church step; planter steps keep theirs", () => {
	for (const requested of [null, "church", "journey"]) {
		const organization = initialState({ kind: "elsewhere", reason: "organization" }, requested);
		assert.equal(addressStep(organization), null, `organization, requested ${requested}`);
		assert.equal(addressStep(initialState({ kind: "elsewhere", reason: "member" }, requested)), null);
		assert.equal(addressStep(initialState({ kind: "confirm_email" }, requested)), null);
	}
	assert.equal(addressStep(initialState({ kind: "start", offer: "planter", accountRevision: "1" }, null)), "church");
	assert.equal(addressStep(initialState({ kind: "start", offer: "either", accountRevision: "1" }, "church")), "church");
});

const AT = "2026-12-05T00:00:00.000Z";
const resumeOf = (patch) => ({
	status: "available",
	basics: "created",
	plant: { kind: "plant", id: PLANT },
	revision: "2",
	materialRevision: "2",
	currentPhase: 1,
	lead: { answer: "pending" },
	journey: { status: "pending" },
	launch: { status: "pending" },
	scheduledLaunchDate: null,
	scheduleRevision: "1",
	peopleStep: "pending",
	completion: { status: "unfinished" },
	reading: { status: "incomplete" },
	values: "missing",
	practiceService: "missing",
	promotionPlan: "missing",
	...patch,
});
const plantEntry = (patch) => ({ kind: "plant", plantName: "Harvest Point", resume: resumeOf(patch) });
const saved = (value) => ({ status: "saved", value, savedAt: AT });

test("Setup resumes on Launch date with the saved Where you are answer when Launch date has no answer", () => {
	for (const [journey, phase] of [
		[{ answer: "existing", phase: 3 }, 3],
		[{ answer: "unsure" }, 1],
		[{ answer: "skip" }, 1],
	]) {
		const state = initialState(plantEntry({ currentPhase: phase, journey: saved(journey) }), null);
		assert.equal(state.view, "launch", JSON.stringify(journey));
		assert.equal(stepStatus("launch", state.entry.resume), "todo");
	}
	assert.equal(initialState(plantEntry({}), null).view, "journey");
	const both = { journey: saved({ answer: "unsure" }), launch: saved({ answer: "no_date" }) };
	assert.equal(initialState(plantEntry(both), null).view, "team");
});

test("Saving Where you are alone sends no launch answer, moves to Launch date and keeps Launch date unanswered", () => {
	let state = setView(initialState(plantEntry({}), null), "journey");
	state = editDrafts(state, { journey: { answer: "existing", phase: 3 } });
	const out = begin(state, "declareJourney", { journey: journeyInput(state.drafts.journey) }, () => "k");
	assert.deepEqual(out.send.input, { journey: { answer: "existing", phase: 3 } });
	const value = {
		plant: { kind: "plant", id: PLANT },
		revision: "3",
		currentPhase: 3,
		journey: saved({ answer: "existing", phase: 3 }),
		launch: { status: "pending" },
		scheduledLaunchDate: null,
		scheduleRevision: "1",
	};
	state = settle(out.state, { op: "declareJourney", reply: { status: "ok", value } }, null);
	assert.equal(state.view, "launch");
	assert.deepEqual(
		[stepStatus("journey", state.entry.resume), stepStatus("launch", state.entry.resume)],
		["done", "todo"],
	);
	assert.equal(
		begin(state, "declareJourney", { journey: { answer: "existing", phase: 4 } }, () => "k2").hold,
		"locked",
	);
	const launch = begin(state, "declareJourney", { launch: { answer: "skip" } }, () => "k3");
	assert.deepEqual(launch.send, { requestKey: "k3", expectedRevision: "3", input: { launch: { answer: "skip" } } });
});

test("The step bar marks skipped steps skipped, answered steps done and unanswered steps to do", () => {
	const skipped = resumeOf({
		journey: saved({ answer: "skip" }),
		launch: saved({ answer: "skip" }),
		lead: { answer: "skip", savedAt: AT },
	});
	assert.deepEqual(
		["church", "journey", "launch", "team"].map((k) => stepStatus(k, skipped)),
		["done", "skipped", "skipped", "skipped"],
	);
	const answered = resumeOf({
		journey: saved({ answer: "unsure" }),
		launch: saved({ answer: "no_date" }),
		lead: { answer: "no", savedAt: AT },
	});
	assert.deepEqual(
		["church", "journey", "launch", "team"].map((k) => stepStatus(k, answered)),
		["done", "done", "done", "done"],
	);
	assert.deepEqual(
		["church", "journey", "launch", "team"].map((k) => stepStatus(k, resumeOf({}))),
		["done", "todo", "todo", "todo"],
	);
});

test("The setup summary's Phase line names the declared phase, and the current phase when it moved", () => {
	assert.deepEqual(phaseLine({ answer: "existing", phase: 3 }, 3), { phase: 3, note: "Declared at setup." });
	assert.deepEqual(phaseLine({ answer: "existing", phase: 3 }, 6), {
		phase: 3,
		note: "Declared at setup. Now Phase 6, Post-launch.",
	});
	assert.deepEqual(phaseLine({ answer: "unsure" }, 6), { phase: 6, note: "You weren’t sure yet. Nothing declared." });
	assert.deepEqual(phaseLine(null, 1), { phase: 1, note: "Where the church started. Nothing declared." });
});

test("Creating the church goes straight to Where you are, with no church-is-set-up step between", () => {
	const start = initialState({ kind: "start", offer: "planter", accountRevision: "1" }, null);
	const out = begin(
		start,
		"createPlant",
		basicsInput({ ...start.drafts.basics, name: "Harvest Point", timeZone: "America/New_York", confirmed: true }),
		() => "k",
	);
	const state = settle(
		out.state,
		{ op: "createPlant", reply: { status: "ok", value: { status: "created" } } },
		plantEntry({}),
	);
	assert.equal(state.view, "journey");
	assert.equal(addressStep(state), "journey");
});

test("setup fills the time zone from the browser, keeps a picked one, and asks for it when the browser gives none it supports", () => {
	const { basics } = initialState({ kind: "start", offer: "planter", accountRevision: "1" }, null).drafts;
	const ready = { ...basics, name: "Harvest Point", confirmed: true };
	for (const zone of ["America/New_York", "Pacific/Auckland"]) {
		const filled = prefilledBasics(ready, zone);
		assert.deepEqual(basicsProblems(filled), {});
		assert.equal(basicsInput(filled).timeZone, zone);
	}
	const picked = { ...ready, timeZone: "America/Denver" };
	assert.equal(prefilledBasics({ ...picked, city: "Columbus" }, "America/New_York").timeZone, "America/Denver");
	for (const zone of [null, "", "Mars/Olympus", "+05:00"]) {
		const empty = prefilledBasics(ready, zone);
		assert.equal(empty.timeZone, null);
		assert.deepEqual(basicsProblems(empty), { timeZone: "Choose your church’s time zone." });
	}
});

test("a refused or failed save keeps the picked time zone, and a created church clears it", () => {
	const entry = { kind: "start", offer: "planter", accountRevision: "1" };
	const start = initialState(entry, null);
	const basics = { ...start.drafts.basics, name: "Harvest Point", timeZone: "America/Denver", confirmed: true };
	const sent = begin(editDrafts(start, { basics }), "createPlant", basicsInput(basics), () => "k").state;
	for (const code of ["temporary", "conflict", "invalid_input"]) {
		const reply = { status: "refused", error: { code, retry: "refresh" } };
		assert.equal(settle(sent, { op: "createPlant", reply }, entry).drafts.basics.timeZone, "America/Denver", code);
	}
	const reply = { status: "ok", value: { status: "created" } };
	assert.equal(settle(sent, { op: "createPlant", reply }, plantEntry({})).drafts.basics.timeZone, null);
});
