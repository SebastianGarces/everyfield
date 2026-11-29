import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";
import { test } from "node:test";
import { chatPath, EMBEDDING_PATH, providerVerified } from "../../../packages/db/src/provider.ts";

const ROOT = new URL("../../../", import.meta.url);
const WEB = new URL("apps/web/", ROOT);
const web = createRequire(new URL("package.json", WEB));
registerHooks({
	resolve: (specifier, context, next) =>
		specifier === "server-only" ? { url: "data:text/javascript,", shortCircuit: true } : next(specifier, context),
});
const { createElement } = web("react");
const { renderToStaticMarkup } = web("react-dom/server");
const { default: Privacy } = await import(new URL("src/app/privacy/page.tsx", WEB).href);
const { default: Terms } = await import(new URL("src/app/terms/page.tsx", WEB).href);

const { cases } = JSON.parse(readFileSync(new URL("docs/acceptance/evry.json", ROOT), "utf8"));
const { given, action, expected } = cases.find((c: { id: string }) => c.id === "AI44-001");

const textOf = (page: unknown) =>
	renderToStaticMarkup(createElement(page))
		.replace(/<(style|script)[\s\S]*?<\/\1>/g, " ")
		.replace(/<[^>]+>/g, " ")
		.replace(/&#x27;/g, "'")
		.replace(/&quot;/g, '"')
		.replace(/&amp;/g, "&")
		.replace(/\s+/g, " ");

const CHAT = (({ model, endpoint, sdk }) => ({ model, endpoint, sdk }))(chatPath("gpt-6-luna"));
const CONFIRMED = {
	verifiedOn: "2026-11-27",
	programSharing: "off",
	zeroDataRetention: "verified",
	region: "global",
	cache: "in-memory",
	paths: [CHAT, EMBEDDING_PATH],
};
const production = (record: unknown) => ({
	VERCEL_ENV: "production",
	EVRY_MODEL: CHAT.model,
	AI_PROVIDER_RECORD: JSON.stringify(record),
});
const verified = (record: unknown) =>
	providerVerified(production(record), CHAT) || providerVerified(production(record), EMBEDDING_PATH);

const NO_TRAINING = "Our AI model provider does not use your data to train its models";
const NO_KEEPING = "does not keep it after answering";
const OUTSIDE = "These services may process information outside your country.";
const CLAIM =
	/\b(?:model|AI|provider|OpenAI)\b[^.!?"`]{0,80}\b(?:train\w*|keeps?|kept|retain\w*|stores?|stored|shares?|shared)\b|\b(?:train\w*|retain\w*)\b[^.!?"`]{0,80}\b(?:models?|AI|provider)\b/i;
const LITERAL = /"([^"\n]{12,})"|`([^`]{12,})`|>([^<>{}\n]{12,})</g;
const SCREENS = ["apps/web/src/features", "apps/web/src/app/(product)"];

const sources = (dir: string) =>
	(readdirSync(new URL(dir, ROOT), { recursive: true }) as string[])
		.filter((file) => /\.tsx?$/.test(file) && !file.includes(".test."))
		.map((file) => readFileSync(new URL(`${dir}/${file}`, ROOT), "utf8"));
const claims = (text: string) =>
	[...text.matchAll(LITERAL)].map((m) => m[1] ?? m[2] ?? m[3] ?? "").filter((line) => CLAIM.test(line));

test("AC:AI44-001 the served privacy policy, the terms and the ordinary product screens state the verified provider settings: no training, no keeping after answering, and no US-only claim for the model provider", () => {
	const settings = given["behavior-inputs"];
	assert.deepEqual(
		[settings.program_sharing, settings.training_use, settings.optional_response_state],
		[
			CONFIRMED.programSharing !== "off",
			CONFIRMED.programSharing !== "off",
			CONFIRMED.zeroDataRetention !== "verified",
		],
		"the case's inputs are the confirmed production settings",
	);
	assert.equal(verified(CONFIRMED), true, "the confirmed record turns production Evry on");
	for (const [label, record] of [
		["sharing on", { ...CONFIRMED, programSharing: "on" }],
		["retention not verified", { ...CONFIRMED, zeroDataRetention: "claimed" }],
		["no zero data retention", { ...CONFIRMED, zeroDataRetention: false }],
	] as const)
		assert.equal(verified(record), false, `${label} keeps production Evry off, so the policy stays true`);

	const privacy = textOf(Privacy);
	const terms = textOf(Terms);
	assert.ok(privacy.includes(`${NO_TRAINING} and ${NO_KEEPING}.`), "the policy line is served");
	assert.ok(privacy.includes(OUTSIDE), "a global region is disclosed as processing outside your country");
	assert.equal(/United States[^.]*\bmodel\b|\bmodel\b[^.]*United States/i.test(privacy), false);
	assert.deepEqual(claims(`>${terms}<`), [], "the terms make no provider claim of their own");

	const screens = SCREENS.flatMap(sources);
	assert.ok(screens.length > 100, `read ${screens.length} screen files`);
	assert.ok(claims(`>${privacy}<`).length > 0, "the scan finds the policy's own provider line, so a zero means none");
	const notices = screens.flatMap(claims);

	assert.deepEqual(
		{
			policy_sharing: !privacy.includes(NO_TRAINING),
			policy_training: !privacy.includes(NO_TRAINING),
			policy_optional_state: !privacy.includes(NO_KEEPING),
			repeated_workflow_notices: notices.length,
		},
		expected.result,
		notices.join("\n"),
	);
	assert.deepEqual(
		[expected.result.policy_sharing, expected.result.policy_training, expected.result.policy_optional_state],
		[action.arguments.program_sharing, action.arguments.training_use, action.arguments.optional_response_state],
		"the policy states what the settings are",
	);
});
