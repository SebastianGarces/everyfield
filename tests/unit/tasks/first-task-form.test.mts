import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath } from "node:url";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");

mock.module(new URL("../../../apps/web/src/components/save/parts.tsx", import.meta.url).href, {
	exports: {
		RecordDialog: ({ title, description, action, children }: Record<string, unknown>) =>
			createElement(
				"form",
				null,
				createElement("h2", null, title),
				createElement("p", null, description),
				children,
				action,
			),
	},
});
mock.module(new URL("../../../apps/web/src/features/tasks/actions.ts", import.meta.url).href, {
	exports: { createTask: async () => null, editTask: async () => null },
});
const { TaskDialog } = await import("../../../apps/web/src/features/tasks/TaskDialog.tsx");

const viewer = { accountId: "11111111-1111-4111-8111-111111111111", role: "owner", name: "Pat Owner" };
const render = (form: unknown) =>
	renderToStaticMarkup(
		createElement(TaskDialog, { form, latest: null, viewer, wait: null, onClose() {}, onCommit() {} }),
	) as string;
const labels = (markup: string) => [...markup.matchAll(/<label[^>]*>([^<]+)</g)].map((m) => m[1]?.trim());
const text = (markup: string) =>
	markup
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ")
		.trim();

test("Give them a first task opens New task with the invitee as the waiting assignee, the usual fields and no note field", () => {
	const markup = render({
		kind: "edit",
		task: null,
		invitee: { invitationId: "22222222-2222-4222-8222-222222222222", email: "sam.rivera@example.test" },
	});
	assert.match(
		text(markup),
		/^New task A first task for sam\.rivera@example\.test\. It becomes theirs when they join\./,
	);
	assert.match(
		text(markup),
		/Assigned to sam\.rivera@example\.test Waiting for them to join\. Nobody else holds it until then\./,
	);
	assert.deepEqual(labels(markup), ["Title", "Description", "Due", "Assigned to", "Priority", "Category", "Linked to"]);
	assert.doesNotMatch(markup, /note|message/i, "no personal note or message field (D-3736)");
	assert.equal([...markup.matchAll(/<textarea/g)].length, 2, "the only free text fields are the title and description");
	assert.doesNotMatch(markup, /Pat Owner/, "the creator is not put in as assignee");
});

test("an ordinary New task still starts assigned to its creator", () => {
	const markup = render({ kind: "edit", task: null });
	assert.match(text(markup), /Say what needs doing\. Everything else is optional\./);
	assert.doesNotMatch(text(markup), /Waiting for them to join/);
});
