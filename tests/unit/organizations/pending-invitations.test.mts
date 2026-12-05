import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { mount, propsOf } from "../evry/fake-dom.mts";

class Control {
	get value() {
		return "";
	}
	set value(_: string) {}
}
const body = document.createElement("div");
Object.assign(Object.getPrototypeOf(body), {
	insertAdjacentElement() {},
	querySelectorAll: () => [],
	hasAttribute: () => false,
	remove() {},
	children: [],
});
Object.assign(document, {
	body,
	documentElement: document.createElement("html"),
	defaultView: globalThis,
	querySelectorAll: () => [],
	getElementById: () => body,
	createTreeWalker: () => ({ nextNode: () => null }),
});
Object.assign(globalThis, {
	HTMLTextAreaElement: Control,
	HTMLInputElement: Control,
	HTMLElement: Control,
	NodeFilter: {},
	getComputedStyle: () => ({ getPropertyValue: () => "" }),
	matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
	MutationObserver: class {
		observe() {}
		disconnect() {}
	},
});

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { createElement } = web("react");
const { Connections } = await import("../../../apps/web/src/features/organizations/Connections.tsx");

const id = (n: number) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, "0")}`;
const plant = { kind: "plant", id: id(1) };
const network = { kind: "organization", id: id(3), organizationKind: "sending_network" };
const NAMES: Record<string, string> = { [id(1)]: "Harvest Point", [id(3)]: "Hill Country Network" };
const nameOf = (endpoint: { id: string }) => NAMES[endpoint.id] ?? "an organization";
const invitation = {
	status: "pending",
	invitationId: id(10),
	pair: { kind: "plant", subject: plant, organization: network },
	revision: "1",
	expiresAt: "2027-01-04T01:00:00Z",
	inviterDescription: "Harvest Point",
};
const data = (pending: unknown[]) => ({
	history: {
		status: "available",
		scope: { plant },
		activeRelationships: [],
		items: [],
		next: null,
		completeness: "complete",
	},
	pending,
	received: [],
	sharing: {},
	discovery: {},
	foundations: {},
	withdrawn: [],
});
type Node = Parameters<typeof propsOf>[0];
const press = (page: Awaited<ReturnType<typeof mount>>, label: string) =>
	page.run(() => {
		const found = (body as unknown as Node).all().find((n) => n.tagName === "BUTTON" && n.textContent.trim() === label);
		assert.ok(found, `${label} in: ${body.textContent}`);
		return propsOf(found).onClick?.({ preventDefault() {}, defaultPrevented: false });
	});

test("a church plant's Owner presses Resend on a pending invitation and sees who it went to and the day the new link stops working", async () => {
	const sent: unknown[] = [];
	const page = await mount(Connections, {
		side: "subject",
		load: async () => data([invitation]),
		initial: data([invitation]),
		readMore: async () => assert.fail("no more history"),
		canManage: true,
		nameOf,
		zone: "America/Chicago",
		run: async () => assert.fail("nothing is withdrawn"),
		send: async (_operation: string, command: unknown) => {
			sent.push(command);
			return { invitation: { ...invitation, revision: "2", expiresAt: "2027-01-05T03:00:00Z" }, mailDelayed: false };
		},
		end: async () => null,
		invite: { targets: [], readDisclosure: async () => null, expectedRevision: "1" },
	});
	await page.click("Resend");
	assert.equal(sent.length, 1);
	assert.ok(
		page.text().includes("A new link went to Hill Country Network. It now works until Jan 4, 2027."),
		page.text(),
	);
	assert.ok(page.text().includes("Pending, expires Jan 4, 2027"), page.text());
	await page.unmount();
});

test("a church plant's Owner presses Withdraw: nothing is withdrawn until they confirm, Cancel keeps it pending, and confirming says it was withdrawn", async () => {
	const ran: [string, unknown][] = [];
	let pending = [invitation];
	const page = await mount(Connections, {
		side: "subject",
		load: async () => data(pending),
		initial: data(pending),
		readMore: async () => assert.fail("no more history"),
		canManage: true,
		nameOf,
		zone: "America/Chicago",
		run: async (operation: string, command: unknown) => {
			ran.push([operation, command]);
			pending = [];
			return { status: "committed" };
		},
		send: async () => assert.fail("nothing is resent"),
		end: async () => null,
		invite: { targets: [], readDisclosure: async () => null, expectedRevision: "1" },
	});
	await page.click("Withdraw");
	assert.ok(body.textContent!.includes("Withdraw the invitation to Hill Country Network?"), body.textContent!);
	assert.equal(ran.length, 0, "opening the confirmation withdraws nothing");
	await press(page, "Cancel");
	assert.equal(ran.length, 0);
	assert.ok(page.text().includes("Pending, expires"));
	await page.click("Withdraw");
	await press(page, "Withdraw invitation");
	assert.deepEqual(
		ran.map(([operation]) => operation),
		["associations.revokeInvitation"],
	);
	assert.ok(
		page.text().includes("The invitation to Hill Country Network was withdrawn. Its link no longer works."),
		page.text(),
	);
	assert.equal(page.text().includes("Pending, expires"), false);
	await page.unmount();
});
