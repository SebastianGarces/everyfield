import { lensKey } from "@everyfield/contracts/intelligence";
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
export const COMPUTED_RELEASE_SIGNS = ["committed_adults", "all_team_leaders", "first_service_complete"] as const;
const release = z.discriminatedUnion("on", [
	z.strictObject({ on: z.literal("launch_sunday") }),
	z.strictObject({ on: z.literal("first_vision_meeting") }),
	z.strictObject({ on: z.literal("step"), step: templateKey }),
	z.strictObject({ on: z.literal("sign"), sign: z.enum(COMPUTED_RELEASE_SIGNS) }),
]);
const step = z.strictObject({
	key: templateKey,
	title: line(200),
	description: z.string().max(1000),
	reason: line(120),
	subtasks: z.array(line(200)).min(1).max(10).optional(),
	release: release.optional(),
	lenses: z
		.array(lensKey)
		.min(1)
		.refine((keys) => new Set(keys).size === keys.length, "A step names each lens once")
		.optional(),
});
const stepFile = z.strictObject({
	version: z.literal(1),
	articles: z.array(
		z.strictObject({ articleId: z.uuid(), slug: z.string().min(1), steps: z.array(step).min(1).max(30) }),
	),
});

export type SuggestedStep = z.infer<typeof step> & { articleId: string; slug: string };
export type StepRelease = z.infer<typeof release>;

export function parseSteps(raw: unknown) {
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
	for (const s of byKey.values())
		if (s.release?.on === "step" && (!byKey.has(s.release.step) || s.release.step === s.key))
			throw Error(`steps.json: step ${s.key} waits on an unknown step`);
	return { byKey, byArticle };
}

export const STEPS = parseSteps(source);
export const stepsOf = (articleId: string): readonly SuggestedStep[] => STEPS.byArticle.get(articleId) ?? [];
export function stepOf(key: string): SuggestedStep {
	const found = STEPS.byKey.get(key);
	if (!found) throw Error(`No suggested step ${key}`);
	return found;
}
