import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	attendanceCoverage,
	classificationCount,
	DEFAULT_QUERY,
	evaluationIssues,
	listRequest,
	rsvpSourceText,
	statusSavedText,
} from "../../../apps/web/src/features/meetings/model.ts";
import { isRsvpPreview, renderPreview } from "../../../apps/web/src/features/communication/preview.ts";
import { applyChange } from "../../../apps/web/src/features/meetings/page-state.ts";

test("BUG-01aca6707: each issue maps to its factor, notes, reason or the dialog", () => {
	const shown = evaluationIssues([
		{ path: "input.scores.agendaScore", problem: "Invalid input: expected number, received undefined" },
		{ path: "input.changes.nextStepsScore", problem: "Too big" },
		{ path: "input.reason", problem: "Too small" },
		{ path: "input.notes", problem: "Too big" },
		{ path: "input.evaluatedOn", problem: "outside_meeting_to_today" },
	]);
	assert.deepEqual(shown.scores, {
		agendaScore: "Choose a score for Agenda.",
		nextStepsScore: "Choose a score for Next steps.",
	});
	assert.equal(shown.reason, "Enter a reason.");
	assert.equal(shown.notes, "Shorten the notes, or leave them empty.");
	assert.equal(shown.dialog.length, 1);
	assert.match(shown.dialog[0], /evaluation date must fall between the meeting date and today/);
});

test("BUG-01aca6707: no issues maps to nothing, and an unknown path still says something", () => {
	assert.deepEqual(evaluationIssues([]), { scores: {}, dialog: [] });
	assert.deepEqual(evaluationIssues([{ path: "input.extra", problem: "Unrecognized key" }]).dialog, [
		"Some details are not valid. Check them and try again.",
	]);
});

test("INV-roster-projection: the update adds its people and removes guests by Person, keeping everyone else", () => {
	const g = (id, personId, name) => ({ id, revision: "1", person: { personId, displayName: name, state: "live" } });
	const view = {
		guests: [g("a", "p1", "Ann"), g("b", "p2", "Ben"), g("c", "p3", "Cy")],
		cards: [],
		own: null,
		agenda: [],
		attendance: null,
	};
	const added = { id: "pending-p4", revision: null, person: { personId: "p4", displayName: "Dee", state: "live" } };
	const next = applyChange(view, { kind: "roster", add: [added], removePersonIds: ["p2"] });
	assert.deepEqual(
		next.guests.map((x) => x.person.displayName),
		["Ann", "Cy", "Dee"],
	);
	assert.deepEqual(
		applyChange({ ...view, guests: null }, { kind: "roster", add: [added], removePersonIds: [] }).guests,
		null,
	);
});

test("attendance counts say first visit for one and first visits for zero or many; returning and core group never change", () => {
	assert.equal(classificationCount("first_time", 0), "0 first visits");
	assert.equal(classificationCount("first_time", 1), "1 first visit");
	assert.equal(classificationCount("first_time", 2), "2 first visits");
	assert.equal(classificationCount("returning", 1), "1 returning");
	assert.equal(classificationCount("returning", 2), "2 returning");
	assert.equal(classificationCount("core_group", 0), "0 core group");
});

test("cancelling a meeting says it is cancelled, that no one was notified and that its reminders stop", () => {
	assert.equal(
		statusSavedText("Vision Meeting #3", "cancelled"),
		"Vision Meeting #3 is cancelled. No one was notified, and its reminders will not go out.",
	);
	assert.equal(statusSavedText("Vision Meeting #3", "ready"), "Vision Meeting #3: mark as ready is saved.");
});

test("the Held view and the Completed filter list only meetings that were held, and other filters do not narrow by occurrence", () => {
	assert.equal(listRequest({ ...DEFAULT_QUERY, type: "vision_meeting", status: "completed" }).heldOnly, true);
	assert.deepEqual(
		[
			listRequest({ ...DEFAULT_QUERY, window: "held" }).heldOnly,
			listRequest({ ...DEFAULT_QUERY, window: "held" }).window,
		],
		[true, "all"],
	);
	assert.equal(listRequest({ ...DEFAULT_QUERY, status: "cancelled" }).heldOnly, false);
	assert.equal(listRequest(DEFAULT_QUERY).heldOnly, false);
});

test("an invitation preview's RSVP button links to this app's RSVP preview page, the one link the preview frame opens", () => {
	const origin = "https://app.everyfield.test";
	const out = renderPreview({
		bodyHtml: "<p>Come along.</p><p>{{rsvp_link}}</p>",
		name: "Ana",
		hasMeeting: true,
		origin,
		churchName: "Harvest Point",
		mailingAddress: null,
	});
	assert.ok("html" in out, JSON.stringify(out));
	const href = [...out.html.matchAll(/href="([^"]+)"/g)].map(([, h]) => h).find((h) => h.includes("/rsvp/"));
	assert.equal(href, `${origin}/rsvp/preview`);
	assert.equal(isRsvpPreview(new URL(href), origin), true);
	assert.equal(isRsvpPreview(new URL("https://elsewhere.test/rsvp/preview"), origin), false);
	assert.equal(isRsvpPreview(new URL(`${origin}/unsubscribe/preview`), origin), false);
});

test("an RSVP an Admin corrected names that Admin and when, in the church's time", () => {
	const at = "2026-12-03T20:14:00.000Z";
	assert.match(
		rsvpSourceText({ rsvpSource: "admin", rsvpAt: at, rsvpBy: "Maria Lopez" }, "America/Chicago"),
		/^set by Maria Lopez, Thu Dec 3(, 2026)? · 2:14 PM CT$/,
	);
	assert.equal(
		rsvpSourceText({ rsvpSource: "admin", rsvpAt: null, rsvpBy: null }, "America/Chicago"),
		"set by an Admin",
	);
	assert.equal(rsvpSourceText({ rsvpSource: "token", rsvpAt: at, rsvpBy: null }, "America/Chicago"), "from their link");
});

test("INV-counts: the attendance caption counts all final records beyond the 12 displayed meetings", () => {
	assert.equal(attendanceCoverage({ held: 15, finalized: 13 }), "13 of 15 meetings have attendance recorded.");
	assert.equal(attendanceCoverage({ held: 3, finalized: 2 }), "2 of 3 meetings have attendance recorded.");
});
