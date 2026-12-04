import type { Database } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import { gatedTransaction } from "@everyfield/domain/operations";
import { createFacts } from "@everyfield/domain/intelligence";
import { createUpNextReader } from "@everyfield/domain/tasks";
import { upNextArticleHref, type UpNextStep } from "@everyfield/contracts/tasks";
import { z } from "zod";
import type { EvryActor } from "../../../context/actor.ts";
import type { ReadAdapter, SourceResult, SourceRow } from "../../../catalog/types.ts";
import { phaseName } from "../../../catalog/labels.ts";
import { inPlant, listTasks, ownerOrAdmin, value } from "./index.ts";

const facts = createFacts();
export const upNextReader = createUpNextReader({
	criteria: async (db, authority) => {
		const r = await facts.readFacts(db, authority);
		return r.status === "ok" ? r.value.criteria : null;
	},
});

export const UP_NEXT_WORDS = {
	opener: (plant: string) => `Here's what's up next for ${plant}, and what's open in your tasks.`,
	empty: (plant: string) =>
		`Nothing new in Up next right now, and you have no open tasks. New steps will show up as ${plant} moves forward.`,
	member: (plant: string) =>
		`Here are the tasks assigned to you this week. New steps for ${plant} are added by its Owners and Admins.`,
	memberNone: (plant: string) =>
		`You don't have any tasks assigned to you right now. New steps for ${plant} are added by its Owners and Admins.`,
	memberAdd: (plant: string) =>
		`Only an Owner or Admin can add suggested steps to ${plant}'s tasks. I can list the ones that look useful so you can pass them along.`,
	phase: (from: string, to: string) =>
		`The signs for ${from} look met. Moving to ${to} is your call. Here's the change if you'd like it.`,
	counsel: (step: string, article: string) =>
		`For "${step}", read ${article} and talk it through with your own church's leaders.`,
} as const;

const lowered = (reason: string) => {
	const text = reason.trim().replace(/\.$/, "");
	return /^[A-Z](?![A-Z])/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text;
};
function stepLines(step: Pick<UpNextStep, "title" | "reason" | "article">) {
	const a = step.article;
	if (!a) return { line: `${step.title}: ${step.reason}`, why: `It's suggested because ${lowered(step.reason)}.` };
	const from = `"[${a.title}](${upNextArticleHref(a)})", suggested by ${a.source.name}`;
	return {
		line: `${step.title}: ${step.reason} (from ${from})`,
		why: `It's suggested because ${lowered(step.reason)}. It comes from ${from}.`,
	};
}

function stepRow(step: UpNextStep): SourceRow {
	return {
		kind: "step",
		id: step.key,
		label: step.title,
		fields: {
			reason: step.reason,
			article: step.article?.title ?? null,
			articleHref: step.article ? upNextArticleHref(step.article) : null,
			suggestedBy: step.article?.source.name ?? null,
			finding: step.finding ? `${step.finding.label} (${step.finding.standing})` : null,
			...stepLines(step),
		},
	};
}

const plantName = async (tx: Parameters<ReadAdapter<unknown>["invoke"]>[0], actor: EvryActor) => {
	const r = await tx.execute(sql`SELECT name FROM plant WHERE id=${actor.owner.id}::uuid`);
	return z.strictObject({ name: z.string() }).parse(r.rows[0]).name;
};

const input = z.strictObject({ page: z.int().min(1).max(100).optional().describe("The page of open tasks") });
export const readUpNext: ReadAdapter<z.infer<typeof input>> = {
	operation: "tasks.readUpNext",
	description:
		"What needs the user this week. For an Owner or Admin: the church's Up next steps as the Overview's Up next panel shows them (each with its reason, article and Source, and ready-made line and why sentences), then the church's open tasks, and whether the phase signs look met. For a Member: only the open tasks assigned to them. facts.opener is the line to open the reply with.",
	input,
	allowed: inPlant,
	async invoke(tx, actor, v): Promise<SourceResult> {
		const member = actor.role === "member";
		const tasks = await listTasks.invoke(tx, actor, { mine: member, page: v.page, limit: 25 }, null);
		const openTasks = tasks.total ?? tasks.rows.length;
		if (member) {
			const plant = await plantName(tx, actor);
			return {
				...tasks,
				operation: "tasks.readUpNext",
				facts: {
					church: plant,
					opener: openTasks ? UP_NEXT_WORDS.member(plant) : UP_NEXT_WORDS.memberNone(plant),
					memberAdd: UP_NEXT_WORDS.memberAdd(plant),
					openTasks: tasks.total,
				},
			};
		}
		const found = value(await upNextReader.readUpNext(tx, actor.authority, {}));
		const steps = v.page && v.page > 1 ? [] : found.steps.map(stepRow);
		const plant = found.plantName;
		const empty = found.steps.length === 0 && openTasks === 0;
		return {
			...tasks,
			operation: "tasks.readUpNext",
			status: "available",
			rows: [...steps, ...tasks.rows],
			total: tasks.total === null ? null : found.steps.length + tasks.total,
			exclusions: ["steps saved for later until they come back", "steps set aside as Not for us", ...tasks.exclusions],
			facts: {
				church: plant,
				opener: empty ? UP_NEXT_WORDS.empty(plant) : UP_NEXT_WORDS.opener(plant),
				upNextSteps: found.steps.length,
				openTasks: tasks.total,
				savedForLater: found.later,
				phase: phaseName(found.phase.phase),
				nextPhase: found.ready ? phaseName(found.ready.next.phase) : null,
				nextPhaseNumber: found.ready?.next.phase ?? null,
				phaseLeadIn: found.ready
					? UP_NEXT_WORDS.phase(phaseName(found.phase.phase), phaseName(found.ready.next.phase))
					: null,
			},
		};
	},
};

export async function stepPointer(db: Database, actor: EvryActor, text: string): Promise<string | null> {
	if (!ownerOrAdmin(actor)) return null;
	const said = text.toLowerCase();
	const found = await gatedTransaction(db, (tx) => upNextReader.readUpNext(tx, actor.authority, {}));
	if (found.status !== "ok") return null;
	const step = found.value.steps.find((s) => s.article && said.includes(s.title.toLowerCase()));
	return step?.article
		? UP_NEXT_WORDS.counsel(step.title, `"[${step.article.title}](${upNextArticleHref(step.article)})"`)
		: null;
}

export const UP_NEXT_READS = [readUpNext] as const;
