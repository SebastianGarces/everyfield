import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
Object.assign(globalThis, {
	window: globalThis,
	document: { activeElement: null },
	HTMLIFrameElement: class {},
	IS_REACT_ACT_ENVIRONMENT: true,
});
const { createRoot } = web("react-dom/client");
const { act, createElement } = web("react");
const { previewMatches, matchReason, usePreviewMatch } =
	await import("../../../apps/web/src/features/people/import-export/preview-matches.ts");

test("BUG-501a7c4d8: returning to CSV matches reuses directory and off-page results only within this preview", async (t) => {
	const requests: string[] = [];
	const maria = { id: "maria", stage: "core_group", email: "maria@example.org", phone: "555-1234" };
	t.mock.method(globalThis, "fetch", async (url: string) => {
		const what = new URL(url, "https://example.org").searchParams.get("what");
		requests.push(String(what));
		return Response.json(
			what === "view"
				? { data: { kind: "list", page: { items: [maria, { id: "ana", stage: "launch_team" }] } } }
				: { status: "ok", value: { person: { id: "james", stage: "following_up" } } },
		);
	});
	const root = createRoot(
		Object.assign(new EventTarget(), {
			nodeType: 1,
			nodeName: "DIV",
			tagName: "DIV",
			ownerDocument: new EventTarget(),
		}),
	);
	const visible = new Map<string, ReturnType<typeof usePreviewMatch>>();
	function Match({ id, review }: { id: string; review: ReturnType<typeof previewMatches> }) {
		visible.set(id, usePreviewMatch(review, id));
		return null;
	}
	const review = previewMatches();
	for (let visit = 0; visit < 2; visit++) {
		visible.clear();
		await act(async () =>
			root.render(["maria", "ana", "james"].map((id) => createElement(Match, { id, key: id, review }))),
		);
		assert.deepEqual(
			[...visible.values()].map((v) => v?.stage),
			["Core group", "Launch team", "Following up"],
		);
		assert.equal(
			matchReason({ email: "MARIA@example.org", phone: "5551234" }, visible.get("maria")),
			"email and phone",
		);
		assert.equal(matchReason({ email: "other@example.org", phone: "5551234" }, visible.get("maria")), "phone");
		assert.deepEqual(requests, ["view", "person"]);
		await act(async () => root.render(null));
	}
	maria.stage = "leader";
	await act(async () => root.render(createElement(Match, { id: "maria", review: previewMatches() })));
	assert.equal(visible.get("maria")?.stage, "Leader");
	assert.deepEqual(requests, ["view", "person", "view"]);
	await act(async () => root.unmount());
});
