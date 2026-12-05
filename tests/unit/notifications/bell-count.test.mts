import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
mock.module(pathToFileURL(web.resolve("next/navigation")).href, {
	exports: { useRouter: () => ({ push() {}, refresh() {}, prefetch() {} }), usePathname: () => "/overview" },
});
const { AppShell } = await import("../../../packages/ui/src/shell/AppShell.tsx");
const { PREVIEW_USER, previewNav } = await import("../../../packages/ui/src/shell/preview/fixtures.ts");
const { ProductRoot } = await import("../../../packages/ui/src/foundations/ProductRoot.tsx");

const bell = (unread: number) => {
	const shell = createElement(AppShell, {
			nav: previewNav("owner", "/overview", { onFeedback() {}, onGuide() {}, guideOpen: false }),
			user: PREVIEW_USER.owner,
			userMenu: null,
			homeHref: "/overview",
			unread,
			onSearch() {},
			onNotifications() {},
			notificationsOpen: false,
			children: null,
		});
	const html: string = renderToStaticMarkup(
		createElement(ProductRoot, { initialTheme: "light", served: { zone: "America/Chicago", now: 0 } }, shell),
	);
	const button = html.match(/<button[^>]*aria-label="(Notifications[^"]*)"[^>]*>([\s\S]*?)<\/button>/);
	assert.ok(button, "the bell renders");
	return { label: button[1], badge: button[2]!.match(/<span[^>]*data-unread-badge[^>]*>([^<]*)<\/span>/)?.[1] ?? null };
};

test("BUG-20e713099: the bell shows the unread number, 99+ past 99, and its label states the full count", () => {
	assert.deepEqual(bell(3), { label: "Notifications, 3 unread", badge: "3" });
	assert.deepEqual(bell(99), { label: "Notifications, 99 unread", badge: "99" });
	assert.deepEqual(bell(120), { label: "Notifications, 120 unread", badge: "99+" });
	assert.deepEqual(bell(0), { label: "Notifications", badge: null });
});
