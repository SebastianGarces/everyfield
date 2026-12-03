import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { meetingPlaceText, meetingWhenText } from "../../../packages/contracts/src/common/index.ts";
import { systemInvitation, unfilledBlanks } from "../../../packages/contracts/src/communication/index.ts";
import { openedForm } from "../../../apps/web/src/features/communication/Compose.store.ts";
import type { MeetingContext, Template } from "../../../apps/web/src/features/communication/model.ts";

const vision = systemInvitation("vision_meeting")!;
const template: Template = {
	templateId: "00000000-0000-4000-8000-000000000001",
	revision: "1",
	sourceKey: vision.sourceKey,
	name: vision.name,
	description: vision.description,
	category: "meeting_invitation",
	meetingType: "vision_meeting",
	subject: vision.subject,
	bodyHtml: vision.bodyHtml,
	archived: false,
	origin: "system",
};
const night = {
	startsAt: "2026-12-08T00:30:00.000Z",
	localDate: "2026-12-07",
	localTime: "18:30",
	zone: "America/Chicago",
	minutes: 90,
};
const meeting = (place: string | null, sender = "Daniel Reyes"): MeetingContext => ({
	id: "00000000-0000-4000-8000-000000000002",
	type: "vision_meeting",
	title: "Vision Meeting #4",
	when: meetingWhenText(night),
	place,
	sender,
	guests: [],
});
const open = (context: MeetingContext) =>
	openedForm({ kind: "new", meeting: context, template, guests: false, notes: [] }, [template]);

test("the meeting's day, date, start and end in church time with the zone, and its place, read as one line", () => {
	assert.equal(meetingWhenText(night), "Monday, Dec 7, 6:30 pm to 8:00 pm CST");
	assert.equal(
		meetingWhenText({ ...night, startsAt: "2026-07-06T23:30:00.000Z", localDate: "2026-07-06" }),
		"Monday, Jul 6, 6:30 pm to 8:00 pm CDT",
	);
	assert.equal(meetingWhenText({ ...night, minutes: 0 }), "Monday, Dec 7, 6:30 pm CST", "no agenda, no end time");
	assert.equal(
		meetingPlaceText({ name: "Travis Elementary cafeteria", address: "1200 Congress Ave, Austin, TX" }),
		"Travis Elementary cafeteria, 1200 Congress Ave, Austin, TX",
	);
	assert.equal(meetingPlaceText({ name: "Online", address: " " }), "Online");
	assert.equal(meetingPlaceText(null), null);
});

test("Send invites from a meeting fills the invitation's when, where and sign-off, and leaves no blank", () => {
	const form = open(meeting("Travis Elementary cafeteria, 1200 Congress Ave, Austin, TX"));
	assert.match(
		form.text,
		/\*\*When:\*\* Monday, Dec 7, 6:30 pm to 8:00 pm CST\n\*\*Where:\*\* Travis Elementary cafeteria, 1200 Congress Ave, Austin, TX/,
	);
	assert.match(form.text, /Warmly,\nDaniel Reyes$/);
	assert.deepEqual(unfilledBlanks(form.subject, form.text), []);
	assert.equal(form.templateSource, vision.sourceKey, "the draft still records the template it came from");
});

test("a meeting with no place leaves its blank, and the review names each blank still open", () => {
	const form = open(meeting(null, " "));
	assert.deepEqual(unfilledBlanks(form.subject, form.text), ["[Address or meeting link]", "[Your name]"]);
	const filled = form.text.replace("[Address or meeting link]", "Our house").replace("[Your name]", "Ana");
	assert.deepEqual(unfilledBlanks(form.subject, filled), []);
});

test("a link or an RSVP field is not a blank; a bracket in the subject is", () => {
	assert.deepEqual(unfilledBlanks("Vision night", "See [the map](https://example.test/map) and {{rsvp_link}}"), []);
	assert.deepEqual(unfilledBlanks("Join us [Day]", "Hi [Name], see [Name]"), ["[Day]", "[Name]"]);
});

test("a place with HTML characters stays text", () => {
	const form = open(meeting("Smith & Sons <Hall>"));
	assert.match(form.text, /\*\*Where:\*\* Smith & Sons <Hall>/);
});
