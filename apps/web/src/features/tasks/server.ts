import type { PlantSeat } from "@/server/request-context";
import type { RequestActor, WriteTx } from "@everyfield/domain/access";
import { followUpReader } from "@everyfield/domain/followups";
import {
	createTemplateReader,
	everyfieldRows,
	taskReader,
	withTaskWrite,
	type TaskContext,
	type TaskReply,
	type TaskWriter,
} from "@everyfield/domain/tasks";
import "server-only";
import { outcomeOf, withError } from "@everyfield/contracts/common";
import { HISTORY_PAGE } from "../followups/model.ts";
import {
	countRequest,
	listRequest,
	pageCount,
	type Outcome,
	type StepSource,
	type Suggestions,
	type TaskQuery,
} from "./model.ts";
import { tasksMount } from "./mount.ts";
import { readTx, guardedWrite } from "../../server/platform/tx.ts";
import { invitationService } from "@/server/invitations";
import { invitationRefusals } from "@everyfield/domain/identity";
import type { Invitee } from "./model.ts";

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
	list: (tx: WriteTx, v: PlantSeat, q: TaskQuery) => taskReader.list(tx, v.authority, listRequest(q)).then(withError),
	count: (tx: WriteTx, v: PlantSeat, q: TaskQuery) =>
		taskReader.count(tx, v.authority, countRequest(q)).then(withError),
	get: (tx: WriteTx, v: PlantSeat, taskId: string) => taskReader.get(tx, v.authority, { taskId }).then(withError),
	history: (tx: WriteTx, v: PlantSeat, taskId: string, page = 1) =>
		taskReader.statusHistory(tx, v.authority, { taskId, page, limit: 50 }).then(withError),
};

type StepList = Pick<Suggestions, "steps" | "source">;

function everyfieldList(articleId: string): StepList {
	const steps = everyfieldRows(articleId).map(({ key, title, reason, subtasks }) => ({ key, title, reason, subtasks }));
	return { steps, source: { kind: "global" } };
}

export async function articleSuggestions(
	authority: RequestActor,
	articleId: string,
	source: StepSource,
	discovery: boolean,
): Promise<Suggestions | null> {
	const context = authority.actor.context;
	if (context.kind !== "seat" && !discovery) return null;
	const admin = context.kind === "seat" && context.owner.kind === "plant" && context.role !== "member";
	const viewer: Exclude<Suggestions["viewer"], { kind: "admin" }> =
		context.kind !== "seat"
			? { kind: "discovery" }
			: context.owner.kind !== "plant"
				? { kind: "organization" }
				: { kind: "member" };
	const known = source.kind === "global" ? everyfieldList(articleId) : null;
	if (known && (!known.steps.length || !admin)) return known.steps.length ? { articleId, ...known, viewer } : null;
	const read = await readTx("tasks", async (tx): Promise<Suggestions | null> => {
		let list: StepList | null = known;
		if (!list) {
			const found = withError(await templates.readArticleSteps(tx, authority, { articleId, source }));
			list = found.status === "ok" ? found.value : null;
		}
		if (!list?.steps.length) return null;
		const base = { articleId, steps: list.steps, source: list.source };
		if (!admin) return { ...base, viewer };
		const states = withError(await templates.readStepStates(tx, authority, { stepKeys: list.steps.map((s) => s.key) }));
		if (states.status !== "ok") return null;
		return {
			...base,
			viewer: { kind: "admin", accountId: authority.actor.accountId, states: states.value.states },
		};
	});
	return read && "status" in read ? null : read;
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
		? await templates.readStepOrigin(tx, viewer.authority, { taskId: task.id }).then(withError)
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
		const mine = query.view === "my" ? counts : await reader.count(tx, viewer, { ...query, view: "my" });
		if (mine.status !== "ok") return mine;
		const queue = await followUpReader.listFollowUpOwners(tx, viewer.authority, {
			...(viewer.role === "member" ? { owner: viewer.accountId } : {}),
			limit: 1,
		});
		// The visible list normally excludes completed work. Never report a partial week as a total.
		const progress = await taskReader.list(tx, viewer.authority, {
			...countRequest(query),
			statuses: [],
			limit: 100,
		});
		const opened = open ? await loadTask(tx, viewer, open) : null;
		return {
			status: "ok",
			value: {
				query,
				page: list.value,
				counts: counts.value,
				mine: mine.value.topLevelTotal,
				queue: queue.status === "ok" ? queue.value.matched : null,
				progress:
					progress.status === "ok" && !progress.value.next
						? progress.value.items.map(({ id, category, due, status }) => ({ id, category, due, status }))
						: null,
				opened: opened?.status === "ok" ? opened.value : null,
				missing: opened?.status === "refused",
			},
		};
	});
}

export async function firstTaskInvitee(viewer: PlantSeat, invitationId: string): Promise<Invitee | null> {
	const found = await invitationService()
		.list(viewer.authority, { workspace: viewer.selected })
		.catch((e: unknown) => {
			if (e instanceof invitationRefusals.Refusal) return null;
			throw e;
		});
	const hit = found?.items.find(
		(i) =>
			i.invitationId === invitationId &&
			i.status === "pending" &&
			i.subject.purpose === "seat" &&
			i.subject.role === "member",
	);
	return hit ? { invitationId, email: hit.recipientEmail } : null;
}
