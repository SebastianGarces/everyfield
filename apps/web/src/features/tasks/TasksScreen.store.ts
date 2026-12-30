import { accountId, instant, recordId } from "@everyfield/contracts/common";
import { createStore, type StoreApi } from "zustand/vanilla";
import { SaveLane, type SaveSpec, type LaneOptions, type Notice, type Wait } from "../../components/save/model.ts";
import type { Report } from "./bulk.tsx";
import {
	checklistCountsAfter,
	countsAfter,
	detailAfterStep,
	matches,
	mineCountAfter,
	queueAfter,
	weeklyProgress,
	type Saved,
	type Step,
	type TaskQuery,
	type Viewer,
	problemText,
	type FollowUpQueue,
	type Invitee,
	type TaskCounts,
	type TaskHistory,
	type TaskItem,
} from "./model.ts";
import type { EditForm } from "./TaskDialog.tsx";
import type { DetailState, PanelEdit } from "./TaskSheet.tsx";
import type { TasksAnswer } from "./TasksScreen.tsx";

export type TaskForm = EditForm | (PanelEdit & { problem?: string });
export const NEW = "new";
export const BULK = "bulk";

export type LaneView = {
	notice: Notice | null;
	editing: TaskForm | null;
	wait: Wait;
	dismiss: () => void;
};

export type LanesView = {
	of: (id: string) => LaneView;
	notices: [string, LaneView][];
};

const IDLE: LaneView = { notice: null, editing: null, wait: null, dismiss: () => {} };

export class Lanes {
	#lanes = new Map<string, SaveLane<TaskForm>>();
	#listeners = new Set<() => void>();
	#view: LanesView | null = null;
	readonly #options: (id: string) => LaneOptions;
	constructor(options: (id: string) => LaneOptions) {
		this.#options = options;
	}
	of = (id: string): SaveLane<TaskForm> => {
		let lane = this.#lanes.get(id);
		if (!lane) {
			lane = new SaveLane<TaskForm>(this.#options(id));
			lane.subscribe(this.changed);
			this.#lanes.set(id, lane);
		}
		return lane;
	};
	changed = () => {
		this.#view = null;
		for (const l of this.#listeners) l();
	};
	subscribe = (listener: () => void) => {
		this.#listeners.add(listener);
		return () => void this.#listeners.delete(listener);
	};
	view = (): LanesView => (this.#view ??= this.#capture());
	#capture(): LanesView {
		const views = new Map<string, LaneView>();
		for (const [id, lane] of this.#lanes) {
			const { notice, editing } = lane.get();
			views.set(id, { notice, editing, wait: lane.wait(), dismiss: lane.dismiss });
		}
		return {
			of: (id) => views.get(id) ?? IDLE,
			notices: [...views].filter(([, v]) => v.notice !== null),
		};
	}
}

export type TasksPageData = {
	queue: FollowUpQueue;
	progress: TasksAnswer["progress"];
	items: TaskItem[];
	counts: TaskCounts;
	total: number;
	mine: number;
	selected: ReadonlySet<string>;
	report: Report | null;
};

export type TasksPageState = TasksPageData & {
	actions: { change: (change: (page: TasksPageData) => Partial<TasksPageData>) => void };
};

export type TasksPageStore = StoreApi<TasksPageState>;

export function createTasksPageStore(answer: TasksAnswer, accountId: string): TasksPageStore {
	return createStore<TasksPageState>()((set, get) => ({
		queue: { total: answer.queue, membership: new Map() },
		progress: answer.progress,
		items: answer.page.items,
		counts: answer.counts,
		total: answer.page.total,
		mine: answer.mine,
		selected: new Set(),
		report: null,
		actions: {
			change: (change) => {
				const page = get();
				const patch = change(page);
				if (!patch.items || patch.mine !== undefined) return set(patch);
				set({ ...patch, mine: mineCountAfter(answer.query, accountId, page.mine, page.items, patch.items) });
			},
		},
	}));
}

export type TaskEdit =
	{ kind: "step"; parentId: string; step: Step; deleted: boolean } | { kind: "delete"; id: string };

type Scope = { query: TaskQuery; viewer: Viewer; today: string | null };
type Snapshot = Pick<TasksPageData, "items" | "counts" | "queue" | "total" | "mine" | "progress"> & {
	details: TasksState["details"];
};

export function replayTaskEdits(base: Snapshot, edits: readonly TaskEdit[], scope: Scope): Snapshot {
	return edits.reduce((page, edit) => applyTaskEdit(page, edit, scope), base);
}

function applyTaskEdit(page: Snapshot, edit: TaskEdit, { query, viewer, today }: Scope): Snapshot {
	const id = edit.kind === "step" ? edit.parentId : edit.id;
	const entry = page.details[id];
	const row = page.items.find((item) => item.id === id);
	const before = row ?? (entry?.status === "ok" ? entry.task : null);
	if (!before) return page;
	const included = !!row || matches(query, before, viewer.accountId);
	if (edit.kind === "delete") {
		const details = { ...page.details };
		delete details[id];
		return {
			details,
			items: page.items.filter((item) => item.id !== id),
			total: page.total - Number(included),
			mine: mineCountAfter(query, viewer.accountId, page.mine, [before], []),
			counts: included ? countsAfter(page.counts, before, null) : page.counts,
			queue: queueAfter(page.queue, before, { ...before, deleted: true }, viewer.role !== "member", viewer.accountId),
			progress: today
				? weeklyProgress([], today, page.progress, [before], query, viewer.accountId).groups
				: page.progress,
		};
	}
	if (entry?.status !== "ok") return page;
	const task = detailAfterStep(entry.task, edit.step, edit.deleted);
	const checklist = task.checklist;
	return {
		...page,
		details: { ...page.details, [id]: { ...entry, task } },
		items: page.items.map((item) => (item.id === id ? { ...item, checklist } : item)),
		counts: included ? checklistCountsAfter(page.counts, before.checklist, checklist) : page.counts,
	};
}

export type TasksState = {
	edits: readonly TaskEdit[];
	details: Record<string, DetailState>;
	openId: string | null;
	dialogFor: string | null;
	deleting: TaskItem | null;
	lanes: Lanes;
	actions: {
		details: (change: (details: Record<string, DetailState>) => Record<string, DetailState>) => void;
		show: (id: string | null) => void;
		arrive: (opened: NonNullable<TasksAnswer["opened"]>) => void;
		dialog: (id: string | null) => void;
		confirmDelete: (task: TaskItem | null) => void;
		startLoading: (id: string) => boolean;
		stopLoading: (id: string) => void;
		openForm: (id: string, form: TaskForm) => void;
		closeForm: (id: string) => void;
		leaveForm: (keep?: string) => void;
		holdBulk: (ids: readonly string[]) => void;
		startBulk: (chosen: readonly string[], start: () => void) => void;
	};
};

export type TasksStore = StoreApi<TasksState>;

export function createTasksStore(init: {
	opened: TasksAnswer["opened"];
	invitee?: Invitee | null;
	report: NonNullable<LaneOptions["report"]>;
}): TasksStore {
	let formLane: string | null = init.invitee ? NEW : null;
	let bulkHeld: readonly string[] = [];
	let bulkChosen: readonly string[] = [];
	const loading = new Set<string>();
	return createStore<TasksState>()((set, get) => {
		const lanes: Lanes = new Lanes((id): LaneOptions => ({
			explain: (code) => problemText(code as never),
			report: init.report,
			busy:
				id === BULK
					? (): boolean => bulkChosen.some((t) => lanes.of(t).wait() !== null)
					: (): boolean => {
							const bulk = lanes.of(BULK).get();
							return (bulk.saving || bulk.notice?.tone === "unknown") && bulkHeld.includes(id);
						},
		}));
		const leaveForm = (keep?: string) => {
			if (!formLane || formLane === keep) return;
			lanes.of(formLane).close();
			formLane = null;
		};
		if (init.invitee) lanes.of(NEW).open({ kind: "edit", task: null, invitee: init.invitee });
		return {
			edits: [],
			details: init.opened ? { [init.opened.task.id]: { status: "ok", ...init.opened } } : {},
			openId: init.opened?.task.id ?? null,
			dialogFor: init.invitee ? NEW : null,
			deleting: null,
			lanes,
			actions: {
				details: (change) => set({ details: change(get().details) }),
				show: (id) => set({ openId: id }),
				arrive: (opened) => {
					leaveForm(opened.task.id);
					set({ details: { ...get().details, [opened.task.id]: { status: "ok", ...opened } }, openId: opened.task.id });
				},
				dialog: (id) => set({ dialogFor: id }),
				confirmDelete: (task) => set({ deleting: task }),
				startLoading: (id) => {
					if (loading.has(id)) return false;
					loading.add(id);
					return true;
				},
				stopLoading: (id) => void loading.delete(id),
				openForm: (id, form) => {
					leaveForm(id);
					formLane = id;
					lanes.of(id).open(form);
					if (form.kind === "edit") set({ dialogFor: id });
				},
				closeForm: (id) => {
					lanes.of(id).close();
					if (formLane === id) formLane = null;
				},
				leaveForm,
				holdBulk: (ids) => {
					bulkHeld = ids;
					for (const id of ids) lanes.of(id);
					lanes.changed();
				},
				startBulk: (chosen, start) => {
					bulkChosen = chosen;
					try {
						start();
					} finally {
						bulkChosen = [];
						lanes.changed();
					}
				},
			},
		};
	});
}

export function commitParentSave(
	store: TasksStore,
	page: TasksPageStore,
	{ query, viewer, today }: Scope,
	previous: TaskItem | null,
	saved: Saved,
	fields: boolean,
) {
	const { task } = saved;
	const row = page.getState().items.find((item) => item.id === task.id);
	const before = previous && (row ?? previous);
	page.getState().actions.change((p) => {
		const wasIn = !!before && !!row;
		const nowIn = fields ? matches(query, task, viewer.accountId) : wasIn;
		const totals = {
			queue: queueAfter(p.queue, before, task, viewer.role !== "member", viewer.accountId),
			progress: today
				? weeklyProgress([task], today, p.progress, before ? [before] : [], query, viewer.accountId).groups
				: p.progress,
		};
		if (!wasIn && !nowIn) return totals;
		const items = !nowIn
			? p.items.filter((r) => r.id !== task.id)
			: row
				? p.items.map((r) => (r.id === task.id ? task : r))
				: before
					? p.items
					: [task, ...p.items];
		const counts =
			saved.changed && (wasIn || !before)
				? countsAfter(p.counts, wasIn ? before : null, nowIn ? task : null)
				: p.counts;
		const total = !before && nowIn ? p.total + 1 : wasIn && !nowIn ? Math.max(0, p.total - 1) : p.total;
		return { ...totals, items, counts, total };
	});
	store.getState().actions.details((d) => {
		const cur = d[task.id];
		if (cur?.status !== "ok") return d;
		const moved = saved.changed && before && before.status !== task.status;
		const occurrence = moved || cur.task.recurrence?.seriesId !== task.recurrence?.seriesId ? null : cur.occurrence;
		let history = cur.history;
		if (moved && history.status === "ok" && history.value.next === null) {
			const event: TaskHistory["items"][number] = {
				id: recordId.parse(saved.receiptId),
				occurredAt: instant.parse(new Date().toISOString()),
				from: before.status,
				to: task.status,
				actor: { kind: "account", accountId: accountId.parse(viewer.accountId), displayName: viewer.name },
				source: "person",
			};
			history = { status: "ok", value: { ...history.value, items: [...history.value.items, event] } };
		}
		return { ...d, [task.id]: { ...cur, task, history, occurrence } };
	});
}

export function commitTaskEdit(
	store: TasksStore,
	page: TasksPageStore,
	scope: Scope,
	edit: TaskEdit,
	pending?: TaskEdit,
) {
	const { items, counts, total, mine, queue, progress } = page.getState();
	const { details, ...next } = applyTaskEdit(
		{ items, counts, total, mine, queue, progress, details: store.getState().details },
		edit,
		scope,
	);
	page.getState().actions.change(() => next);
	store.setState({ details, edits: store.getState().edits.filter((e) => e !== pending) });
}

export type EditSpec = Omit<SaveSpec<TaskForm, Saved>, "ok"> & { ok?: (saved: Saved) => void };
export async function saveTaskEdit(
	store: TasksStore,
	page: TasksPageStore,
	scope: Scope,
	edit: TaskEdit,
	spec: EditSpec,
) {
	const { lanes } = store.getState();
	const lane = lanes.of(edit.kind === "step" ? edit.step.id : edit.id);
	const save = {
		...spec,
		ok: (saved: Saved) => {
			const { id, revision, title, status, assignees, deleted } = saved.task;
			const confirmed: TaskEdit =
				edit.kind === "step" ? { ...edit, step: { id, revision, title, status, assignees }, deleted } : edit;
			commitTaskEdit(store, page, scope, confirmed, edit);
			spec.ok?.(saved);
		},
	};
	if (lane.wait() !== null) return lane.save(save);
	store.setState({ edits: [...store.getState().edits, edit] });
	try {
		await lane.save(save);
	} finally {
		const { edits } = store.getState();
		if (edits.includes(edit)) store.setState({ edits: edits.filter((e) => e !== edit) });
	}
}
