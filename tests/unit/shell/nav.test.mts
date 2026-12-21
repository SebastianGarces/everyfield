import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { shellNav, type NavViewer } from "../../../apps/web/src/features/shell/nav.ts";

const labels = (viewer: NavViewer) => {
	const nav = shellNav(viewer);
	return { links: [...nav.main, ...nav.pages].map((link) => link.label), guide: nav.guide };
};

test("an account with no church yet is offered only the way back to setting one up: no Wiki, Documents or Guide", () => {
	assert.deepEqual(labels({ context: "pending" }), { links: ["Set up your church"], guide: false });
});

test("once the account creates or joins a church, every seat sees Wiki and the Guide", () => {
	for (const role of ["owner", "admin", "member"] as const) {
		const { links, guide } = labels({ context: "plant", role });
		assert.ok(links.includes("Wiki"), role);
		assert.equal(guide, true, role);
	}
});

test("a signed-up account without a seat keeps Wiki, which it can read", () => {
	assert.deepEqual(labels({ context: "account", residencyLinked: false }), {
		links: ["Wiki", "Documents"],
		guide: true,
	});
	assert.deepEqual(labels({ context: "account", residencyLinked: true }), {
		links: ["My residency", "Wiki", "Documents"],
		guide: true,
	});
});

test("a Discovery planter has a home, the Wiki and Documents, and sees the church pages that open when they start one", () => {
	assert.deepEqual(labels({ context: "account", residencyLinked: false, discovery: true }), {
		links: [
			"Home",
			"Wiki",
			"Documents",
			"People",
			"Meetings",
			"Messages",
			"Tasks",
			"Ministries",
			"Launch",
			"Plant Intelligence",
		],
		guide: true,
	});
	assert.equal(
		shellNav({ context: "account", residencyLinked: false, discovery: true }).main[0]?.href,
		"/my-discovery",
	);
});

test("Messages shows in the church nav for an Owner and an Admin, and not for a Member", () => {
	for (const role of ["owner", "admin"] as const) {
		const { main, pages } = shellNav({ context: "plant", role });
		assert.deepEqual(
			main.map((link) => link.label),
			["Overview", "People", "Meetings", "Tasks", "Ministries", "Wiki"],
		);
		assert.deepEqual(
			pages.map((link) => link.href),
			["/intelligence", "/launch", "/communication", "/documents"],
		);
		assert.equal(pages[2]?.label, "Messages");
	}
	assert.deepEqual(labels({ context: "plant", role: "member" }), {
		links: ["Overview", "People", "Meetings", "Tasks", "Ministries", "Wiki", "Launch", "Documents"],
		guide: true,
	});
});
