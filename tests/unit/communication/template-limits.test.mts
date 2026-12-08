import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { templateDraft } from "../../../packages/contracts/src/communication/values.ts";
import { overLimitText, TEMPLATE_LIMIT } from "../../../apps/web/src/features/communication/model.ts";

const draft = (name: string, subject: string) => ({
	name,
	description: null,
	category: "announcement",
	subject,
	bodyHtml: "<p>Hello</p>",
});

test("AC: the template form caps name and subject at the server's limits", () => {
	assert.deepEqual(TEMPLATE_LIMIT, { name: 255, description: 1000, subject: 500 });
	assert.equal(templateDraft.safeParse(draft("n".repeat(255), "s".repeat(500))).success, true);
	assert.equal(templateDraft.safeParse(draft("n".repeat(256), "s".repeat(500))).success, false);
	assert.equal(templateDraft.safeParse(draft("n".repeat(255), "s".repeat(501))).success, false);
});

test("AC: an over-long template name or subject names that field and its limit before saving", () => {
	assert.equal(overLimitText("name", "n".repeat(255)), undefined);
	assert.equal(overLimitText("name", ` ${"n".repeat(255)} `), undefined);
	assert.equal(
		overLimitText("name", "n".repeat(256)),
		"The name can be up to 255 characters. Shorten it, then save again.",
	);
	assert.equal(overLimitText("subject", "s".repeat(500)), undefined);
	assert.equal(
		overLimitText("subject", "s".repeat(501)),
		"The subject can be up to 500 characters. Shorten it, then save again.",
	);
});
