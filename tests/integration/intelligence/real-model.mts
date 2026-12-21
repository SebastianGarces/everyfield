import { disposableUrl } from "../../support/test-settings.mts";
import { paidModel } from "../../../packages/evry/src/runtime/model.ts";

export const REAL_MODEL_OPT_IN = "ASSESSMENT_EVAL_REAL_MODEL";

export function realModelOptIn(env: Record<string, string | undefined>): { meterUrl: URL } | null {
	if (env[REAL_MODEL_OPT_IN] !== "1") return null;
	const refuse = (why: string) => Error(`${REAL_MODEL_OPT_IN}=1 refused: ${why}`);
	if (env.VERCEL_ENV === "production") throw refuse("never on production");
	if (env.EVRY_SCRIPTED_MODEL === "1") throw refuse("EVRY_SCRIPTED_MODEL=1 keeps the scripted model");
	const url = disposableUrl(env);
	if (!paidModel(env)) throw refuse("EVRY_MODEL=gpt-6-luna and OPENAI_API_KEY are required");
	return { meterUrl: url };
}
