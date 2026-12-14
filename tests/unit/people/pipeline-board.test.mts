import "../runs-in/render-module-mocks.mjs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { mount, propsOf } from "../evry/fake-dom.mts";

const noAction = async () => assert.fail("no action runs while rendering");
const incoming = "following_up-Ana";
const resident = "core_group-Ben";
const reorder = mock.fn(async (_key: string, revision: string, input: { personId: string }) => ({
	status: "ok",
	value: { revision: String(Number(revision) + 1), personIds: [input.personId, resident], personRevisions: {} },
}));
mock.module(new URL("../../../apps/web/src/features/people/actions.ts", import.meta.url).href, {
	exports: { reorderPipeline: reorder, changeStatus: noAction },
});

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { createElement: h } = web("react");
mock.module(new URL("../../../packages/ui/src/controls/Menu.tsx", import.meta.url).href, {
	exports: {
		Menu: "div",
		MenuContent: "div",
		MenuLabel: "span",
		MenuSeparator: "hr",
		MenuTrigger: ({ children }: { children: unknown }) => children,
		MenuRadioGroup: "div",
		MenuRadioItem: "span",
		MenuItem: ({ children, onSelect, disabled }: { children: string; onSelect: () => void; disabled: boolean }) =>
			h("button", { onClick: disabled ? undefined : onSelect }, children),
	},
});
const feature = (file: string) => new URL("../../../apps/web/src/features/people/" + file, import.meta.url).href;
mock.module(web.resolve("next/navigation"), {
	exports: { useSearchParams: () => new URLSearchParams(), usePathname: () => "/people", useRouter: () => ({}) },
});
mock.module(feature("import-export/ExportDialog.tsx"), { exports: { ExportDialog: () => null } });
mock.module(feature("AddPersonDialog.tsx"), { exports: { AddPersonDialog: () => null } });
let more: unknown;
let view: (search: string) => unknown;
type DialogProps = Parameters<typeof import("../../../apps/web/src/features/people/StageDialog.tsx").StageDialog>[0];
let savedColumns: Parameters<NonNullable<DialogProps["onStage"]>>[1];
mock.module(feature("StageDialog.tsx"), {
	exports: {
		StageDialog: ({
			onStage,
			onDone,
			onOpenChange,
			store,
			target,
		}: Pick<DialogProps, "store" | "target" | "onOpenChange" | "onStage"> & { onDone?: () => void }) => {
			const person = { ...store.getState().saved, stage: target! };
			const finish = (saved: boolean) => {
				onStage?.(saved ? person : null, saved ? savedColumns : undefined);
				onOpenChange(false);
				if (saved) onDone?.();
			};
			return h(
				"div",
				null,
				h("button", { onClick: () => onStage?.(person) }, "Submit"),
				h("button", { onClick: () => finish(false) }, "Refuse"),
				h("button", { onClick: () => finish(true) }, "Save"),
			);
		},
	},
});
mock.module(new URL("../../../apps/web/src/components/get-reads.ts", import.meta.url).href, {
	exports: {
		readsFrom: () => (name: string, input: { search: string }) => {
			if (name === "warnings") return Promise.resolve({ status: "refused" });
			if (name === "view") return Promise.resolve(view(input.search));
			assert.equal(name, "column");
			return Promise.resolve({ status: "ok", value: more });
		},
	},
});
const { PeopleScreen } = await import("../../../apps/web/src/features/people/PeopleScreen.tsx");
const { parseQuery } = await import("../../../apps/web/src/features/people/model.ts");

const COLUMNS = ["prospect", "attendee", "following_up", "interviewed", "core_group"] as const;
const board = (revision: string, names: readonly string[]) => ({
	details: [],
	kind: "pipeline",
	summary: {
		stages: Object.fromEntries(COLUMNS.map((c) => [c, names.length])),
		additions: 0,
		overdue: 0,
		noContact: null,
	},
	pipeline: {
		inactivity: { warningDays: 7, alertDays: 14 },
		groups: COLUMNS.map((column) => ({
			column,
			revision,
			total: names.length,
			next: null,
			cards: names.map((displayName) => ({
				person: {
					id: `${column}-${displayName}`,
					revision,
					displayName,
					stage: column,
					createdAt: "2026-10-21T12:00:00Z",
				},
				activeParentDuties: [],
				inactivity: { lastActivityAt: "2026-10-21T12:00:00Z", level: "none" },
			})),
		})),
	},
});
Object.assign(document, { body: document.createElement("body"), documentElement: document.createElement("html") });
Object.assign(Object.getPrototypeOf(document.body), {
	getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0 }),
});

function pipelineProps(data: ReturnType<typeof board>, filter = "") {
	const query = parseQuery(new URLSearchParams("view=pipeline" + filter));
	return { loaded: { query, data }, canWrite: false };
}

async function submitMove(page: Awaited<ReturnType<typeof mount>>, index: number, target = -1) {
	const card = page.all().filter((n) => propsOf(n).onDragStart)[index]!;
	await page.run(() => propsOf(card).onDragStart!({ dataTransfer: { setData() {} } }));
	const column = page
		.all()
		.filter((n) => propsOf(n).onDrop)
		.at(target)!;
	await page.run(() => propsOf(column).onDrop!({ preventDefault() {} }));
	await page.click("Submit");
}

test("INV-pipeline-columns: a refreshed pipeline keeps every column's element, so focus and the last reorder message stay", async () => {
	const page = await mount(PeopleScreen, pipelineProps(board("1", ["Ana Lee"])));
	const columns = () => page.all().filter((n) => n.getAttribute("data-revision") !== null);
	const messages = () => page.all().filter((n) => n.tagName === "P" && n.getAttribute("role") === "status");
	const before = { columns: columns(), messages: messages() };
	assert.equal(before.columns.length, COLUMNS.length);
	assert.equal(before.messages.length, COLUMNS.length);

	await page.update(pipelineProps(board("2", ["Ana Lee", "Ben Cho"])));
	assert.ok(page.text().includes("Ben Cho"), "the refreshed cards are shown");
	assert.deepEqual(
		columns().map((n) => n.getAttribute("data-revision")),
		COLUMNS.map(() => "2"),
	);
	assert.ok(
		columns().every((n, i) => n === before.columns[i]),
		"each column keeps its element",
	);
	assert.ok(
		messages().every((n, i) => n === before.messages[i]),
		"each column keeps its reorder message",
	);
	await page.unmount();
});

test("AC:TARGET-PPL-007 mixed milestones retain their saved order and badges in Core group", async () => {
	const data = board("1", ["Ana", "Ben", "Cam"]);
	const core = data.pipeline.groups.at(-1)!;
	Object.assign(core.cards[0]!.person, { stage: "leader" });
	Object.assign(core.cards[2]!.person, { stage: "launch_team" });
	const page = await mount(PeopleScreen, pipelineProps(data));
	assert.match(page.byTag("UL").at(-1)!.textContent, /Ana.*Leader.*Ben.*Cam.*Launch team/);
	await page.unmount();
});

test("AC:TARGET-PPL-007 filtered moves update global headlines and legend, restore on refusal and retain on success", async () => {
	const data = board("1", ["Ana"]);

	const page = await mount(PeopleScreen, { ...pipelineProps(data, "&stage=following_up"), canWrite: true });
	const check = (following: number, core: number) => {
		assert.match(
			page.byTag("DL")[0]!.textContent,
			new RegExp(`All people5.*Core group${core}Following up${following}`),
		);
		assert.match(page.byTag("UL")[0]!.textContent, new RegExp(`Following up${following}.*Core group${core}`));
		assert.equal(page.byTag("ARTICLE").length, following);
	};
	check(1, 1);
	await submitMove(page, 0);
	check(0, 2);
	await page.click("Refuse");
	check(1, 1);
	await submitMove(page, 0);
	await page.click("Save");
	check(0, 2);
	await page.unmount();
});

test("AC:TARGET-PPL-007 Show more renders contact and ministry on the 25th prospect", async () => {
	const data = board(
		"1",
		Array.from({ length: 24 }, (_, i) => "Person " + i),
	);
	for (const group of data.pipeline.groups.slice(1)) {
		group.cards = [];
		group.total = 0;
	}
	Object.assign(data.pipeline.groups[0]!, { next: 2, total: 25 });
	const card = board("1", ["Lee"]).pipeline.groups[0]!.cards[0]!;
	more = {
		cards: [card],
		details: [{ id: card.person.id, lastContactedAt: "2026-11-09T12:00:00Z", teamNames: ["Welcome"] }],
		next: null,
	};
	const page = await mount(PeopleScreen, pipelineProps(data));
	await page.click("Show more");
	const text = page.byTag("ARTICLE")[24]!.textContent;
	assert.match(text, /Lee.*Nov.*Welcome/);
	assert.doesNotMatch(text, /Added/);
	await page.unmount();
});

test("BUG-51d3a4a BUG-29ae7af: view switches preserve saved stages, order and revisions and roll back a refusal", async () => {
	const data = board("1", ["Ana"]);
	Object.assign(data.pipeline.groups.at(-1)!.cards[0]!.person, { id: resident, displayName: "Ben" });
	savedColumns = [
		{ column: "following_up", revision: "2", personIds: [], personRevisions: {} },
		{ column: "core_group", revision: "2", personIds: [resident, incoming], personRevisions: {} },
	];
	const original = {
		...data.pipeline.groups[2]!.cards[0]!.person,
		lifecycle: { state: "live" },
		commitment: { state: "unknown" },
	};
	data.summary.stages.prospect = 21;
	let saved = false;
	const rows = (search = "?page=2") => ({
		query: parseQuery(new URLSearchParams(search)),
		data: {
			kind: "list",
			summary: saved
				? { ...data.summary, stages: { ...data.summary.stages, following_up: 0, core_group: 2 } }
				: data.summary,
			page: {
				items: [saved ? { ...original, stage: "core_group", revision: "2" } : original],
				photos: [],
				total: 25,
				next: null,
			},
			details: [{ id: original.id, teamNames: [], tags: [], vision: 0, lastContactedAt: null }],
		},
	});
	view = (search) =>
		search.includes("pipeline") ? { query: parseQuery(new URLSearchParams(search)), data } : rows(search);
	const page = await mount(PeopleScreen, { loaded: rows(), canWrite: true });
	const check = (following: number, core: number) => {
		assert.match(page.byTag("DL")[0]!.textContent, new RegExp(`Core group${core}Following up${following}`));
		assert.match(page.byTag("UL")[0]!.textContent, new RegExp(`Following up${following}.*Core group${core}`));
	};
	for (const accept of [false, true]) {
		await page.click("List");
		await page.click("Pipeline");
		await submitMove(page, 2);
		check(0, 2);
		saved = accept;
		await page.click(accept ? "Save" : "Refuse");
		for (const label of ["List", "Cards"]) {
			await page.click(label);
			assert.match(page.text(), /Showing 25 of 25/);
			check(accept ? 0 : 1, accept ? 2 : 1);
			assert.match(page.text(), accept ? /Ana.*Core group/ : /Ana.*Following up/);
		}
	}
	await page.click("Pipeline");
	const revisions = () => page.all().flatMap((n) => n.getAttribute("data-revision") ?? []);
	const core = () => page.byTag("UL").at(-1)!.textContent;
	assert.deepEqual(revisions(), ["1", "1", "2", "1", "2"]);
	assert.match(core(), /Ben.*Ana/);
	const up = page
		.byTag("BUTTON")
		.filter((n) => n.textContent === "Move up")
		.at(-1)!;
	await page.run(() => propsOf(up).onClick?.({ preventDefault() {}, defaultPrevented: false }));
	assert.deepEqual(reorder.mock.calls.at(-1)?.arguments.slice(1), [
		"2",
		{ column: "core_group", personId: incoming, afterId: null },
	]);
	assert.match(core(), /Ana.*Ben/);
	await page.click("List");
	await page.click("Pipeline");
	assert.match(core(), /Ana.*Ben/);
	assert.deepEqual(revisions(), ["1", "1", "2", "1", "3"]);
	await page.unmount();
});

test("BUG-769c817: moving a later prospect survives List, Show more exhaustion and reload exactly once", async () => {
	const names = Array.from({ length: 24 }, (_, i) => "Person " + i);
	const data = board("1", names);
	for (const group of data.pipeline.groups.slice(1)) {
		group.cards = [];
		group.total = 0;
		data.summary.stages[group.column] = 0;
	}
	Object.assign(data.pipeline.groups[0]!, { next: 2, total: 26 });
	data.summary.stages.prospect = 26;
	const [dana, last] = board("1", ["Dana Barnes", "Lee"]).pipeline.groups[0]!.cards;
	more = { cards: [dana, last], details: [], next: null };
	const saved = structuredClone(data);
	saved.pipeline.groups[0]!.total = saved.summary.stages.prospect = 25;
	saved.pipeline.groups[1]!.total = saved.summary.stages.attendee = 1;
	saved.pipeline.groups[1]!.cards.push({ ...dana!, person: { ...dana!.person, stage: "attendee" } });
	savedColumns = undefined;
	view = (search) => ({
		query: parseQuery(new URLSearchParams(search)),
		data: search.includes("pipeline")
			? saved
			: {
					kind: "list",
					summary: saved.summary,
					page: { items: [], photos: [], total: 26, next: null },
					details: [],
				},
	});
	const props = (source: typeof data) => ({ ...pipelineProps(source), canWrite: true });
	let page = await mount(PeopleScreen, props(data));
	await page.click("Show more");
	await submitMove(page, 24, 1);
	more = { cards: [last], details: [], next: null };
	await page.click("Save");
	await page.click("List");
	await page.click("Pipeline");
	const check = async () => {
		assert.match(page.byTag("UL")[0]!.textContent, /Prospect25.*Attendee1/);
		assert.equal(page.byTag("H3")[0]!.textContent, "Prospect25 people");
		assert.equal(page.byTag("H3")[1]!.textContent, "Attendee1 person");
		await page.click("Show more");
		assert.doesNotMatch(page.text(), /Show more/);
		assert.deepEqual(
			page.byTag("ARTICLE").map((n) => n.getAttribute("aria-label")),
			[...names, "Lee", "Dana Barnes"],
		);
	};
	await check();
	await page.unmount();
	page = await mount(PeopleScreen, props(structuredClone(saved)));
	await check();
	await page.unmount();
});
