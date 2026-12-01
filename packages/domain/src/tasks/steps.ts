import { templateKey } from "@everyfield/contracts/tasks";
import { z } from "zod";
import source from "../../../../docs/reference/wiki/steps.json" with { type: "json" };

const line = (max: number) =>
	z
		.string()
		.min(1)
		.max(max)
		.regex(/^[^\n]+$/)
		.refine((text) => !/\brequired\b/i.test(text), "Steps are benchmarks, never requirements");
const step = z.strictObject({
	key: templateKey,
	title: line(200),
	description: z.string().max(1000),
	reason: line(120),
	subtasks: z.array(line(200)).min(1).max(10).optional(),
});
const stepFile = z.strictObject({
	version: z.literal(1),
	articles: z.array(
		z.strictObject({ articleId: z.uuid(), slug: z.string().min(1), steps: z.array(step).min(1).max(30) }),
	),
});

export type SuggestedStep = z.infer<typeof step> & { articleId: string; slug: string };

function index(raw: unknown) {
	const file = stepFile.parse(raw);
	const byKey = new Map<string, SuggestedStep>();
	const byArticle = new Map<string, readonly SuggestedStep[]>();
	for (const article of file.articles) {
		if (byArticle.has(article.articleId)) throw Error(`steps.json lists article ${article.articleId} twice`);
		const steps = article.steps.map((s) => ({ ...s, articleId: article.articleId, slug: article.slug }));
		for (const s of steps) {
			if (byKey.has(s.key)) throw Error(`steps.json repeats step ${s.key}`);
			byKey.set(s.key, s);
		}
		byArticle.set(article.articleId, steps);
	}
	return { byKey, byArticle };
}

export const STEPS = index(source);
export const stepsOf = (articleId: string): readonly SuggestedStep[] => STEPS.byArticle.get(articleId) ?? [];
export function stepOf(key: string): SuggestedStep {
	const found = STEPS.byKey.get(key);
	if (!found) throw Error(`No suggested step ${key}`);
	return found;
}
