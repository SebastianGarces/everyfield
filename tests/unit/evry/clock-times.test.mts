import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { calendarContext, resolveLocal } from "../../../packages/evry/src/calendar/resolve.ts";
import { dueWords, localTime, shownInstant } from "../../../packages/evry/src/adapters/clock.ts";
import { scheduleText } from "../../../packages/evry/src/adapters/native.ts";
import { localWhen, localWhenText } from "../../../packages/evry/src/catalog/labels.ts";
import { compileContext } from "../../../packages/evry/src/context/compile.ts";
import { readCatalog } from "../../../packages/evry/src/catalog/catalog.ts";
import type { EvryActor } from "../../../packages/evry/src/context/actor.ts";
import { proposalForModel, reviewsRead } from "../../../packages/evry/src/runtime/tools.ts";

const CHICAGO = "America/Chicago";
const NEW_YORK = "America/New_York";
const PHOENIX = "America/Phoenix";

test("the zone follows the time shown on both sides of a clock change, whatever the process clock", () => {
	const before = process.env.TZ;
	process.env.TZ = "Asia/Tokyo";
	try {
		for (const [zone, winter, summer] of [
			[CHICAGO, "Wed, Dec 9, 2026, 6:30 PM CT", "Thu, Jul 9, 2026, 6:30 PM CT"],
			[NEW_YORK, "Wed, Dec 9, 2026, 6:30 PM ET", "Thu, Jul 9, 2026, 6:30 PM ET"],
			[PHOENIX, "Wed, Dec 9, 2026, 6:30 PM MST", "Thu, Jul 9, 2026, 6:30 PM MST"],
		] as const) {
			assert.equal(localWhenText("2026-12-09T18:30", zone), winter);
			assert.equal(localWhenText("2026-07-09T18:30", zone), summer);
		}
		assert.equal(localWhen("2026-12-10T00:30:00Z", CHICAGO), "Wed, Dec 9, 2026, 6:30 PM CT");
		assert.equal(localWhen("2026-07-09T23:30:00Z", CHICAGO), "Thu, Jul 9, 2026, 6:30 PM CT");
		assert.equal(localTime("2026-12-10T05:30:00Z", CHICAGO), "2026-12-09 11:30 PM CT");
		assert.equal(localTime("2026-12-10T05:30:00Z", NEW_YORK), "2026-12-10 12:30 AM ET");
	} finally {
		if (before === undefined) delete process.env.TZ;
		else process.env.TZ = before;
	}
});

test("a timed due names the zone, a day-only due only the day", () => {
	assert.equal(dueWords("2026-12-09T15:00", CHICAGO), "2026-12-09 3:00 PM CT");
	assert.equal(dueWords("2026-07-09T15:00", PHOENIX), "2026-07-09 3:00 PM MST");
	assert.equal(dueWords("2026-12-09", CHICAGO), "2026-12-09");
});

test("a digest schedule says its set hour with the zone", () => {
	assert.equal(scheduleText({ cadence: "weekly", weekday: 1, hour: 7 }, CHICAGO), "Weekly on Mondays at 7:00 AM CT");
	assert.equal(scheduleText({ cadence: "daily", hour: 12 }, PHOENIX), "Daily at 12:00 PM MST");
	assert.equal(scheduleText({ cadence: "off" }, CHICAGO), "Off");
});

test("a time that happens twice names CDT and CST, also once chosen, and a time that happens once reads CT", () => {
	const fold = resolveLocal(CHICAGO, "2027-11-07", "01:30");
	assert.equal(fold.status, "ambiguous");
	assert.deepEqual(fold.status === "ambiguous" && fold.options.map((o) => o.label), [
		"Sun, Nov 7, 2027, 1:30 AM CDT",
		"Sun, Nov 7, 2027, 1:30 AM CST",
	]);
	const shows = (zone: string, date: string, time: string, offset?: string) => {
		const r = resolveLocal(zone, date, time, offset);
		return r.status === "exact" ? r.at.label : r.status;
	};
	assert.equal(shows(CHICAGO, "2027-11-07", "01:30", "-06:00"), "Sun, Nov 7, 2027, 1:30 AM CST");
	assert.equal(shows(CHICAGO, "2027-11-07", "02:30"), "Sun, Nov 7, 2027, 2:30 AM CT");
	assert.equal(shows(CHICAGO, "2027-07-07", "19:00"), "Wed, Jul 7, 2027, 7:00 PM CT");
	assert.equal(shows(PHOENIX, "2027-11-07", "01:30"), "Sun, Nov 7, 2027, 1:30 AM MST");
	assert.equal(shows(CHICAGO, "2027-03-14", "02:30"), "nonexistent");
	assert.equal(calendarContext(NEW_YORK, new Date("2026-07-09T12:00:00Z")).zoneName, "ET");
});

test("a review's saved instant reaches Evry as the church plant's clock time, with what else it names", () => {
	const at = { at: "2026-11-13T15:00:00.000Z", zone: CHICAGO };
	assert.equal(shownInstant(at), "2026-11-13 9:00 AM CT");
	assert.deepEqual(shownInstant({ ...at, title: "Vision Night" }), {
		title: "Vision Night",
		at: "2026-11-13 9:00 AM CT",
	});
	for (const other of [null, 3, "Friday", { zone: CHICAGO }, ["a"]]) assert.deepEqual(shownInstant(other), other);
	const change = { field: "sendAt", before: null, after: at };
	const review = { target: { kind: "message", id: "m1", label: "News" }, changes: [change] };
	const told = JSON.stringify(proposalForModel({ id: "p1", expiresAt: "2026-11-13T15:30:00.000Z", review } as never));
	assert.match(told, /2026-11-13 9:00 AM CT/);
	assert.doesNotMatch(told, /America\/Chicago/);
	assert.deepEqual(change.after, at);
});

const ID = "00000000-0000-4000-8000-000000000001";
const seat = (owner: { kind: string; id: string; organizationKind?: string }, contextKind: EvryActor["contextKind"]) =>
	({ owner, contextKind, role: "owner", accountId: ID, seatId: ID, selfPersonId: null }) as unknown as EvryActor;
const planter = seat({ kind: "plant", id: ID }, "plant");
const network = seat({ kind: "organization", id: ID, organizationKind: "sending_network" }, "sending_network");
const prompt = (actor: EvryActor, zone: string, state: unknown = null) =>
	compileContext({
		actor,
		catalog: readCatalog(actor),
		history: [],
		text: "Was it sent?",
		references: [],
		now: new Date("2026-11-09T15:00:00Z"),
		zone,
		state: state as never,
	}).system;

test("a scheduled email, a sent invitation and an attached file reach Evry on the owner's clock, in the review read and the prompt", () => {
	const applied = { id: ID, status: "approved", executing: false, outcome: "completed", delivery: null };
	const reviews = [
		{
			...applied,
			operation: "communication.scheduleReviewed",
			approvedAt: new Date("2026-11-09T15:00:00Z"),
			review: { target: { kind: "message", id: ID, label: "Friday volunteer email" }, changes: [] },
			receipt: {
				report: { kind: "schedule", confirmation: "confirmed", waiting: true, scheduledAt: "2026-11-13T15:00:00.000Z" },
			},
		},
		{
			...applied,
			operation: "seats.invite",
			approvedAt: new Date("2026-12-05T12:00:00Z"),
			review: { target: null, changes: [] },
			receipt: null,
			invitationDelivery: { state: "sent", at: "2026-12-05T12:01:20.000Z" },
		},
	];
	const attachments = [
		{
			id: ID,
			name: "people.csv",
			attachedAt: new Date("2026-11-09T15:00:00Z"),
			availableUntil: new Date("2026-11-10T15:00:00Z"),
			status: "available",
			checkedDigest: null,
		},
	];
	for (const [zone, sendsAt, sentAt, attached, until] of [
		[CHICAGO, "2026-11-13 9:00 AM CT", "2026-12-05 6:01 AM CT", "2026-11-09 9:00 AM CT", "2026-11-10 9:00 AM CT"],
		[PHOENIX, "2026-11-13 8:00 AM MST", "2026-12-05 5:01 AM MST", "2026-11-09 8:00 AM MST", "2026-11-10 8:00 AM MST"],
	] as const) {
		const read = JSON.stringify(reviewsRead(2, reviews as never, zone).rows);
		const system = prompt(planter, zone, { attachments, reviews });
		for (const told of [read, system]) {
			assert.ok(told.includes(`waits in Everyfield for its send time (${sendsAt}); not sent yet`), told);
			assert.ok(told.includes(`the email provider accepted it at ${sentAt}`), told);
		}
		assert.ok(system.includes(`attached ${attached}: available until ${until}`), system);
		assert.doesNotMatch(read, /\d{2}T\d{2}:|UTC/);
		assert.deepEqual(
			system.match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\S*|\d{2}:\d{2} UTC/g),
			["2026-11-09T15:00:00.000Z."],
			"only the trusted server clock is an instant",
		);
	}
});

test("Evry is told an oversight digest's send time on the organization's own clock, and a church plant is told of none", () => {
	assert.match(prompt(network, NEW_YORK), /oversight digest goes out at 7:00 AM ET/);
	assert.match(prompt(network, PHOENIX), /oversight digest goes out at 7:00 AM MST/);
	assert.doesNotMatch(prompt(network, NEW_YORK), /07:00/);
	assert.doesNotMatch(prompt(planter, NEW_YORK), /oversight digest goes out/);
});

test("no tool or rule Evry is given writes the digest's hour on a 24-hour clock", () => {
	const described = Object.values(readCatalog(network)).flatMap((v) => JSON.stringify(v));
	assert.doesNotMatch(described.join("\n"), /07:00/);
	assert.match(described.join("\n"), /7:00 AM in the organization's zone/);
});
