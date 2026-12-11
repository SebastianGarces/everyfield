import type { LanguageModelV4, LanguageModelV4Middleware } from "@ai-sdk/provider";
import { createOpenAI } from "@ai-sdk/openai";
import { chatPath, evryAvailable, providerAllowed } from "@everyfield/db/provider";
import { APICallError, wrapLanguageModel } from "ai";
import { LIMITS } from "../context/limits.ts";

export type Price = { input: number; output: number; longContextAbove: number };
export type Spend = { price: Price; capMicroUsd: number };
export type QualifiedModel =
	| { status: "qualified"; id: string; model: LanguageModelV4; spend?: Spend }
	| { status: "unavailable"; releaseGate?: "blocked" }
	| { status: "paused" };

const OPENAI: Record<string, Price> = { "gpt-6-luna": { input: 0.1, output: 0.5, longContextAbove: 272_000 } };
const DEFAULT_CAP_USD = 20;
const DEFAULT_DISCOVERY_DAILY_QUESTIONS = 30;

export function discoveryDailyQuestions(env: Record<string, string | undefined> = process.env) {
	const limit = Number(env.EVRY_DISCOVERY_DAILY_QUESTIONS || DEFAULT_DISCOVERY_DAILY_QUESTIONS);
	return Number.isSafeInteger(limit) && limit >= 0 ? limit : DEFAULT_DISCOVERY_DAILY_QUESTIONS;
}

export function selectQualifiedModel(env: Record<string, string | undefined> = process.env): QualifiedModel {
	const paid = paidModel(env);
	if (paid) return { status: "qualified", ...paid, model: withTransientRetry(paid.model) };
	return evryAvailable(env) ? { status: "unavailable" } : { status: "unavailable", releaseGate: "blocked" };
}

export function paidModel(
	env: Record<string, string | undefined>,
): { id: string; model: LanguageModelV4; spend: Spend } | null {
	const id = env.EVRY_MODEL ?? "";
	const price = Object.hasOwn(OPENAI, id) ? OPENAI[id] : undefined;
	const cap = Number(env.EVRY_MONTHLY_CAP_USD || DEFAULT_CAP_USD);
	const path = chatPath(id);
	if (!providerAllowed(env, path)) return null;
	if (!price || !env.OPENAI_API_KEY || !(cap >= 0)) return null;
	return {
		id,
		model: forOpenAI(createOpenAI({ apiKey: env.OPENAI_API_KEY, baseURL: path.baseURL })(id)),
		spend: { price, capMicroUsd: Math.round(cap * 1_000_000) },
	};
}

function forOpenAI(model: LanguageModelV4): LanguageModelV4 {
	return wrapLanguageModel({
		model,
		middleware: {
			specificationVersion: "v4",
			transformParams: async ({ params }) => ({
				...params,
				tools: params.tools?.map((tool) =>
					tool.type === "function" ? { ...tool, inputSchema: withoutStringKeyRule(tool.inputSchema) } : tool,
				),
				responseFormat:
					params.responseFormat?.type === "json" && params.responseFormat.schema
						? { ...params.responseFormat, schema: withoutStringKeyRule(params.responseFormat.schema) }
						: params.responseFormat,
				providerOptions: { ...params.providerOptions, openai: { ...params.providerOptions?.openai, store: false } },
			}),
		},
	}) as LanguageModelV4;
}

const NAMED_SCHEMAS = new Set(["properties", "patternProperties", "definitions", "$defs"]);
const saysOnlyString = (rule: unknown) => JSON.stringify(rule) === '{"type":"string"}';

function withoutStringKeyRule<T>(schema: T, namesSchemas = false): T {
	if (Array.isArray(schema)) return schema.map((item) => withoutStringKeyRule(item)) as T;
	if (!schema || typeof schema !== "object") return schema;
	return Object.fromEntries(
		Object.entries(schema)
			.filter(([key, value]) => namesSchemas || key !== "propertyNames" || !saysOnlyString(value))
			.map(([key, value]) => [key, withoutStringKeyRule(value, !namesSchemas && NAMED_SCHEMAS.has(key))]),
	) as T;
}

const transient = (error: unknown) => APICallError.isInstance(error) && error.isRetryable;

export function transientRetry(
	sleep = (ms: number, signal?: AbortSignal) =>
		new Promise<void>((resolve, reject) => {
			const timer = setTimeout(resolve, ms);
			signal?.addEventListener("abort", () => (clearTimeout(timer), reject(signal.reason)), { once: true });
		}),
): LanguageModelV4Middleware {
	async function retry<T>(call: () => PromiseLike<T>, signal?: AbortSignal): Promise<T> {
		for (let attempt = 0; ; attempt++) {
			try {
				return await call();
			} catch (error) {
				const delay = LIMITS.modelRetryDelaysMs[attempt];
				if (delay === undefined || !transient(error) || signal?.aborted) throw error;
				await sleep(delay, signal);
			}
		}
	}
	return {
		specificationVersion: "v4",
		wrapGenerate: ({ doGenerate, params }) => retry(doGenerate, params.abortSignal),
		wrapStream: ({ doStream, params }) => retry(doStream, params.abortSignal),
	};
}

export function withTransientRetry(model: LanguageModelV4, middleware = transientRetry()): LanguageModelV4 {
	return wrapLanguageModel({ model, middleware }) as LanguageModelV4;
}
