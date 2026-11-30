import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import type { WikiArticle } from "../../../packages/contracts/src/wiki/index.ts";
import { copyFrom, defaultCopyId, personalDefault, sourceRows } from "../../../apps/web/src/features/wiki/model.ts";

const GLOBAL = "00000000-0000-0000-0000-000000000000";
const CHURCH = "11111111-1111-4111-8111-111111111111";
const NETWORK = "22222222-2222-4222-8222-222222222222";
const OTHER = "33333333-3333-4333-8333-333333333333";

const article = (over: Partial<WikiArticle>): WikiArticle =>
	({
		sourceId: CHURCH,
		sourceKind: "church",
		hidden: false,
		state: "published",
		body: "Text",
		alternates: [
			{ sourceId: NETWORK, sourceKind: "network", state: "published", title: "T" },
			{ sourceId: GLOBAL, sourceKind: "global", state: "published", title: "T" },
		],
		...over,
	}) as WikiArticle;

const network = { kind: "organization", organizationId: NETWORK } as const;

test("INV-wiki-default-source: only a saved organization or Everyfield picks a Source; the plant's preferred source picks none", () => {
	const view = (chosen: object) =>
		({
			options: [
				{ kind: "global", organizationId: null, name: "Everyfield" },
				{ kind: "network", organizationId: NETWORK, name: "Acts Network" },
			],
			chosen,
			preferred: "Everyfield",
			plant: "Hope",
			lapsed: null,
		}) as Parameters<typeof personalDefault>[0];
	assert.equal(personalDefault(null), null);
	assert.equal(personalDefault(view({ kind: "preferred" })), null);
	assert.deepEqual(personalDefault(view({ kind: "global" })), { source: { kind: "global" }, name: "Everyfield" });
	assert.deepEqual(personalDefault(view(network)), { source: network, name: "Acts Network" });
});

test("INV-wiki-default-source: the Source dropdown names Everyfield's version Everyfield", () => {
	const rows = sourceRows(
		article({}),
		new Map([
			[CHURCH, "Grace Church"],
			[NETWORK, "Acts Network"],
		]),
	);
	assert.deepEqual(
		rows.map((row) => row.name),
		["Grace Church", "Acts Network", "Everyfield"],
	);
});

test("INV-wiki-default-source: an article opens on the default only when that Source has a published copy", () => {
	const fromNetwork = article({ sourceId: NETWORK, sourceKind: "network" });
	assert.equal(copyFrom(fromNetwork, network), fromNetwork);
	assert.equal(copyFrom(article({ sourceId: NETWORK, sourceKind: "network", state: "inherited" }), network), null);
	assert.equal(copyFrom(article({ sourceId: NETWORK, sourceKind: "network", hidden: true }), network), null);
	assert.equal(copyFrom(article({}), network), null, "another Source's copy is not the default's");
	const global = article({ sourceId: GLOBAL, sourceKind: "global" });
	assert.equal(copyFrom(global, { kind: "global" }), global);
	assert.equal(copyFrom(null, network), null);
});

test("INV-wiki-default-source: a named Source still marks the default when the article has its copy", () => {
	const preferred = article({});
	assert.equal(defaultCopyId(preferred, network), NETWORK);
	assert.equal(defaultCopyId(preferred, { kind: "global" }), GLOBAL);
	assert.equal(defaultCopyId(preferred, { kind: "organization", organizationId: OTHER }), null);
	assert.equal(defaultCopyId(preferred, null), null);
	const hiddenNetwork = article({
		alternates: [{ sourceId: GLOBAL, sourceKind: "global", state: "published", title: "T" }],
	});
	assert.equal(defaultCopyId(hiddenNetwork, network), null);
});
