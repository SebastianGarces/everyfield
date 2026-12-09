import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { mount } from "../evry/fake-dom.mts";

const { RegisterScreen } = await import("../../../apps/web/src/features/identity/RegisterScreen.tsx");

const KINDS = ["plant_precreation", "sending_church", "sending_network", "discovery"];

test("Register's account cards say church plant and never Playbook", async () => {
	globalThis.fetch = (async (url: string) => {
		assert.equal(String(url), "/api/auth/registration-options");
		return Response.json({ mode: "open", kinds: KINDS, invitation: { status: "unavailable" } });
	}) as typeof fetch;
	const at = await mount(RegisterScreen, { access: null, typed: "" });
	const lines = at.lines();
	await at.unmount();
	assert.ok(lines.includes("Set up your church plant, your people and your first steps."), lines.join("\n"));
	assert.deepEqual(
		lines.filter((line) => /playbook/i.test(line)),
		[],
	);
});

test("marketing copy says Playbook nowhere outside its revision note", () => {
	const copy = JSON.parse(readFileSync(new URL("../../../design/marketing-copy.json", import.meta.url), "utf8"));
	const { revision_note: _, ...rendered } = copy;
	assert.ok(_);
	assert.deepEqual(JSON.stringify(rendered).match(/playbook/gi), null);
});
