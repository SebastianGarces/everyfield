import type { PlantSeat } from "@/server/request-context";
import type { RequestActor, WriteTx } from "@everyfield/domain/access";
import { followUpReader } from "@everyfield/domain/followups";
import {
	articleSteps,
	createTemplateReader,
	taskReader,
	withTaskWrite,
	type TaskContext,
	type TaskReply,
	type TaskWriter,
} from "@everyfield/domain/tasks";
import "server-only";
import { outcomeOf, withError } from "@everyfield/contracts/common";
import { HISTORY_PAGE } from "../followups/model.ts";
import { countRequest, listRequest, pageCount, type Outcome, type Suggestions, type TaskQuery } from "./model.ts";
import { tasksMount } from "./mount.ts";
import { readTx, guardedWrite } from "../../server/platform/tx.ts";

const administers = (v: Pick<PlantSeat, "role">) => v.role !== "member";

export async function write<T>(
	viewer: PlantSeat,
	run: (writer: TaskWriter, tx: WriteTx, context: TaskContext) => Promise<TaskReply<T>>,
): Promise<Outcome<T>> {
	const mount = tasksMount();
	return guardedWrite("tasks", async () =>
		withError(await withTaskWrite(mount.db, viewer.authority, (tx, ctx) => run(mount.writer, tx, ctx))),
	);
}

export const templates = createTemplateReader();

export const reader = {
	offer: (tx: WriteTx, v: PlantSeat, transitionId?: string) =>
		templates.readPhaseOffer(tx, v.authority, transitionId ? { transitionId } : {}).then(withError),
	list: (tx: WriteTx, v: PlantSeat, q: TaskQuery) => taskReader.list(tx, v.authority, listRequest(q)).then(withError),
	count: (tx: WriteTx, v: PlantSeat, q: TaskQuery) =>
		taskReader.count(tx, v.authority, countRequest(q)).then(withError),
	get: (tx: WriteTx, v: PlantSeat, taskId: string) => taskReader.get(tx, v.authority, { taskId }).then(withError),
	history: (tx: WriteTx, v: PlantSeat, taskId: string, page = 1) =>
		taskReader.statusHistory(tx, v.authority, { taskId, page, limit: 50 }).then(withError),
};

export async function articleSuggestions(
	authority: RequestActor,
	articleId: string,
	discovery: boolean,
): Promise<Suggestions | null> {
	const steps = articleSteps(articleId);
	if (!steps.length) return null;
	const context = authority.actor.context;
	if (context.kind !== "seat") return discovery ? { steps, viewer: { kind: "discovery" } } : null;
	if (context.owner.kind !== "plant") return { steps, viewer: { kind: "organization" } };
	if (context.role === "member") return { steps, viewer: { kind: "member" } };
	const read = await readTx("tasks", async (tx) =>
		withError(await templates.readStepStates(tx, authority, { articleId })),
	);
	if (read.status !== "ok") return null;
	return { steps, viewer: { kind: "admin", accountId: authority.actor.accountId, states: read.value.states } };
}

export async function loadTask(tx: WriteTx, viewer: PlantSeat, taskId: string) {
	const found = await reader.get(tx, viewer, taskId);
	if (found.status !== "ok") return found;
	if (found.value.status !== "available") return { status: "refused", code: "unavailable" } as const;
	const task = found.value.task;
	const history = await reader.history(tx, viewer, taskId);
	const prerequisites = task.prerequisiteIds.length
		? await taskReader.listPrerequisites(tx, viewer.authority, { taskId }).then(withError)
		: null;
	const origin = task.stepKey
		? await templates.readStepOrigin(tx, viewer.authority, { stepKey: task.stepKey }).then(withError)
		: null;
	const occurrence = task.recurrence
		? await taskReader.findOpenOccurrence(tx, viewer.authority, { taskId }).then(withError)
		: null;
	const contacts =
		task.relation?.kind === "person" && !task.parentId
			? await followUpReader
					.listContactHistory(tx, viewer.authority, {
						personId: task.relation.id,
						taskId: task.id,
						limit: HISTORY_PAGE,
						page: 1,
					})
					.then(outcomeOf)
			: null;
	const ok = <T>(r: Outcome<T> | null) => (r?.status === "ok" ? r.value : null);
	return {
		status: "ok",
		value: {
			task,
			history,
			contacts,
			prerequisites: task.prerequisiteIds.length ? ok(prerequisites) : { taskId: task.id, items: [], blocked: false },
			occurrence: ok(occurrence),
			origin: ok(origin),
		},
	} as const;
}

export async function loadTasksPage(viewer: PlantSeat, query: TaskQuery, open: string | null) {
	return readTx("tasks", async (tx) => {
		let list = await reader.list(tx, viewer, query);
		if (list.status === "ok" && list.value.items.length === 0 && query.page > 1) {
			query = { ...query, page: pageCount(list.value.total) };
			list = await reader.list(tx, viewer, query);
		}
		if (list.status !== "ok") return list;
		const counts = await reader.count(tx, viewer, query);
		if (counts.status !== "ok") return counts;
		const opened = open ? await loadTask(tx, viewer, open) : null;
		const offer = administers(viewer) ? await reader.offer(tx, viewer) : null;
		return {
			status: "ok",
			value: {
				query,
				page: list.value,
				counts: counts.value,
				opened: opened?.status === "ok" ? opened.value : null,
				offer: offer?.status === "ok" && offer.value.status === "open" ? offer.value : null,
			},
		};
	});
}
