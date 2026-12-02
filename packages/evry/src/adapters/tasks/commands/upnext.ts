import { templateKey } from "@everyfield/contracts/tasks";
import { articlePath } from "@everyfield/contracts/wiki";
import { gatedTransaction } from "@everyfield/domain/operations";
import { createTaskWriter, createTemplateReader } from "@everyfield/domain/tasks";
import { z } from "zod";
import type { EvryActor } from "../../../context/actor.ts";
import { EvryRefusal } from "../../../context/errors.ts";
import type { EffectResult } from "../../../proposals/types.ts";
import { createWikiProducer } from "@everyfield/domain/wiki";
import { ownerOrAdmin, value } from "../reads/index.ts";
import { upNextReader } from "../reads/upnext.ts";
import { id } from "../values.ts";
import { accountNamer, card, reviewed } from "./index.ts";

const MAX_STEPS = 30;
const answer = z.enum(["add", "later", "decline"]);
export type UpNextAnswer = z.infer<typeof answer>;
export const UP_NEXT_NOTES = {
	add: (name: string) => `Evry will add these to your tasks. Assigned to ${name} · no due date.`,
	later: () => "These will come back in two weeks, or when you move to your next phase.",
	decline: () => "These won't come back in Up next. You can still add them from their articles.",
	article: (title: string, source: string) =>
		`From "${title}", suggested by ${source}. Tasks already in your list are skipped.`,
} as const;

type Reply = { status: "ok"; value: { receiptId: string } } | { status: "refused"; error: { code: string } };
const many = (replies: readonly Reply[], count: number): EffectResult => {
	const refused = replies.find((r) => r.status === "refused");
	if (refused?.status === "refused") return { refused: refused.error.code };
	const first = replies[0];
	return first?.status === "ok" ? { receiptId: first.value.receiptId, revision: String(count) } : { refused: "conflict" };
};

const answerInput = z.strictObject({
	answer: answer.describe("add puts the steps in Tasks; later is Later; decline is Not for us"),
	stepKeys: z
		.array(templateKey)
		.min(1)
		.max(MAX_STEPS)
		.refine((keys) => new Set(keys).size === keys.length, "repeated step")
		.describe("Step row ids from tasks.readUpNext"),
});
const answerArgs = z.strictObject({ input: answerInput });
export const answerUpNext = reviewed<z.infer<typeof answerInput>>({
	operation: "tasks.answerUpNext",
	description:
		"Propose answering Up next steps exactly as the Up next panel's buttons do: add (each becomes a task assigned to the user, no due date), later (Later: back in two weeks or at the next phase) or decline (Not for us). One answer for every step named.",
	input: answerInput,
	allowed: ownerOrAdmin,
	async review(actor, v, context) {
		const found = await gatedTransaction(context.db, async (tx) =>
			value(await upNextReader.readUpNext(tx, actor.authority, {})),
		);
		const steps = v.stepKeys.map((key) => found.steps.find((s) => s.key === key) ?? null);
		if (steps.includes(null)) throw new EvryRefusal("not_found");
		const name = v.answer === "add" ? ((await accountNamer(context, actor, "any"))(["me"]).names[0] ?? "you") : "";
		return card(
			{
				target: { kind: "plant", id: actor.owner.id, label: found.plantName },
				changes: steps.map((s) => ({ field: s?.title, before: null, after: v.answer })),
				notes: [UP_NEXT_NOTES[v.answer](name)],
			},
			{ input: v },
		);
	},
	async run(tx, context, args, key, reminders) {
		const { input: v } = answerArgs.parse(args);
		const writer = createTaskWriter({ reminders });
		const replies: Reply[] = [];
		for (const [n, stepKey] of v.stepKeys.entries()) {
			const reply = await writer.answerUpNext(tx, context, {
				requestKey: key(`step${n}`),
				input: { stepKey, answer: v.answer },
			});
			replies.push(reply);
			if (reply.status !== "ok") break;
		}
		return many(replies, v.stepKeys.length);
	},
});

const templates = createTemplateReader();
const wiki = createWikiProducer();
async function shown(tx: Parameters<typeof wiki.getArticle>[0], actor: EvryActor, articleId: string) {
	const reply = await wiki.getArticle(tx, actor.authority, { articleId });
	const article = reply.status === "ok" ? reply.value.article : null;
	return article && !article.hidden && article.body != null ? article : null;
}
const articleInput = z.strictObject({
	articleId: id.describe("The Wiki article's articleId, from the article page reference or a Wiki result"),
});
const articleArgs = z.strictObject({
	input: z.strictObject({
		stepKeys: z.array(templateKey).min(1).max(MAX_STEPS),
		assigneeId: id,
		from: z.strictObject({ organizationId: id, articleId: id }).optional(),
	}),
});
export const addArticleSteps = reviewed<z.infer<typeof articleInput>>({
	operation: "tasks.addSteps",
	description:
		"Propose adding one Wiki article's suggested tasks, as its Suggested tasks list shows them on the article page, assigned to the user with no due date. Tasks already in the church's list are skipped.",
	input: articleInput,
	allowed: ownerOrAdmin,
	async review(actor, v, context) {
		const found = await gatedTransaction(context.db, async (tx) => {
			const article = await shown(tx, actor, v.articleId);
			if (!article) return null;
			const source =
				article.sourceKind === "global"
					? ({ kind: "global" } as const)
					: ({ kind: "organization", organizationId: article.sourceId } as const);
			const list = value(await templates.readArticleSteps(tx, actor.authority, { articleId: v.articleId, source }));
			if (!list?.steps.length) return null;
			const states = value(
				await templates.readStepStates(tx, actor.authority, { stepKeys: list.steps.map((s) => s.key) }),
			);
			const listed = new Set(states.states.map((s) => s.key));
			return { article, list, open: list.steps.filter((s) => !listed.has(s.key)) };
		});
		if (!found) throw new EvryRefusal("not_found");
		const named = found.list.source;
		const sourceName = named.kind === "global" ? "Everyfield" : named.name;
		const open = found.open.slice(0, MAX_STEPS);
		const me = (await accountNamer(context, actor, "any"))(["me"]).ids[0] ?? actor.accountId;
		return card(
			{
				target: {
					kind: "article",
					id: found.article.revisionId,
					label: found.article.title,
					articleId: found.article.articleId,
					href: articlePath(found.article.slug),
				},
				changes: open.map((s) => ({ field: s.title, before: null, after: s.subtasks.length ? s.subtasks : null })),
				notes: [UP_NEXT_NOTES.article(found.article.title, sourceName)],
				...(open.length ? {} : { refusal: "Every task from this article is already in your list." }),
			},
			{
				input: {
					stepKeys: open.length ? open.map((s) => s.key) : found.list.steps.slice(0, 1).map((s) => s.key),
					assigneeId: me,
					...(named.kind === "organization"
						? { from: { organizationId: named.organizationId, articleId: v.articleId } }
						: {}),
				},
			},
		);
	},
	async run(tx, context, args, key, reminders) {
		const { input } = articleArgs.parse(args);
		const reply = await createTaskWriter({ reminders }).addSteps(tx, context, { requestKey: key("steps"), input });
		return reply.status === "ok"
			? { receiptId: reply.value.receiptId, revision: String(reply.value.added.length) }
			: { refused: reply.error.code };
	},
});

export const UP_NEXT_COMMANDS = {
	"tasks.answerUpNext": answerUpNext,
	"tasks.addSteps": addArticleSteps,
} as const;
