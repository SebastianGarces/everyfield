import type { ReadHint } from "@everyfield/evry";
import type { LanguageModelV4CallOptions, LanguageModelV4Content } from "@ai-sdk/provider";
import { dayText } from "@everyfield/contracts/common";
import { randomUUID } from "node:crypto";

type Prompt = LanguageModelV4CallOptions["prompt"];
const isUser = (message: Prompt[number]) => message.role === "user";
const userIndex = (prompt: Prompt) => prompt.findLastIndex(isUser);
export const userMessages = (prompt: Prompt) => prompt.filter(isUser);
export const previousUser = (prompt: Prompt) => userMessages(prompt).at(-2);
export const messageText = (message: Extract<Prompt[number], { role: "user" | "assistant" }>) =>
	message.content.flatMap((p) => (p.type === "text" ? [p.text] : [])).join(" ");

export function lastUserText(prompt: Prompt) {
	const user = prompt.findLast(isUser);
	return user ? messageText(user) : "";
}

function turnMessages(prompt: Prompt) {
	const start = userIndex(prompt);
	return { previous: prompt[start - 1], after: prompt.slice(start + 1) };
}

export const afterUser = (prompt: Prompt) => turnMessages(prompt).after;

export function previousAssistant(prompt: Prompt) {
	const start = userIndex(prompt);
	return start < 0 ? undefined : prompt.slice(0, start).findLast((m) => m.role === "assistant");
}

export function lastAssistantText(prompt: Prompt) {
	const answer = previousAssistant(prompt);
	return answer ? messageText(answer) : "";
}

export const systemText = (prompt: Prompt) =>
	prompt.flatMap((m) => (m.role === "system" ? [m.content] : [])).join("\n");

export function churchDayText(system: string) {
	const day = /^Church day: (\d{4}-\d{2}-\d{2})/m.exec(system)?.[1];
	return day && dayText(day);
}

export type Row = { id: string; label: string; fields: Record<string, unknown> };
export type Output = Record<string, unknown> & { readHint?: ReadHint; rows?: Row[]; facts?: Record<string, unknown> };
export type Content = LanguageModelV4Content[];

export const call = (toolName: string, input: unknown): Content => [
	{ type: "tool-call", toolCallId: randomUUID(), toolName, input: JSON.stringify(input) },
];
export const say = (text: string): Content => [{ type: "text", text }];
export const propose = (operation: string, input: unknown) => call("propose_change", { operation, input });

function jsonOutputs<T extends Record<string, unknown>>(after: Prompt): T[] {
	return after.flatMap((m) =>
		m.role === "tool"
			? m.content.flatMap((p) => (p.type === "tool-result" && p.output.type === "json" ? [p.output.value as T] : []))
			: [],
	);
}

export const turnOutputs = <T extends Record<string, unknown>>(prompt: Prompt) => jsonOutputs<T>(afterUser(prompt));

export function turnOf(options: LanguageModelV4CallOptions) {
	const tools = JSON.stringify(options.tools ?? []);
	const { previous, after } = turnMessages(options.prompt);
	const outputs = jsonOutputs<Output>(after);
	return {
		previous,
		offers: (operation: string) => tools.includes(`"${operation}"`),
		last: outputs.at(-1),
		of: (operation: string) => outputs.findLast((o) => o.operation === operation),
	};
}

export function refusedText(last: Output) {
	return typeof last.problem === "string" ? last.problem : `I couldn't prepare that (${String(last.error)}).`;
}
