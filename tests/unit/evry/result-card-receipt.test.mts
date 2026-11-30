import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { mount } from "./fake-dom.mts";

const { ResultCard } = await import("../../../apps/web/src/features/evry/conversation/ResultCard.tsx");

const FILE = "11111111-1111-4111-8111-111111111111";
const PERSON = "22222222-2222-4222-8222-222222222222";
const WHEN = "Sat, Nov 28, 2026, 11:00 AM CST";

const receipt = (count: number) => ({
	operation: "people.getImportReceipt",
	status: "available",
	rows: [
		{
			kind: "file",
			id: FILE,
			label: "partial",
			fields: {
				requestKey: "import-2026-11-28",
				importedAt: WHEN,
				created: String(count - 1),
				skipped: "0",
				failed: "1",
				remaining: "0",
			},
		},
		...Array.from({ length: count }, (_, n) =>
			n === count - 1
				? [
						{
							kind: "import",
							id: String(n + 2),
							label: "failed",
							fields: { status: "failed", personId: null, reason: "email: the email address is not valid" },
						},
					]
				: [
						{
							kind: "import",
							id: String(n + 2),
							label: "created",
							fields: { status: "created", personId: PERSON, reason: null },
						},
						{ kind: "person", id: PERSON, label: "Imported person", fields: { row: String(n + 2) } },
					],
		).flat(),
	],
	total: count,
	page: 1,
	next: null,
	completeness: "complete",
	exclusions: ["contact values"],
});

test("INV-result-card-import-receipt: the header count, the Show all count and the rows it lists agree, and the summary keeps its church-local time", async () => {
	const card = await mount(ResultCard, {
		operation: "people.getImportReceipt",
		result: receipt(8),
		originalTotal: null,
		photos: {},
	});
	const header = card.byTag("HEADER")[0]?.textContent ?? "";
	const items = () => card.byTag("LI").map((n) => n.textContent);
	const rows = () => items().filter((text) => /^Row \d+/.test(text));
	assert.match(header, /8 rows$/);
	assert.equal(rows().length, 6);
	await card.click("Show all 8");
	assert.equal(rows().length, 8);
	assert.equal(items().length, 9);
	assert.ok(items()[0]!.startsWith("Import partly complete"), items()[0]);
	assert.ok(items()[0]!.includes(WHEN), items()[0]);
	assert.equal(card.text().includes("UTC"), false);
	await card.unmount();
});
