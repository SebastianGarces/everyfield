import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { mount, propsOf } from "../evry/fake-dom.mts";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { createElement, useState } = web("react");
const { Field, Input, Textarea } = await import("../../../packages/ui/src/controls/index.ts");

type Mounted = Awaited<ReturnType<typeof mount>>;

const control = (view: Mounted) => {
	const found = view.all().find((n) => n.tagName === "INPUT" || n.tagName === "TEXTAREA");
	if (!found) throw Error(`no control in: ${view.text()}`);
	return found;
};

const line = (view: Mounted) => {
	const found = view.all().find((n) => n.getAttribute("aria-live") === "polite" && n.tagName === "P");
	if (!found) throw Error(`no limit line in: ${view.text()}`);
	return found;
};

const type = (view: Mounted, value: string) =>
	view.run(() => propsOf(control(view)).onChange?.({ currentTarget: { value }, target: { value } }));

const paste = (view: Mounted, before: string, pasted: string, after: string) =>
	view.run(() => {
		const target = { value: before, selectionStart: before.length, selectionEnd: before.length };
		propsOf(control(view)).onPaste?.({ currentTarget: target, target, clipboardData: { getData: () => pasted } });
		return propsOf(control(view)).onChange?.({ currentTarget: { value: after }, target: { value: after } });
	});

function Controlled({ as, label }: { as: unknown; label?: string }) {
	const [value, setValue] = useState("");
	const box = createElement(as, {
		maxLength: 200,
		value,
		onChange: (event: { currentTarget: { value: string } }) => setValue(event.currentTarget.value),
	});
	return label ? createElement(Field, { label, hint: "Shown on the card." }, box) : box;
}

for (const [name, as] of [
	["Input", Input],
	["Textarea", Textarea],
] as const) {
	test(`AC: a ${name} with a limit shows nothing below 90%, a live count near the limit, and names the limit at it`, async () => {
		const view = await mount(Controlled, { as });
		const describedBy = control(view).getAttribute("aria-describedby") ?? "";
		assert.ok(describedBy.split(" ").includes(line(view).getAttribute("id") ?? "missing"));
		assert.equal(line(view).textContent, "");

		await type(view, "a".repeat(179));
		assert.equal(line(view).textContent, "");

		await type(view, "a".repeat(190));
		assert.equal(line(view).textContent, "190 / 200");

		await type(view, "a".repeat(200));
		assert.equal(line(view).textContent, "200 characters is the limit.");

		await type(view, "a".repeat(200));
		assert.equal(line(view).textContent, "200 characters is the limit.");

		await type(view, "a".repeat(20));
		assert.equal(line(view).textContent, "");
		await view.unmount();
	});

	test(`AC: a ${name} says a paste over its limit was cut, and stops saying it once the text is shorter`, async () => {
		const view = await mount(Controlled, { as });
		await paste(view, "Hello ", "b".repeat(400), "Hello " + "b".repeat(194));
		assert.equal(line(view).textContent, "Pasted text was cut to 200 characters.");

		await type(view, "Hello " + "b".repeat(193));
		assert.equal(line(view).textContent, "199 / 200");

		await type(view, "Hello " + "b".repeat(194));
		assert.equal(line(view).textContent, "200 characters is the limit.");

		await type(view, "");
		await paste(view, "", "c".repeat(200), "c".repeat(200));
		assert.equal(line(view).textContent, "200 characters is the limit.");
		await view.unmount();
	});

	test(`AC: a ${name} inside a Field keeps the hint and adds the limit line to its description`, async () => {
		const view = await mount(Controlled, { as, label: "Title" });
		const ids = (control(view).getAttribute("aria-describedby") ?? "").split(" ");
		const hint = view.all().find((n) => n.textContent === "Shown on the card." && n.tagName === "P");
		assert.ok(ids.includes(hint?.getAttribute("id") ?? "missing"));
		assert.ok(ids.includes(line(view).getAttribute("id") ?? "missing"));
		await type(view, "a".repeat(200));
		assert.equal(line(view).textContent, "200 characters is the limit.");
		await view.unmount();
	});
}

test("AC: an uncontrolled field counts from its default value", async () => {
	const view = await mount(Input, { maxLength: 10, defaultValue: "123456789" });
	assert.equal(line(view).textContent, "9 / 10");
	await type(view, "1234567890");
	assert.equal(line(view).textContent, "10 characters is the limit.");
	await view.unmount();
});

test("AC: a field without a limit renders no limit line", async () => {
	const view = await mount(Input, { defaultValue: "x" });
	assert.equal(
		view.all().some((n) => n.getAttribute("aria-live") === "polite"),
		false,
	);
	await view.unmount();
});
