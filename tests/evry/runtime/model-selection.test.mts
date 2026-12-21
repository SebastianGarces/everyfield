import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { Output, streamText, tool, type ToolSet } from "../../../packages/evry/node_modules/ai/dist/index.js";
import { z } from "../../../packages/evry/node_modules/zod/index.js";
import type { EvryActor } from "../../../packages/evry/src/context/actor.ts";
import { paidModel } from "../../../packages/evry/src/runtime/model.ts";
import { modelTools } from "../../../packages/evry/src/runtime/tools.ts";
import { RECORD, streamed, UNVERIFIED, withProvider } from "./provider.mts";
import { evryModel } from "../../../apps/web/src/server/models.ts";

const SCRIPTED = { EVRY_SCRIPTED_MODEL: "1" };
const PAID = { EVRY_MODEL: "gpt-6-luna", OPENAI_API_KEY: "sk-test-not-a-key" };

test("INV-spend: the Evry turn picks the scripted model only off Vercel, on any Vercel environment never", async () => {
	const cases: [string, Record<string, string | undefined>, string | null][] = [
		["local, scripted", SCRIPTED, "evry-scripted"],
		["local, paid and scripted", { ...PAID, ...SCRIPTED }, "evry-scripted"],
		["local, paid", PAID, "gpt-6-luna"],
		["local, neither", {}, null],
		...["production", "preview", "development", "staging", ""].flatMap(
			(vercel): [string, Record<string, string | undefined>, string | null][] => [
				[`${vercel}, scripted`, { ...SCRIPTED, VERCEL_ENV: vercel }, null],
				[
					`${vercel}, paid and scripted`,
					{ ...PAID, ...SCRIPTED, VERCEL_ENV: vercel },
					["preview", "development"].includes(vercel) ? "gpt-6-luna" : null,
				],
			],
		),
	];
	for (const [name, env, model] of cases) {
		const selected = await evryModel(env);
		assert.equal(selected.status === "qualified" ? selected.id : null, model, name);
	}
});

test("INV-provider: production and an unrecognized kind select the paid model only with a verified record, read at each selection", async () => {
	const named = JSON.stringify(RECORD);
	const status = async (env: Record<string, string | undefined>) => {
		const selected = await evryModel(env);
		return selected.status === "unavailable" ? selected : selected.status;
	};
	const blocked = { status: "unavailable", releaseGate: "blocked" };
	for (const VERCEL_ENV of ["production", "Production", "staging", ""]) {
		const env = { ...PAID, VERCEL_ENV };
		assert.deepEqual(await status(env), blocked, `${VERCEL_ENV}, no record`);
		for (const [name, record] of UNVERIFIED)
			assert.deepEqual(
				await status({ ...env, AI_PROVIDER_RECORD: JSON.stringify(record) }),
				blocked,
				`${VERCEL_ENV}, ${name}`,
			);
		assert.equal(await status({ ...env, AI_PROVIDER_RECORD: named }), "qualified", `${VERCEL_ENV}, verified`);
		assert.deepEqual(await status({ VERCEL_ENV, EVRY_MODEL: "gpt-6-luna", AI_PROVIDER_RECORD: named }), {
			status: "unavailable",
		});
		assert.deepEqual(await status({ VERCEL_ENV, AI_PROVIDER_RECORD: named }), blocked, "a record alone names no model");
	}
	for (const VERCEL_ENV of [undefined, "development", "preview"]) {
		assert.equal(await status({ ...PAID, VERCEL_ENV }), "qualified", `${VERCEL_ENV}, no record`);
		assert.equal(await status({ ...PAID, VERCEL_ENV, AI_PROVIDER_RECORD: "claimed" }), "qualified");
		assert.deepEqual(await status({ VERCEL_ENV }), { status: "unavailable" });
	}
});

const owner: EvryActor = {
	authority: null as never,
	accountId: "5b6d1f0e-0000-4000-8000-000000000f01",
	session: "5b6d1f0e-0000-4000-8000-000000000f21" as EvryActor["session"],
	owner: { kind: "plant", id: "5b6d1f0e-0000-4000-8000-000000000001" } as never,
	contextKind: "plant",
	role: "owner",
	seatId: "5b6d1f0e-0000-4000-8000-000000000f31",
	selfPersonId: null,
};
const unused = async () => assert.fail("no tool runs here");
const everyTool = modelTools(owner, {
	read: unused,
	select: unused,
	propose: unused,
	readNotes: unused,
	updateNotes: unused,
	readReview: unused,
});

type Request = { tools?: { name: string; parameters: Record<string, unknown> }[] };
async function paidCall(tools: ToolSet, answer?: z.ZodType) {
	const warned: string[] = [];
	const held = globalThis.AI_SDK_LOG_WARNINGS;
	globalThis.AI_SDK_LOG_WARNINGS = ({ warnings }) => {
		for (const w of warnings) warned.push("feature" in w ? w.feature : w.type);
	};
	try {
		const { sent } = await withProvider(
			() => streamed("{}", 1),
			async () =>
				streamText({
					model: paidModel(PAID)!.model,
					prompt: "Who is new?",
					tools,
					...(answer && { output: Output.object({ schema: answer }) }),
				}).consumeStream(),
		);
		assert.equal(sent.length, 1);
		return { warned, body: sent[0]!.body as Request };
	} finally {
		globalThis.AI_SDK_LOG_WARNINGS = held;
	}
}

test("INV-tool-keys: the paid model gets Evry's tools with no propertyNames warning and the same compose_reads schema, and a rule that limits key names still warns", async () => {
	const { warned, body } = await paidCall(everyTool);
	assert.deepEqual(warned, []);
	assert.deepEqual(body.tools!.map((t) => t.name).sort(), Object.keys(everyTool).sort());
	assert.deepEqual(body.tools!.find((t) => t.name === "compose_reads")!.parameters, {
		$schema: "http://json-schema.org/draft-07/schema#",
		type: "object",
		properties: {
			reads: {
				type: "array",
				minItems: 1,
				description: "At most 8; each input is exactly what its own read tool takes",
				items: {
					type: "object",
					properties: { operation: { type: "string" }, input: { type: "object", additionalProperties: {} } },
					required: ["operation", "input"],
					additionalProperties: false,
				},
			},
		},
		required: ["reads"],
		additionalProperties: false,
	});

	const keyed = (key: z.ZodType<string, string>) => z.strictObject({ counts: z.record(key, z.int()) });
	const input = (schema: z.ZodType) => ({ count: tool({ description: "Count", inputSchema: schema }) });
	const limits = [z.enum(["guests", "members"]), z.string().regex(/^[a-z]+$/), z.string().max(8)];
	for (const key of limits) {
		assert.deepEqual((await paidCall(input(keyed(key)))).warned, ["JSON Schema propertyNames"]);
		assert.deepEqual((await paidCall({}, keyed(key))).warned, ["JSON Schema propertyNames"]);
	}
	assert.deepEqual((await paidCall({}, keyed(z.string()))).warned, []);
	const field = await paidCall(input(z.strictObject({ propertyNames: z.string() })));
	assert.deepEqual(field.body.tools![0]!.parameters.properties, { propertyNames: { type: "string" } });
});
