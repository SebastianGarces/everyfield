import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath } from "node:url";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
mock.module(new URL("../../../apps/web/src/features/notifications/actions.ts", import.meta.url).href, {
	namedExports: { markRead: mock.fn(), markSelectedRead: mock.fn(), markAllVisibleRead: mock.fn() },
});
const { NotificationsProvider, useAreas } = await import("../../../apps/web/src/features/notifications/feed.tsx");

Object.assign(globalThis, {
	window: globalThis,
	document: new EventTarget(),
	HTMLIFrameElement: class {},
	IS_REACT_ACT_ENVIRONMENT: true,
});
const { createRoot } = web("react-dom/client");
const { act, createElement } = web("react");
test("BUG-0c33b7d: By area offers retry after a filtered feed's global read fails and restores both counts", async (t) => {
	let failed = true;
	t.mock.method(globalThis, "fetch", async () => {
		if (failed) return new Response(null, { status: 500 });
		const items = ["meeting_reminder", "task_due", "task_due"].map((category, id) => ({
			id: String(id),
			category,
			read: false,
		}));
		return Response.json({
			status: "ok",
			value: { feed: { items, nextCursor: null }, revision: "1", unread: 3, at: 1 },
		});
	});
	let areas: ReturnType<typeof useAreas>;
	const counts = () => areas.counts;
	function Filtered() {
		areas = useAreas(1);
		return null;
	}
	const root = createRoot(
		Object.assign(new EventTarget(), {
			nodeType: 1,
			nodeName: "DIV",
			tagName: "DIV",
			ownerDocument: new EventTarget(),
		}),
	);
	t.after(async () => act(async () => root.unmount()));
	await act(async () =>
		root.render(createElement(NotificationsProvider, { account: "member" }, createElement(Filtered))),
	);
	assert.equal(counts(), null);
	failed = false;
	await act(async () => areas.retry());
	const restored = counts();
	assert.ok(restored);
	assert.deepEqual(Object.fromEntries(restored), { Meetings: 1, Tasks: 2 });
});
