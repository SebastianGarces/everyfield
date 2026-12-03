import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire, registerHooks } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
registerHooks({
	resolve: (specifier, context, next) =>
		specifier === "server-only" ? { url: "data:text/javascript,", shortCircuit: true } : next(specifier, context),
});
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");

mock.module(pathToFileURL(web.resolve("next/navigation")).href, {
	exports: {
		useRouter: () => ({ push() {}, refresh() {}, prefetch() {} }),
		usePathname: () => "/meetings",
		redirect() {},
	},
});
const { MeetingsScreen } = await import("../../../apps/web/src/features/meetings/MeetingsScreen.tsx");
const { DEFAULT_QUERY } = await import("../../../apps/web/src/features/meetings/model.ts");

const emptyState = (phase: number | null, canWrite = true): string => {
	const view = {
		query: DEFAULT_QUERY,
		page: { items: [], total: 0 },
		next: null,
		hasHistory: false,
		phase,
		now: "2026-12-02T15:00:00.000Z",
	};
	const html: string = renderToStaticMarkup(createElement(MeetingsScreen, { view, canWrite }));
	const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
	const at = text.indexOf("No meetings yet");
	assert.ok(at >= 0, "the empty state shows");
	return text.slice(at);
};

test("a Phase 1 church plant with no meetings reads the core-group line it always has", () => {
	assert.match(
		emptyState(1),
		/No meetings yet Vision meetings are how a core group starts\. The Playbook suggests one every 14 days\./,
	);
});

test("a Phase 2 church plant with no meetings reads about forming the launch team", () => {
	const text = emptyState(2);
	assert.match(text, /Orientations and team meetings turn your core group into a launch team\./);
	assert.doesNotMatch(text, /core group starts|every 14 days/);
});

test("a Phase 4 Pre-launch church plant with no meetings reads about pre-launch practice services", () => {
	const text = emptyState(4);
	assert.match(text, /Pre-launch practice services test your teams and systems before Launch Sunday\./);
	assert.doesNotMatch(text, /core group starts|every 14 days/);
});

test("phases 2 to 6 each have their own line and none says Vision meetings start a core group", () => {
	const lines = [2, 3, 4, 5, 6].map((p) => emptyState(p));
	assert.equal(new Set(lines).size, 5);
	for (const line of lines) assert.doesNotMatch(line, /Vision meetings are how a core group starts|every 14 days/);
});

test("a person who cannot plan meetings reads the same line in every phase", () => {
	for (const phase of [1, 2, 4, null])
		assert.match(
			emptyState(phase, false),
			/^No meetings yet When an Owner or Admin plans a meeting, it appears here\./,
		);
});
