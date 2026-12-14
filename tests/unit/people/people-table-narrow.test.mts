import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
mock.module(pathToFileURL(web.resolve("next/navigation")).href, {
	exports: {
		useRouter: () => ({ push() {}, replace() {}, refresh() {}, prefetch() {} }),
		usePathname: () => "/people",
		useSearchParams: () => new URLSearchParams("view=table"),
	},
});
const feature = (file: string) => new URL(`../../../apps/web/src/features/people/${file}`, import.meta.url).href;
mock.module(feature("import-export/ExportDialog.tsx"), { exports: { ExportDialog: () => null } });
mock.module(feature("AddPersonDialog.tsx"), { exports: { AddPersonDialog: () => null } });
const noAction = async () => assert.fail("no action runs while rendering");
mock.module(feature("actions.ts"), { exports: { reorderPipeline: noAction, changeStatus: noAction } });
mock.module(new URL("../../../apps/web/src/components/get-reads.ts", import.meta.url).href, {
	exports: { readsFrom: () => () => assert.fail("no read runs while rendering") },
});
const { PeopleScreen } = await import("../../../apps/web/src/features/people/PeopleScreen.tsx");
const { parseQuery } = await import("../../../apps/web/src/features/people/model.ts");

const owner = { kind: "plant", id: "11111111-1111-4111-8111-111111111111" } as const;
const person = (n: number, displayName: string, stage: string) => ({
	id: `22222222-2222-4222-8222-22222222222${n}`,
	revision: "1",
	createdAt: "2026-10-21T12:00:00Z",
	displayName,
	email: `person${n}@example.test`,
	lifecycle: { state: "live" },
	owner,
	stage,
	source: "personal_contact",
	sourceDetails: null,
	summaryNotes: null,
	adultClassification: "adult",
	adultClassificationSource: "manual",
	birthDate: null,
	commitment: { state: "unknown" },
});

const LONG_EMAIL = "delivered+qa-hope-mark.thompson-household@resend.dev";

const items = [
	person(1, "Ana Lee", "prospect"),
	person(2, "Ben Cho", "core_group"),
	person(3, "Cara Diaz", "launch_team"),
	{ ...person(4, "Mark Thompson", "prospect"), email: LONG_EMAIL },
];
const html = () =>
	renderToStaticMarkup(
		createElement(PeopleScreen, {
			canWrite: false,
			loaded: {
				query: parseQuery(new URLSearchParams("view=table")),
				workspaceEmpty: false,
				review: null,
				data: {
					kind: "list",
					summary: {
						stages: { prospect: 2, core_group: 1, launch_team: 1 },
						tags: [],
						overdue: 0,
						additions: 0,
						noContact: null,
						recentDays: 14,
					},
					details: items.map((p) => ({
						id: p.id,
						vision: 0,
						teamNames: [],
						tags: [],
						household: null,
						inviter: null,
						lastContactedAt: null,
					})),
					page: {
						owner,
						items,
						photos: [],
						next: null,
						completeness: "complete",
						total: 4,
					},
				},
			},
		}),
	);

const cells = (markup: string, tag: "th" | "td") =>
	[...markup.matchAll(new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)</${tag}>`, "g"))].map(([, attrs, inner]) => ({
		hidden: /\bmax-app-sm:hidden\b/.test(attrs ?? ""),
		text: (inner ?? "")
			.replace(/<[^>]+>/g, " ")
			.replace(/\s+/g, " ")
			.trim(),
	}));

test("People table below app-sm shows only the Person column, whose cell carries the full stage chip", () => {
	const markup = html();
	const headers = cells(markup, "th");
	assert.deepEqual(
		headers.map((h) => [h.text, h.hidden]),
		[
			["Person", false],
			["Stage", true],
			["Vision meetings", true],
			["Ministry", true],
			["Tags", true],
			["Person", true],
		],
	);
	const shownCells = cells(markup, "td").filter((c) => !c.hidden);
	assert.equal(shownCells.length, 4, "one visible cell per person");
	for (const [i, label] of ["Prospect", "Core group", "Launch team"].entries())
		assert.ok(shownCells[i]?.text.includes(label), `${shownCells[i]?.text} shows ${label}`);
});

test("People table keeps its desktop minimum width only from app-sm up, so it never forces sideways scroll at 390px", () => {
	const table = /<table\b([^>]*)>/.exec(html())?.[1] ?? "";
	assert.doesNotMatch(table, /style="[^"]*(?:^|;|\s)min-width:/, "no unconditional min-width");
	assert.match(table, /\bapp-sm:min-w-\(--table-min-width\)/);
	assert.match(table, /--table-min-width:\s*1080px/);
});

test("A long email in the People table wraps below app-sm instead of setting the row's minimum width", () => {
	const markup = html();
	const line = [...markup.matchAll(/<div class="([^"]*)">([^<]*)<\/div>/g)].find(([, , text]) => text === LONG_EMAIL);
	assert.ok(line, "the full address is in the markup");
	const own = (line[1] ?? "").split(/\s+/);
	assert.ok(
		!own.includes("truncate") && !own.includes("whitespace-nowrap"),
		`${line[1]} keeps the address on one line`,
	);
	assert.ok(own.includes("app-sm:truncate"), "from app-sm up the address truncates as before");
	const at = markup.indexOf(line[0]);
	const holder = [...markup.slice(0, at).matchAll(/<div class="([^"]*)">/g)].map(([, c]) => c ?? "");
	assert.ok(
		holder.some((c) => c.split(/\s+/).includes("max-app-sm:wrap-anywhere")),
		"below app-sm the Person cell may break the address anywhere, so its min-content width fits the row",
	);
});
