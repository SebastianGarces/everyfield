import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath } from "node:url";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));

const attributeSelector = (selector: string) => (node: { attributes: Map<string, string> }) =>
	[...selector.matchAll(/\[([\w-]+)\]/g)].every(([, name]) => node.attributes.has(name!));

class FakeNode extends EventTarget {
	childNodes: FakeNode[] = [];
	parentNode: FakeNode | null = null;
	attributes = new Map<string, string>();
	style: Record<string, string> = {};
	nodeValue: string | null = null;
	constructor(
		public nodeName: string,
		public nodeType = 1,
	) {
		super();
	}
	get tagName() {
		return this.nodeName;
	}
	get ownerDocument() {
		return fakeDocument;
	}
	get textContent(): string {
		return this.nodeType === 3 ? (this.nodeValue ?? "") : this.childNodes.map((c) => c.textContent).join("");
	}
	set textContent(text: string) {
		this.childNodes = text ? [Object.assign(new FakeNode("#text", 3), { nodeValue: text, parentNode: this })] : [];
	}
	appendChild(child: FakeNode) {
		child.parentNode = this;
		this.childNodes.push(child);
		return child;
	}
	insertBefore(child: FakeNode, before: FakeNode | null) {
		child.parentNode = this;
		const at = before ? this.childNodes.indexOf(before) : -1;
		if (at < 0) this.childNodes.push(child);
		else this.childNodes.splice(at, 0, child);
		return child;
	}
	removeChild(child: FakeNode) {
		this.childNodes = this.childNodes.filter((c) => c !== child);
		child.parentNode = null;
		return child;
	}
	setAttribute(name: string, value: string) {
		this.attributes.set(name, String(value));
	}
	getAttribute(name: string) {
		return this.attributes.get(name) ?? null;
	}
	hasAttribute(name: string) {
		return this.attributes.has(name);
	}
	removeAttribute(name: string) {
		this.attributes.delete(name);
	}
	get options() {
		return this.childNodes.filter((c) => c.nodeName === "OPTION");
	}
	focus() {}
	closest() {
		return null;
	}
	all(): FakeNode[] {
		return this.childNodes.flatMap((c) => [c, ...c.all()]);
	}
}

const container = new FakeNode("DIV");
const fakeDocument = Object.assign(new EventTarget(), {
	nodeType: 9,
	createElement: (tag: string) => new FakeNode(tag.toUpperCase()),
	createElementNS: (_ns: string, tag: string) => new FakeNode(tag),
	createTextNode: (text: string) => Object.assign(new FakeNode("#text", 3), { nodeValue: text }),
	head: new FakeNode("HEAD"),
	body: new FakeNode("BODY"),
	querySelector: (selector: string) => container.all().find(attributeSelector(selector)) ?? null,
	querySelectorAll: (selector: string) => container.all().filter(attributeSelector(selector)),
});

let at = new URL("https://everyfield.test/settings/seats");
const entries: { url: URL; state: unknown }[] = [{ url: at, state: null }];
let index = 0;
const history = {
	get state() {
		return entries[index]?.state ?? null;
	},
	get length() {
		return entries.length;
	},
	pushState(state: unknown, _unused: string, href: string) {
		entries.splice(index + 1, entries.length, { url: new URL(href, at), state });
		index += 1;
		at = entries[index]!.url;
	},
	replaceState(state: unknown, _unused: string, href: string) {
		entries[index] = { url: new URL(href, at), state };
		at = entries[index]!.url;
	},
};
const location = {
	get pathname() {
		return at.pathname;
	},
	get search() {
		return at.search;
	},
	get hash() {
		return at.hash;
	},
	get origin() {
		return at.origin;
	},
	get href() {
		return at.href;
	},
};

const events = new EventTarget();
Object.assign(globalThis, {
	window: globalThis,
	self: globalThis,
	location,
	history,
	addEventListener: events.addEventListener.bind(events),
	removeEventListener: events.removeEventListener.bind(events),
	dispatchEvent: events.dispatchEvent.bind(events),
	document: fakeDocument,
	HTMLIFrameElement: class {},
	HTMLFormElement: class {},
	DocumentFragment: class extends FakeNode {
		constructor() {
			super("#document-fragment", 11);
		}
	},
	HTMLSelectElement: class {
		get value() {
			return "";
		}
		set value(_value: string) {}
	},
	getComputedStyle: () => ({ animationName: "none" }),
	matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
	IS_REACT_ACT_ENVIRONMENT: true,
});

const WORKSPACE = { kind: "plant", id: "00000000-0000-4000-8000-000000000001" } as const;
const sent: { op: unknown; command: unknown }[] = [];
let answeredRole: "member" | "admin" | null = null;
mock.module(new URL("../../../apps/web/src/features/identity/seats/actions.ts", import.meta.url).href, {
	exports: {
		runSeatCommand: async (op: unknown, command: { input: { recipientEmail: string; role: "member" | "admin" } }) => {
			sent.push({ op, command });
			return {
				status: "ok",
				value: {
					invitation: {
						status: "pending",
						invitationId: "00000000-0000-4000-8000-000000000009",
						subject: { purpose: "seat", workspace: WORKSPACE, role: answeredRole ?? command.input.role },
						revision: "1",
						inviterDescription: "Pat Owner",
						workspaceName: "Grace Church",
						sentAt: "2026-12-05T05:00:00.000Z",
						expiresAt: "2027-01-04T05:00:00.000Z",
						recipientEmail: command.input.recipientEmail,
						resendAvailableAt: "2026-12-05T05:01:00.000Z",
						code: "K7M2QX",
					},
				},
			};
		},
	},
});

const { createRoot } = web("react-dom/client");
const { act, createElement } = web("react");
const { SeatsScreen } = await import("../../../apps/web/src/features/identity/seats/SeatsScreen.tsx");
const leave = await import("../../../apps/web/src/components/save/leave.ts");

type Props = Record<string, ((...args: unknown[]) => void) | unknown>;
const propsOf = (node: FakeNode) =>
	(node as unknown as Record<string, Props>)[Object.keys(node).find((k) => k.startsWith("__reactProps$"))!]!;
const settled = () => new Promise((resolve) => setImmediate(resolve));

const initial = {
	workspace: WORKSPACE,
	kind: "plant",
	workspaceName: "Grace Church",
	canManage: true,
	revision: "1",
	zone: "America/Chicago",
	origin: "https://everyfield.test",
	roster: { workspace: WORKSPACE, items: [], next: null, completeness: "complete" },
	invitations: { workspace: WORKSPACE, items: [], next: null, completeness: "complete", used: [] },
};

test("the Seats invite form holds the page while a typed address is unsent, and lets go once it is emptied or sent", async () => {
	const root = createRoot(container);
	const form = () => container.all().find((n) => n.tagName === "FORM")!;
	const email = () => container.all().find((n) => n.tagName === "INPUT" && propsOf(n).name === "email")!;
	const held = () => form().hasAttribute("data-leave-hold") && form().hasAttribute("data-unsaved");
	const type = (value: string) =>
		act(async () => (propsOf(email()).onChange as (e: unknown) => void)({ target: { value } }));
	const asksBeforeLeaving = () => {
		let left = 0;
		leave.leavePage(() => left++);
		const request = leave.leaveRequestNow();
		request?.stay();
		assert.equal(left, request === null ? 1 : 0, "the page leaves at once only when nothing is held");
		return request !== null;
	};
	const errored = console.error;
	console.error = () => {};
	try {
		await act(async () => root.render(createElement(SeatsScreen, { initial })));
		assert.equal(held(), false, "an empty form holds nothing");
		assert.equal(asksBeforeLeaving(), false);

		await type("   ");
		assert.equal(held(), false, "spaces alone are not an address");

		await type("new.person@example.test");
		assert.equal(held(), true, "a typed address marks the form unsaved and held");
		assert.equal(
			(history.state as { efLeaveGuard?: boolean } | null)?.efLeaveGuard,
			true,
			"typing arms the Back guard",
		);
		assert.equal(asksBeforeLeaving(), true, "leaving now asks first");
		assert.equal(propsOf(email()).value, "new.person@example.test", "staying keeps the address");

		await type("");
		assert.equal(held(), false, "emptying the field drops the hold");
		assert.equal(asksBeforeLeaving(), false);

		await type("new.person@example.test");
		assert.equal(held(), true);
		await act(async () => {
			(propsOf(form()).onSubmit as (e: unknown) => void)({ preventDefault() {} });
			await settled();
		});
		await act(settled);
		assert.equal(sent.length, 1, "the invitation was sent");
		assert.equal(propsOf(email()).value, "", "the sent address leaves the field");
		assert.match(container.textContent, /Code\s*K7M2QX/, "the confirmation shows the code");
		assert.ok(container.textContent.includes("https://everyfield.test/join/K7M2QX"), "and the link that carries it");
		assert.equal(held(), false, "a sent invitation drops the hold");
		assert.equal(asksBeforeLeaving(), false, "and leaving asks nothing");
		await act(async () => root.unmount());
	} finally {
		console.error = errored;
	}
});

const hrefsIn = (node: FakeNode) =>
	node
		.all()
		.filter((n) => n.tagName === "A")
		.map((n) => n.getAttribute("href"));

async function sendInvitation(root: { render: (e: unknown) => void }, data: typeof initial, role: "member" | "admin") {
	answeredRole = role;
	const form = () => container.all().find((n) => n.tagName === "FORM")!;
	const email = () => container.all().find((n) => n.tagName === "INPUT" && propsOf(n).name === "email")!;
	await act(async () => root.render(createElement(SeatsScreen, { initial: data })));
	await act(async () =>
		(propsOf(email()).onChange as (e: unknown) => void)({ target: { value: `new.${role}@example.test` } }),
	);
	await act(async () => {
		(propsOf(form()).onSubmit as (e: unknown) => void)({ preventDefault() {} });
		await settled();
	});
	await act(settled);
}

test("after an Owner or Admin sends a Member invitation from a church plant's Seats, they are offered a first task for that invitee; an Admin invitation offers none", async () => {
	const errored = console.error;
	console.error = () => {};
	try {
		for (const role of ["member", "admin"] as const) {
			const root = createRoot(container);
			await sendInvitation(root, initial, role);
			const offered = container.textContent.includes("Give them a first task");
			assert.equal(offered, role === "member", `${role} invitation`);
			const links = hrefsIn(container).filter((h) => h?.startsWith("/tasks"));
			assert.deepEqual(links, role === "member" ? ["/tasks?invitee=00000000-0000-4000-8000-000000000009"] : []);
			assert.doesNotMatch(container.textContent, /note|message to/i, "no personal note anywhere in the offer");
			await act(async () => root.unmount());
		}
		const root = createRoot(container);
		await sendInvitation(root, { ...initial, kind: "sending_church" }, "member");
		assert.equal(container.textContent.includes("Give them a first task"), false, "organizations have no tasks");
		await act(async () => root.unmount());
	} finally {
		answeredRole = null;
		console.error = errored;
	}
});

test("INV-seats: Send again creates an invitation with the workspace revision and replaces the expired row", async () => {
	const root = createRoot(container);
	const expired = {
		status: "expired",
		invitationId: "00000000-0000-4000-8000-000000000003",
		subject: { purpose: "seat", workspace: WORKSPACE, role: "admin" },
		recipientEmail: "renew@example.test",
		revision: "7",
		expiresAt: "2026-09-30T09:00:00.000Z",
		code: null,
		delivery: { state: "not_sent", reason: "failed" },
	};
	const before = sent.length;
	try {
		await act(async () =>
			root.render(
				createElement(SeatsScreen, {
					initial: { ...initial, invitations: { ...initial.invitations, items: [expired] } },
				}),
			),
		);
		const again = container.all().find((n) => n.tagName === "BUTTON" && n.textContent === "Send again");
		assert.ok(again);
		await act(async () => {
			(propsOf(again).onClick as () => void)();
			await settled();
		});
		assert.equal(sent.length, before + 1);
		const call = sent[before]!;
		assert.equal(call.op, "invite");
		assert.deepEqual(call.command, {
			requestKey: (call.command as { requestKey: string }).requestKey,
			expectedRevision: "1",
			input: { workspace: WORKSPACE, recipientEmail: "renew@example.test", role: "admin" },
		});
		assert.doesNotMatch(container.textContent, /Send again|expired/);
		assert.match(container.textContent, /K7M2QX/);
		assert.match(container.textContent, /Sending/);
	} finally {
		await act(async () => root.unmount());
	}
});
