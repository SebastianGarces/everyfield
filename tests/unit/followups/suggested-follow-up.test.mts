import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { mock, test } from "node:test";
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
	getBoundingClientRect: () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }),
});
Object.assign(document, {
	body,
	documentElement: document.createElement("html"),
	defaultView: globalThis,
	querySelectorAll: () => [],
	getElementById: () => body,
	createTreeWalker: () => ({ nextNode: () => null }),
});
const Fake = body.constructor as new (name: string, type: number) => object;
Object.assign(globalThis, {
	DocumentFragment: class extends Fake {
		constructor() {
			super("#document-fragment", 11);
		}
	},
	HTMLTextAreaElement: Control,
	HTMLInputElement: Control,
	HTMLSelectElement: Control,
	HTMLElement: Control,
	NodeFilter: {},
	getComputedStyle: () => ({ getPropertyValue: () => "" }),
	MutationObserver: class {
		observe() {}
		disconnect() {}
	},
	fetch: async () => new Response(JSON.stringify({ status: "ok", value: [] })),
});

const PERSON = { id: "7b0c2a5e-1d3f-4e6a-9b8c-0d1e2f3a4b5c", label: "Maria Lopez" };
type Input = { personId: string; title?: string; due: unknown; assigneeIds: string[] };
const sent: { requestKey: string; input: Input }[] = [];
let answer: () => Promise<unknown> = async () => created("Call Maria about the core group dinner");
const created = (title: string) => ({
	status: "ok",
	value: {
		task: {
			id: "5e4d3c2b-1a09-4f8e-8d7c-6b5a49382716",
			revision: "1",
			title,
			status: "not_started",
			due: { kind: "undated" },
			overdue: false,
			managed: null,
			relation: { kind: "person", id: PERSON.id, label: PERSON.label },
			followUpOwners: [],
			assignees: [],
		},
	},
});

mock.module(new URL("../../../apps/web/src/features/followups/actions.ts", import.meta.url).href, {
	exports: {
		createFollowUp: (requestKey: string, input: Input) => {
			sent.push({ requestKey, input });
			return answer();
		},
		recordOutcome: () => assert.fail("no contact is recorded"),
		correctOutcome: () => assert.fail("no contact is corrected"),
		assignFollowUp: () => assert.fail("no owner changes"),
	},
});
const { PersonFollowUps } = await import("../../../apps/web/src/features/followups/PersonFollowUps.tsx");
const { suggestedTitle, TITLE_MAX } = await import("../../../apps/web/src/features/followups/duties.tsx");

type Node = Parameters<typeof propsOf>[0];
const nodes = () => (body as unknown as { all(): Node[] }).all();
const titleInput = () => nodes().find((n) => n.tagName === "INPUT" && propsOf(n).type === undefined);
const initial = { history: null, obligations: { items: [], next: null }, duties: { items: [], next: null } };
const NEXT_STEPS = "Call Maria about the core group dinner\nThen send her the launch team covenant.";

async function suggest(nextSteps: string | null) {
	sent.length = 0;
	let closed = 0;
	const props = {
		initial,
		person: PERSON,
		accountId: "11111111-1111-4111-8111-111111111111",
		admin: true,
		live: true,
		suggestion: nextSteps,
		onSuggestionClose: () => closed++,
	};
	const page = await mount(PersonFollowUps, props);
	const cancel = () =>
		page.run(() => {
			const button = nodes().find((n) => n.tagName === "BUTTON" && n.textContent.trim() === "Cancel");
			assert.ok(button, `a Cancel button in: ${body.textContent}`);
			propsOf(button).onClick?.({});
		});
	const submit = () =>
		page.run(() => {
			const form = nodes().find((n) => n.tagName === "FORM");
			assert.ok(form, `a form in: ${body.textContent}`);
			propsOf(form).onSubmit?.({ preventDefault() {} });
		});
	const type = (value: string) =>
		page.run(() => {
			const input = titleInput();
			assert.ok(input, `a title field in: ${body.textContent}`);
			propsOf(input).onChange?.({ target: { value } });
		});
	const close = async () => {
		await page.update({ ...props, suggestion: null });
	};
	return { page, cancel, submit, type, close, closed: () => closed };
}

test("a suggested follow-up opens prefilled from the first line of the next steps and sends nothing", async () => {
	const { page, cancel, close, closed } = await suggest(NEXT_STEPS);
	assert.match(body.textContent!, /suggested from the interview’s next steps/);
	assert.equal(propsOf(titleInput()!).value, "Call Maria about the core group dinner");
	await cancel();
	assert.equal(closed(), 1, "Cancel closes the suggestion");
	await close();
	assert.equal(titleInput(), undefined, "the dialog is gone");
	assert.equal(sent.length, 0, "opening and cancelling create nothing");
	assert.match(page.text(), /No open follow-up/, "the card still lists no follow-up");
	await page.unmount();
});

test("saving a suggested follow-up sends one createFollowUp for the person with the edited title, however often it is chosen", async () => {
	let finish: (r: unknown) => void = () => {};
	answer = () => new Promise((resolve) => (finish = resolve));
	const { page, type, submit, closed } = await suggest(NEXT_STEPS);
	await type("Call Maria before Sunday");
	await submit();
	await submit();
	await submit();
	assert.equal(sent.length, 1, "one save sends one request");
	assert.equal(sent[0]!.input.personId, PERSON.id);
	assert.equal(sent[0]!.input.title, "Call Maria before Sunday");
	assert.deepEqual(sent[0]!.input.due, { kind: "undated" });
	await page.run(() => finish(created("Call Maria before Sunday")));
	assert.equal(sent.length, 1);
	assert.equal(closed(), 1, "a saved follow-up closes the dialog");
	assert.match(page.text(), /Call Maria before Sunday/, "the follow-up shows on the card without a reload");
	await page.unmount();
});

test("no suggestion opens no dialog", async () => {
	const { page } = await suggest(null);
	assert.equal(titleInput(), undefined);
	assert.equal(sent.length, 0);
	await page.unmount();
});

test("the suggested title is the first non-empty line, with spaces collapsed", () => {
	assert.equal(suggestedTitle("\n\n   Pray   with the\tfamily  \nsecond line"), "Pray with the family");
	assert.equal(suggestedTitle(" \n \n"), "");
});

test("a first line at the title limit is kept whole; a longer one is cut at a word and marked", () => {
	const exact = `${"word ".repeat(TITLE_MAX).slice(0, TITLE_MAX - 1)}s`;
	assert.equal(exact.length, TITLE_MAX);
	assert.equal(suggestedTitle(exact), exact);

	const long = "Meet with Maria and her husband ".repeat(30);
	const title = suggestedTitle(long);
	assert.ok(title.length <= TITLE_MAX, `${title.length} fits ${TITLE_MAX}`);
	assert.ok(title.endsWith("…"));
	assert.ok(long.startsWith(title.slice(0, -1)), "it is the start of the line");
	assert.ok(!title.slice(0, -1).endsWith(" "));

	const unbroken = "x".repeat(TITLE_MAX * 3);
	assert.equal(suggestedTitle(unbroken), `${"x".repeat(TITLE_MAX - 1)}…`);
});
