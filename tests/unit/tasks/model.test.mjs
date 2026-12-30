import {
	commitParentSave,
	createTasksPageStore,
	createTasksStore,
	replayTaskEdits,
	saveTaskEdit,
} from "../../../apps/web/src/features/tasks/TasksScreen.store.ts";
import { mergeDraft } from "../../../apps/web/src/components/save/conflict.ts";
import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	weeklyProgress,
	queueAfter,
	bulkActions,
	countsAfter,
	detailAfterStep,
	openTasksText,
	dueInputOf,
	heldAssignees,
	listRequest,
	noticingIneligible,
	problemText,
	matches,
	mineCountAfter,
	ownerLabel,
	assigneeNames,
	assigneeSummary,
	NO_PENDING,
	shownRows,
	withBlockers,
	withChange,
	parseQuery,
	querySearch,
	withFilters,
} from "../../../apps/web/src/features/tasks/model.ts";

const parse = (s) => parseQuery(new URLSearchParams(s));

test("BUG-PR551 (people/peo-18): a team id the contract refuses lists every team and keeps the rest of the address", () => {
	for (const team of ["0b6c3f1e-2a7d-0c3b-9f5e-1d2c3b4a5f60", "0b6c3f1e-2a7d-4c3b-cf5e-1d2c3b4a5f60"]) {
		const q = parse(`team=${team}&status=blocked&q=call&page=2`);
		assert.equal(q.teamId, null, team);
		assert.deepEqual([q.statuses, q.search, q.page], [["blocked"], "call", 2], team);
		assert.equal("teamId" in listRequest(q), false, team);
	}
});

test("AC:TARGET-TSK-001 INV-url: filters live in the address, reset the page and keep their siblings", () => {
	const q = parse(
		"view=all&q=call&status=blocked&priority=urgent&category=follow_up&relation=person&sort=title&page=3",
	);
	assert.deepEqual(listRequest(q), {
		view: "all",
		search: "call",
		statuses: ["blocked"],
		priorities: ["urgent"],
		categories: ["follow_up"],
		relation: "person",
		due: "any",
		sort: "title",
		direction: "asc",
		limit: 50,
		page: 3,
	});
	const next = withFilters(q, { priorities: ["high"] });
	assert.equal(
		querySearch(next),
		"?view=all&q=call&status=blocked&priority=high&category=follow_up&relation=person&sort=title",
	);
	const team = "0b6c3f1e-2a7d-4c3b-9f5e-1d2c3b4a5f60";
	const withTeam = withFilters(q, { teamId: team });
	assert.equal(listRequest(withTeam).teamId, team);
	assert.equal(withFilters(withTeam, { search: "x" }).teamId, team);
	assert.equal(parse(querySearch(withTeam).slice(1)).teamId, team);
	assert.equal(parse("team=not-a-uuid").teamId, null);
	assert.equal(parse(`team=${team.toUpperCase()}`).teamId, team, "an upper-case id reads as the same team");
	assert.deepEqual(parse("").statuses, ["not_started", "in_progress", "blocked"]);
	assert.equal(querySearch(parse("")), "");
	assert.deepEqual(parse("status=any").statuses, []);
	assert.equal(querySearch(parse("status=any")), "?status=any");
	assert.deepEqual(listRequest(parse("view=team&status=lost&priority=x&sort=owner&page=-2&relation=facility")), {
		...listRequest(parse("")),
	});
});

test("AC:B03-008 AC:B03-009 AC:TARGET-TSK-018: a deadline is church wall time with the chosen occurrence", () => {
	assert.deepEqual(dueInputOf({ kind: "resolved_instant", date: "2026-11-01", time: "01:30" }), {
		ok: true,
		due: { kind: "resolved_instant", local: "2026-11-01T01:30:00" },
	});
	assert.deepEqual(dueInputOf({ kind: "resolved_instant", date: "2026-11-01", time: "01:30", offsetSeconds: -21600 }), {
		ok: true,
		due: { kind: "resolved_instant", local: "2026-11-01T01:30:00", offsetSeconds: -21600 },
	});
	assert.deepEqual(dueInputOf({ kind: "local_date", date: "2026-03-08", time: "" }), {
		ok: true,
		due: { kind: "local_date", date: "2026-03-08" },
	});
	assert.deepEqual(dueInputOf({ kind: "local_date", date: "", time: "" }), { ok: false, field: "date" });
	assert.deepEqual(dueInputOf({ kind: "resolved_instant", date: "2026-03-08", time: "" }), {
		ok: false,
		field: "time",
	});
});

test("INV-counts: a confirmed change moves one task between tallies; a deleted task only leaves", () => {
	const counts = {
		topLevelTotal: 2,
		byStatus: [{ value: "not_started", count: 2 }],
		byPriority: [{ value: "medium", count: 2 }],
		byCategory: [{ value: "general", count: 2 }],
		byDue: { overdue: 0, upcoming: 2, undated: 0, settled: 0 },
		childTaskTotal: 3,
		childTaskComplete: 1,
		completeness: "complete",
	};
	const before = {
		checklist: { total: 2, complete: 1 },
		status: "not_started",
		priority: "medium",
		category: "general",
		overdue: false,
		due: { kind: "local_date", date: "2026-12-10" },
	};
	const done = countsAfter(counts, before, { ...before, status: "complete" });
	assert.deepEqual(done, {
		...counts,
		byStatus: [
			{ value: "not_started", count: 1 },
			{ value: "complete", count: 1 },
		],
		byDue: { overdue: 0, upcoming: 1, undated: 0, settled: 1 },
	});
	const gone = countsAfter(done, { ...before, status: "complete" }, null);
	assert.deepEqual(gone, {
		...counts,
		childTaskTotal: 1,
		childTaskComplete: 0,
		topLevelTotal: 1,
		byStatus: [{ value: "not_started", count: 1 }],
		byPriority: [{ value: "medium", count: 1 }],
		byCategory: [{ value: "general", count: 1 }],
		byDue: { overdue: 0, upcoming: 1, undated: 0, settled: 0 },
	});
	const last = { ...before, checklist: { total: 1, complete: 0 } };
	const parent = { ...before, checklist: { total: 0, complete: 0 }, checklistItems: [] };
	const withStep = detailAfterStep(parent, { id: "step", title: "Confirm spelling", status: "not_started" }, false);
	const renamed = { ...last, title: "Order welcome cards today" };
	const edited = countsAfter(gone, withStep, renamed);
	assert.deepEqual([edited.childTaskComplete, edited.childTaskTotal], [0, 1]);
	const empty = countsAfter(edited, renamed, null);
	assert.deepEqual([empty.childTaskComplete, empty.childTaskTotal], [0, 0]);
	const undated = countsAfter(gone, last, { ...last, due: { kind: "undated" }, overdue: null });
	assert.deepEqual(undated.byDue, { overdue: 0, upcoming: 0, undated: 1, settled: 0 });
});

test("INV-count-line: the open count agrees with its verb, filtered or not", () => {
	assert.equal(openTasksText(1, true), "open task matches the filters");
	assert.equal(openTasksText(3, true), "open tasks match the filters");
	assert.equal(openTasksText(0, true), "open tasks match the filters");
	assert.equal(openTasksText(1, false), "open task");
	assert.equal(openTasksText(114, false), "open tasks");
});

test("INV-optimistic: changes in flight show at once; the confirmed rows stand when they fall away", () => {
	const row = (id, extra = {}) => ({ id, title: id, status: "not_started", ...extra });
	const items = [row("a"), row("b"), row("c")];
	let p = withChange(NO_PENDING, { kind: "add", row: row("pending:n", { title: "New" }) });
	p = withChange(p, { kind: "row", id: "a", row: row("a", { title: "Renamed" }) });
	p = withChange(p, { kind: "status", id: "c", status: "complete" });
	assert.deepEqual(
		shownRows(items, p).map((r) => [r.id, r.title, r.status]),
		[
			["pending:n", "New", "not_started"],
			["a", "Renamed", "not_started"],
			["b", "b", "not_started"],
			["c", "c", "complete"],
		],
	);
	assert.deepEqual(shownRows(items, NO_PENDING), items);
});

test("INV-counts: Mine tracks single and bulk completion and reopening across scopes, including off-page tasks", () => {
	const first = { id: "1", assignees: [{ accountId: "me" }], status: "not_started" };
	const second = { ...first, id: "2" };
	const other = { ...first, id: "3", assignees: [] };
	const done = (row) => ({ ...row, status: "complete" });
	for (const view of ["my", "all"]) {
		const initial = view === "my" ? [first, second] : [first, second, other];
		const single = [done(first), ...initial.slice(1)];
		const bulk = initial.map(done);
		const open = parse(`view=${view}`);
		const any = parse(`view=${view}&status=any`);
		assert.equal(mineCountAfter(open, "me", 3, initial, single), 2);
		for (const query of [open, any]) {
			const page = createTasksPageStore({ query, page: { items: initial }, mine: 3 }, "me");
			const { change } = page.getState().actions;
			change(() => ({ items: bulk }));
			assert.equal(page.getState().mine, query === open ? 1 : 3);
			change(() => ({ items: bulk.map((row) => ({ ...row })) }));
			assert.equal(page.getState().mine, query === open ? 1 : 3);
			change(() => ({ items: [first, ...bulk.slice(1)] }));
			assert.equal(page.getState().mine, query === open ? 2 : 3);
		}
	}
});

test("AC:TARGET-TSK-001 INV-membership: a saved task joins the list only when it matches the query", () => {
	const me = "a1",
		ruth = "r1";
	const task = (extra = {}) => ({
		id: "t",
		title: "Order chairs",
		status: "not_started",
		priority: "medium",
		category: "general",
		due: { kind: "undated" },
		assignees: [{ accountId: me, displayName: "Me" }],
		relation: null,
		parentId: null,
		deleted: false,
		...extra,
	});
	const q = parse("q=order&status=any");
	assert.equal(matches(q, task(), me), true);
	assert.equal(
		matches(q, task({ assignees: [{ accountId: ruth, displayName: "Ruth" }] }), me),
		false,
		"Mine excludes Ruth's task",
	);
	assert.equal(matches(parse("view=all&q=order"), task({ assignees: [] }), me), true);
	assert.equal(
		matches(
			q,
			task({
				assignees: [
					{ accountId: ruth, displayName: "Ruth" },
					{ accountId: me, displayName: "Me" },
				],
			}),
			me,
		),
		true,
		"Mine includes a task I share",
	);
	assert.equal(matches(parse("view=all&q=order"), task({ title: "Call James" }), me), false, "search");
	assert.equal(matches(parse("view=all"), task({ status: "complete" }), me), false, "open statuses by default");
	assert.equal(matches(parse("view=all&priority=urgent"), task(), me), false, "priority");
	assert.equal(
		matches(parse("view=all&relation=none"), task({ relation: { kind: "team", id: "x", label: "T" } }), me),
		false,
	);
	const team = "0b6c3f1e-2a7d-4c3b-9f5e-1d2c3b4a5f60";
	assert.equal(
		matches(parse(`view=all&team=${team}`), task({ relation: { kind: "team", id: team, label: "T" } }), me),
		true,
	);
	assert.equal(matches(parse(`view=all&team=${team}`), task(), me), false, "team");
	assert.equal(matches(parse("view=all&due=local_date"), task(), me), false, "due kind");
});

test("BUG-31d611e R4-2: a refused edit opens again on the newest task with only the person's changes", () => {
	const seen = {
		title: "Call Kim",
		description: "",
		assigneeIds: ["a1"],
		due: { kind: "undated", date: "", time: "" },
	};
	const mine = { ...seen, title: "Call Kim today" };
	const latest = { ...seen, description: "She asked for Tuesday.", assigneeIds: ["b2"] };
	const reopened = (typed, base, now) => mergeDraft({ base, mine: typed, latest: now, picks: {}, fields: [] }).values;
	assert.deepEqual(reopened(mine, seen, latest), {
		title: "Call Kim today",
		description: "She asked for Tuesday.",
		assigneeIds: ["b2"],
		due: { kind: "undated", date: "", time: "" },
	});
	assert.deepEqual(reopened({ ...mine, assigneeIds: ["c3"] }, seen, latest).assigneeIds, ["c3"]);
});

test("AC:TARGET-TSK-006 INV-blocking: a settled or deleted prerequisite releases its task; a reopened one holds it again", () => {
	const p = (id, status, deleted = false) => ({
		id,
		title: id,
		status,
		deleted,
		blocking: !deleted && !["complete", "no_longer_needed"].includes(status),
	});
	const items = [p("a", "not_started"), p("b", "in_progress"), p("c", "complete")];
	const open = (changed) => withBlockers(items, changed)?.open;
	assert.equal(open([{ id: "a", status: "complete", deleted: false }]), 1, "done");
	assert.equal(open([{ id: "a", status: "no_longer_needed", deleted: false }]), 1, "no longer needed");
	assert.equal(open([{ id: "b", status: "in_progress", deleted: true }]), 1, "deleted");
	assert.equal(open([{ id: "c", status: "not_started", deleted: false }]), 3, "reopened");
	assert.equal(
		open([
			{ id: "a", status: "complete", deleted: false },
			{ id: "b", status: "complete", deleted: false },
		]),
		0,
		"a bulk completion releases both",
	);
	assert.equal(
		withBlockers(items, [{ id: "z", status: "complete", deleted: false }]),
		null,
		"an unrelated task changes nothing",
	);
});

test("AC:TARGET-TSK-001 INV-owner-label: an owner shows by name, also the signed-in person, never as You", () => {
	const signedIn = { displayName: "Dana Reyes" };
	const otherMember = { displayName: "Aisha Bello" };
	assert.equal(ownerLabel(signedIn), "Dana Reyes", "the signed-in owner");
	assert.equal(ownerLabel(otherMember), "Aisha Bello", "another member");
	assert.equal(ownerLabel({ displayName: "  " }), "Unnamed member", "a member with no name");
	assert.equal(ownerLabel({ displayName: "" }), "Unnamed member", "a former member whose deleted account has no name");
	assert.equal(ownerLabel(null), "Needs owner", "no owner");
	assert.deepEqual(assigneeNames([{ displayName: "Ana Lee" }, { displayName: " " }]), ["Ana Lee", "Unnamed member"]);
	assert.equal(assigneeSummary([{ displayName: "" }, { displayName: "Ana Lee" }]), "Unnamed member +1");
});

test("AC:TARGET-TSK-008 INV-bulk-actions: complete and reschedule apply only to open tasks", () => {
	const open = ["not_started", "in_progress", "blocked"];
	const settled = ["complete", "no_longer_needed"];
	const enabled = { kind: "open", settled: 0 };
	assert.deepEqual(bulkActions(open), enabled, "all open");
	for (const status of open) assert.deepEqual(bulkActions([status]), enabled, status);
	assert.deepEqual(bulkActions(settled), { kind: "settled", settled: 2 });
	for (const status of settled) assert.deepEqual(bulkActions([status]), { kind: "settled", settled: 1 }, status);
	assert.deepEqual(bulkActions(["complete", "in_progress", "no_longer_needed"]), { kind: "mixed", settled: 2 });
});

test("BUG-PR551 (messages/com-21): an owner_ineligible refusal names the assignee, not the viewer's seat", () => {
	const text = problemText("owner_ineligible", "Ana Lee");
	assert.match(text, /^Ana Lee cannot own follow-ups now/);
	assert.doesNotMatch(text, /Your seat/);
	assert.match(problemText("owner_ineligible"), /^Someone you assigned cannot own follow-ups now/);
	assert.match(problemText("access_denied"), /Your seat may have changed/);
});

test("BUG-PR551 (messages/com-21): an owner_ineligible refusal forgets the cached assignee lists and hands on who it named", async () => {
	const refusal = {
		status: "refused",
		code: "owner_ineligible",
		error: { code: "owner_ineligible", details: { accountId: "acc-ana" } },
	};
	const calls = [];
	const send = noticingIneligible(
		async (key) => (calls.push(key), refusal),
		() => calls.push("forget"),
		(id) => calls.push(`named:${id}`),
	);
	assert.equal(await send("k1"), refusal);
	assert.deepEqual(calls, ["k1", "forget", "named:acc-ana"]);
	calls.length = 0;
	const other = noticingIneligible(
		async () => ({ status: "refused", code: "conflict" }),
		() => calls.push("forget"),
		() => calls.push("named"),
	);
	await other("k2");
	assert.deepEqual(calls, [], "another refusal keeps the cached lists");
});

test("BUG-PR551 (messages/com-21): every chosen assignee is held in the picker, a draft-only one too, with the warning they earn", () => {
	const viewer = "acc-viewer";
	assert.deepEqual(heldAssignees([viewer], { [viewer]: "Daniel Reyes" }, [], []), [
		{ accountId: viewer, displayName: "Daniel Reyes", warning: null },
	]);
	const current = [{ accountId: "acc-ana", displayName: "Ana Lee" }];
	const owners = [{ accountId: "acc-ana", eligible: false, reason: "not_committed" }];
	const held = heldAssignees(["acc-ana", viewer], { [viewer]: "Daniel Reyes" }, current, owners, viewer);
	assert.deepEqual(
		held.map((h) => [h.displayName, h.warning]),
		[
			["Ana Lee", "Can't own follow-ups: Person not in a core group, launch team or leader stage"],
			["Daniel Reyes", "Can't own follow-ups now"],
		],
	);
	const mine = { assigneeIds: [viewer], ineligible: viewer };
	const seen = { assigneeIds: [viewer] };
	assert.equal(mergeDraft({ base: seen, mine, latest: seen, picks: {}, fields: [] }).values.ineligible, viewer);
});

test("INV-tasks: church week includes Monday through Sunday and excludes waived and undated work", () => {
	const task = (date, status, category = "general") => ({ due: { kind: "local_date", date }, status, category });
	const rows = [
		task("2026-12-13", "complete"),
		task("2026-12-14", "complete"),
		task("2026-12-15", "blocked"),
		task("2026-12-16", "no_longer_needed"),
		{ due: { kind: "undated" }, status: "not_started", category: "general" },
		{
			due: { kind: "resolved_instant", local: "2026-12-20T23:45", instant: "2026-12-21T05:45:00Z" },
			status: "complete",
			category: "follow_up",
		},
		task("2026-12-21", "not_started"),
	];
	for (const today of ["2026-12-14", "2026-12-20"])
		assert.deepEqual(weeklyProgress(rows, today, [], [], parse("view=all"), "owner"), {
			done: 2,
			total: 3,
			groups: [
				{ category: "general", done: 1, total: 2 },
				{ category: "follow_up", done: 1, total: 1 },
			],
		});
});

test("a filtered rename keeps the follow-up in the queue until completion, even outside the list", () => {
	const james = {
		id: "james",
		title: "Follow up with James Okafor",
		category: "follow_up",
		relation: { kind: "person" },
		status: "not_started",
		assignees: [],
	};
	const query = parse("view=all&q=James");
	const renamed = { ...james, title: "Follow up with J Okafor" };
	assert.equal(matches(query, james, "owner"), true);
	assert.equal(matches(query, renamed, "owner"), false);
	const queue = queueAfter({ total: 2, membership: new Map() }, james, renamed, true, "owner");
	assert.equal(queue.total, 2);
	const complete = { ...renamed, status: "complete" };
	const saved = queueAfter(queue, renamed, complete, true, "owner");
	assert.equal(saved.total, 1);
	assert.equal(queueAfter(saved, renamed, complete, true, "owner").total, 1);
	assert.equal(queueAfter(saved, complete, renamed, true, "owner").total, 2);
	assert.equal(queueAfter({ total: 0, membership: new Map() }, renamed, complete, false, "member").total, 0);
});

test("BUG-4a083af: a completed task still counts after a rename hides it from the open list", () => {
	const query = parse("");
	const open = {
		title: "Confirm the launch Sunday sound check",
		category: "general",
		status: "not_started",
		assignees: [{ accountId: "owner" }],
		due: { kind: "local_date", date: "2026-12-20" },
	};
	const after = (groups, before, saved) => weeklyProgress([saved], "2026-12-15", groups, [before], query, "owner");
	const complete = { ...open, status: "complete" };
	const completed = after([{ category: "general", done: 0, total: 1 }], open, complete);
	const expected = { done: 1, total: 1, groups: [{ category: "general", done: 1, total: 1 }] };
	assert.deepEqual(completed, expected);
	const renamed = { ...complete, title: "Confirm the sound check" };
	assert.equal(matches(query, renamed, "owner"), false);
	const saved = after(completed.groups, complete, renamed);
	assert.deepEqual(saved, expected);
	const moved = { ...renamed, category: "follow_up" };
	assert.deepEqual(after(saved.groups, renamed, moved), {
		done: 1,
		total: 1,
		groups: [{ category: "follow_up", done: 1, total: 1 }],
	});
	for (const change of [
		{ due: { kind: "local_date", date: "2026-12-21" } },
		{ deleted: true },
		{ status: "no_longer_needed" },
		{ assignees: [] },
	]) {
		assert.deepEqual(after(saved.groups, renamed, { ...renamed, ...change }), { done: 0, total: 0, groups: [] });
	}
});

function taskPage({ member = true, listed = true, search = "", view = "all" } = {}) {
	const scope = {
		viewer: { accountId: "me", role: listed ? "member" : "owner" },
		query: { ...parseQuery(new URLSearchParams()), view, page: 2, search },
		today: null,
	};
	const row = {
		id: "p",
		title: "Call",
		status: "not_started",
		priority: "medium",
		category: "follow_up",
		relation: { kind: "person" },
		assignees: member ? [{ accountId: "me" }] : [],
		due: { kind: "undated" },
		checklist: { total: 3, complete: 1 },
	};
	const step = (id, status = "not_started") => ({ id, title: id, status, revision: "1", assignees: [] });
	const steps = [step("a", "complete"), step("b"), step("c")];
	const task = { ...row, checklistItems: steps };
	const store = createTasksStore({ opened: { task }, report: () => {} });
	const counts = (total, children, complete) => ({
		topLevelTotal: total,
		childTaskTotal: children,
		childTaskComplete: complete,
		byStatus: [{ value: "not_started", count: total }],
		byPriority: [{ value: "medium", count: total }],
		byCategory: [{ value: "follow_up", count: total }],
		byDue: { overdue: 0, upcoming: 0, undated: total, settled: 0 },
		completeness: "complete",
	});
	const other = { ...row, id: "other", title: "unrelated" };
	const initialMine = view === "my" ? 81 : 29;
	const page = createTasksPageStore(
		{
			query: scope.query,
			page: { items: listed ? [row] : [other], total: 81 },
			mine: initialMine,
			queue: 17,
			counts: counts(81, 160, 42),
			progress: [],
		},
		scope.viewer.accountId,
	);
	function expect(list, done, children, complete, total = 81, queue = 17, mine = initialMine) {
		const { details, edits } = store.getState();
		const view = replayTaskEdits({ ...page.getState(), details }, edits, scope);
		const checklist = list && { total: list.length, complete: done };
		assert.deepEqual(
			view.details,
			list ? { p: { status: "ok", task: { ...task, checklist, checklistItems: list } } } : {},
		);
		assert.deepEqual(view.items, listed ? (list ? [{ ...row, checklist }] : []) : [other]);
		assert.equal(view.queue.total, queue);
		assert.equal(view.total, total);
		assert.equal(view.mine, mine);
		assert.deepEqual(view.counts, counts(total, children, complete));
	}
	function begin(edit) {
		const reply = Promise.withResolvers();
		const saving = saveTaskEdit(store, page, scope, edit, { what: "Test", send: () => reply.promise });
		return async (saved) => {
			reply.resolve(saved ? { status: "ok", value: { task: saved } } : { status: "refused", code: "conflict" });
			await saving;
		};
	}
	return { expect, begin, step, steps, task, store, page, scope };
}

test("INV-counts: paginated checklist saves replay over confirmations and roll back independently", async () => {
	const {
		expect,
		begin,
		step,
		steps: [a, b, c],
	} = taskPage();
	const edit = (step, deleted = false) => begin({ kind: "step", parentId: "p", step, deleted });
	const temp = step("pending:d"),
		d = { ...step("d"), title: "Saved" },
		checked = step("b", "complete");
	const add = edit(temp);
	expect([a, b, c, temp], 1, 161, 42);
	const check = edit(checked);
	expect([a, checked, c, temp], 2, 161, 43);
	await add(d);
	expect([a, checked, c, d], 2, 161, 43);
	await check();
	expect([a, b, c, d], 1, 161, 42);
	const retry = edit(checked);
	expect([a, checked, c, d], 2, 161, 43);
	await retry(checked);
	expect([a, checked, c, d], 2, 161, 43);
	const reopen = edit(b);
	expect([a, b, c, d], 1, 161, 42);
	await reopen(b);
	expect([a, b, c, d], 1, 161, 42);
	const remove = edit(a, true);
	expect([b, c, d], 0, 160, 41);
	await remove({ ...a, deleted: true });
	expect([b, c, d], 0, 160, 41);
});

const receiptId = "7e1f13aa-1312-444d-a9d0-e616cbec8c80";
const accountId = "69baab57-b8bb-4bb4-89c7-22d54e938db9";
function historyPage(next = null) {
	return {
		status: "ok",
		value: {
			taskId: "p",
			items: [
				{
					id: "15e402c6-ee09-4260-b084-62a43fa3c719",
					occurredAt: "2026-01-01T00:00:00.000Z",
					from: null,
					to: "not_started",
					actor: { kind: "former_account" },
					source: "person",
				},
			],
			next,
			completeness: "complete",
		},
	};
}

test("INV-tasks: a status change appends one viewer event to complete history using the latest available status", () => {
	for (const listed of [true, false]) {
		const { store, page, scope, task } = taskPage({ listed });
		const name = listed ? "Ana" : null;
		scope.viewer = { ...scope.viewer, accountId, name };
		const previous = { ...task, status: "blocked" };
		const saved = { ...task, status: "complete" };
		store.getState().actions.details(() => ({ p: { status: "ok", task: previous, history: historyPage() } }));
		const start = Date.now();
		commitParentSave(store, page, scope, previous, { changed: true, receiptId, task: saved }, false);
		const end = Date.now();
		const detail = store.getState().details.p;
		assert.deepEqual(detail.task, saved);
		const { occurredAt } = detail.history.value.items[1];
		assert.equal(new Date(occurredAt).toISOString(), occurredAt);
		assert.ok(Date.parse(occurredAt) >= start && Date.parse(occurredAt) <= end);
		const expected = historyPage();
		expected.value.items.push({
			id: receiptId,
			occurredAt,
			from: listed ? "not_started" : "blocked",
			to: "complete",
			actor: { kind: "account", accountId, displayName: name },
			source: "person",
		});
		assert.deepEqual(detail.history, expected);
	}
});

test("INV-tasks: parent saves preserve history without a confirmed transition or a complete final page", () => {
	for (const { changed = true, status = "complete", created = false, history = historyPage() } of [
		{ changed: false },
		{ status: "not_started" },
		{ created: true, status: "blocked" },
		{ history: { status: "loading" } },
		{ history: { status: "lost" } },
		{ history: { status: "refused", code: "access_denied" } },
		{ history: historyPage(2) },
	]) {
		const { store, page, scope, task } = taskPage({ listed: !created });
		scope.viewer = { ...scope.viewer, accountId, name: null };
		store.getState().actions.details(() => ({ p: { status: "ok", task, history: structuredClone(history) } }));
		const saved = { ...task, title: "Updated", status };
		commitParentSave(store, page, scope, created ? null : task, { changed, receiptId, task: saved }, created);
		const detail = store.getState().details.p;
		assert.deepEqual(detail.history, history);
		assert.deepEqual(detail.task, saved);
		assert.deepEqual(page.getState().items[0], saved);
	}
});

test("INV-tasks: a status change updates the row without creating or replacing unavailable details", () => {
	for (const details of [{}, { p: { status: "loading" } }, { p: { status: "failed", code: "access_denied" } }]) {
		const { store, page, scope, task } = taskPage();
		store.getState().actions.details(() => structuredClone(details));
		const saved = { ...task, status: "complete" };
		commitParentSave(store, page, scope, task, { changed: true, receiptId, task: saved }, false);
		assert.deepEqual(store.getState().details, details);
		assert.deepEqual(page.getState().items[0], saved);
	}
});

test("BUG-16941e12f: reopening a parent during a failed check preserves confirmed progress through retry", async () => {
	const { begin, step, steps, task, store, page, scope } = taskPage();
	store.getState().actions.details(({ p }) => ({ p: { ...p, history: { status: "loading" } } }));
	const view = () =>
		replayTaskEdits({ ...page.getState(), details: store.getState().details }, store.getState().edits, scope);
	const saveParent = (next) =>
		commitParentSave(store, page, scope, view().details.p.task, { changed: true, task: next }, false);
	const checked = step("b", "complete");
	const check = () => begin({ kind: "step", parentId: "p", step: checked, deleted: false });
	function expectChecked(done) {
		const { details, items, counts, queue, total } = view();
		const checklist = { total: 3, complete: done ? 2 : 1 };
		assert.deepEqual(details.p.task.checklistItems, done ? [steps[0], checked, steps[2]] : steps);
		assert.deepEqual(details.p.task.checklist, checklist);
		assert.deepEqual(items[0].checklist, checklist);
		assert.equal(items[0].status, "not_started");
		assert.equal(details.p.task.status, "not_started");
		assert.equal(queue.total, 17);
		assert.equal(total, 81);
		assert.equal(counts.topLevelTotal, 81);
		assert.equal(counts.childTaskTotal, 160);
		assert.equal(counts.childTaskComplete, done ? 43 : 42);
	}
	saveParent({ ...task, status: "complete" });
	const failed = check();
	saveParent(task);
	expectChecked(true);
	await failed();
	expectChecked(false);
	const retry = check();
	expectChecked(true);
	await retry(checked);
	expectChecked(true);
});

test("INV-counts: failed deletion restores a partially complete follow-up with outstanding edits, retry subtracts it once", async () => {
	const { expect, begin, steps, step, task } = taskPage();
	const remove = () => begin({ kind: "delete", id: "p" });
	const gone = () => expect(null, 0, 157, 41, 80, 16, 28);
	const first = remove();
	gone();
	await first();
	expect(steps, 1, 160, 42);
	const temp = step("pending:d");
	const add = begin({ kind: "step", parentId: "p", step: temp, deleted: false });
	const second = remove();
	gone();
	await second();
	expect([...steps, temp], 1, 161, 42);
	await add();
	expect(steps, 1, 160, 42);
	const retry = remove();
	gone();
	await retry({ ...task, deleted: true });
	gone();
});

test("INV-counts: deletion and retry respect Mine and queue membership on and off the page", async () => {
	for (const [options, total, queue, children, complete, mine] of [
		[{ member: false }, 80, 17, 157, 41, 29],
		[{ listed: false }, 80, 16, 157, 41, 28],
		[{ listed: false, view: "my" }, 80, 16, 157, 41, 80],
		[{ listed: false, search: "unrelated" }, 81, 16, 160, 42, 29],
	]) {
		const { expect, begin, task, steps } = taskPage(options);
		const failed = begin({ kind: "delete", id: "p" });
		expect(null, 0, children, complete, total, queue, mine);
		await failed();
		expect(steps, 1, 160, 42);
		const save = begin({ kind: "delete", id: "p" });
		expect(null, 0, children, complete, total, queue, mine);
		await save({ ...task, deleted: true });
		expect(null, 0, children, complete, total, queue, mine);
	}
});
