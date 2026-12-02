import type { LanguageModelV4CallOptions, LanguageModelV4Content } from "@ai-sdk/provider";
import { randomUUID } from "node:crypto";
import { UP_NEXT_WORDS } from "@everyfield/evry";

type Prompt = LanguageModelV4CallOptions["prompt"];
type Row = { kind: string; id: string; label: string; fields: Record<string, unknown> };
type Output = {
	operation?: string;
	rows?: Row[];
	facts?: Record<string, unknown>;
	error?: string;
	proposalId?: string;
};

const WEEK = /\bwhat needs me this week\b|\bwhat'?s assigned to me this week\b/i;
const WHY = /\bwhy was (?:this step|["“](.+?)["”]) suggested\b/i;
const ADD = /^add these\b|\badd ["“](.+?)["”] to (?:my|our) tasks\b/i;
const LATER = /\b(?:set|save) (these|["“].+?["”]) (?:to|for) later\b/i;
const DECLINE = /(?:\bset )?(\bthese|["“].+?["”]) (?:to|are|is) not for us\b/i;
const ARTICLE = /\badd tasks from this article\b/i;
const PHASE = /\bsigns look met\b.*\bmove\b|\bmove\b.*\bsigns look met\b/i;
const VERIFIED = "Verified references on the user's page: ";

const say = (text: string): LanguageModelV4Content[] => [{ type: "text", text }];
const call = (toolName: string, input: unknown): LanguageModelV4Content => ({
	type: "tool-call",
	toolCallId: randomUUID(),
	toolName,
	input: JSON.stringify(input),
});
const read = () => [call("tasks_read", { operation: "tasks.readUpNext", input: {} })];
const propose = (operation: string, input: unknown) => [call("propose_change", { operation, input })];

function outputs(prompt: Prompt): Output[] {
	const start = prompt.findLastIndex((m) => m.role === "user");
	return prompt
		.slice(start + 1)
		.flatMap((m) =>
			m.role === "tool"
				? m.content.flatMap((p) =>
						p.type === "tool-result" && p.output.type === "json" ? [p.output.value as Output] : [],
					)
				: [],
		);
}
function articleReference(prompt: Prompt): string | null {
	const system = prompt.find((m) => m.role === "system")?.content;
	const line = typeof system === "string" ? system.split(VERIFIED)[1]?.split("\n")[0] : undefined;
	const refs = line ? (JSON.parse(line) as { kind: string; id: string }[]) : [];
	return refs.find((r) => r.kind === "article")?.id ?? null;
}
const unquote = (text: string) => text.replace(/^["“]|["”]$/g, "");
const steps = (o: Output) => (o.rows ?? []).filter((r) => r.kind === "step");
const named = (o: Output, name: string | undefined) =>
	name === undefined || /^these$/i.test(name)
		? steps(o)
		: steps(o).filter((r) => r.label.toLowerCase() === unquote(name).toLowerCase());

function weekAnswer(o: Output) {
	const tasks = (o.rows ?? []).filter((r) => r.kind === "task");
	const lines = [
		String(o.facts?.opener),
		...steps(o).map((r) => `- ${String(r.fields.line)}`),
		...(tasks.length ? ["", "Open tasks:"] : []),
		...tasks.map((r) => {
			const due = r.fields.due ? `, due ${String(r.fields.due)}` : "";
			const owners = r.fields.owners ? ` (${String(r.fields.owners)}${due})` : due ? ` (${due.slice(2)})` : "";
			return `- ${r.label}${owners}`;
		}),
	];
	return lines.join("\n");
}

function intent(text: string) {
	if (WEEK.test(text)) return { kind: "week" as const };
	const why = WHY.exec(text);
	if (why) return { kind: "why" as const, name: why[1] };
	if (ARTICLE.test(text)) return { kind: "article" as const };
	const add = ADD.exec(text);
	if (add) return { kind: "answer" as const, answer: "add", name: add[1] };
	const later = LATER.exec(text);
	if (later) return { kind: "answer" as const, answer: "later", name: later[1] };
	const decline = DECLINE.exec(text);
	if (decline) return { kind: "answer" as const, answer: "decline", name: decline[1] };
	if (PHASE.test(text)) return { kind: "phase" as const };
	return null;
}

export function upNextStep(options: LanguageModelV4CallOptions, text: string): LanguageModelV4Content[] | null {
	const want = intent(text);
	if (!want) return null;
	const tool = (name: string) => JSON.stringify(options.tools?.find((t) => t.name === name) ?? {});
	if (!tool("tasks_read").includes('"tasks.readUpNext"')) return null;
	const proposes = (op: string) => tool("propose_change").includes(`"${op}"`);
	const out = outputs(options.prompt);
	if (out.some((o) => typeof o.proposalId === "string"))
		return say("I prepared a review. Nothing changes until you approve it.");
	const failed = out.findLast((o) => typeof o.error === "string");
	if (failed) return say(`I couldn't prepare that (${String(failed.error)}).`);
	if (want.kind === "article" && proposes("tasks.addSteps")) {
		const articleId = articleReference(options.prompt);
		return articleId
			? propose("tasks.addSteps", { articleId })
			: say("Open the article whose suggested tasks you'd like, then ask me again.");
	}
	const found = out.findLast((o) => o.operation === "tasks.readUpNext");
	if (!found) return read();
	const church = String(found.facts?.church ?? "");
	switch (want.kind) {
		case "week":
			return say(weekAnswer(found));
		case "why": {
			const step = named(found, want.name)[0];
			return say(step ? String(step.fields.why) : "That step isn't in Up next right now.");
		}
		case "article":
			return say(UP_NEXT_WORDS.memberAdd(church));
		case "answer": {
			if (!proposes("tasks.answerUpNext")) return say(UP_NEXT_WORDS.memberAdd(church));
			const chosen = named(found, want.name);
			if (!chosen.length) return say("I can't find that step in Up next right now. I prepared nothing.");
			return propose("tasks.answerUpNext", { answer: want.answer, stepKeys: chosen.map((r) => r.id) });
		}
		case "phase": {
			const lead = found.facts?.phaseLeadIn;
			if (typeof lead !== "string" || !proposes("phases.transition"))
				return say("Not every sign for this phase looks met yet, so I prepared nothing.");
			return [
				...say(lead),
				...propose("phases.transition", { toPhase: Number(found.facts?.nextPhaseNumber), reason: text }),
			];
		}
	}
}
