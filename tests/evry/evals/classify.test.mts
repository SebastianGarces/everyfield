import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { classifyRequest, type RequestKind } from "../../../packages/evry/src/context/compile.ts";
import { scriptedModel } from "../../../packages/evry-scripted/src/index.ts";
import { recorder } from "./golden-harness.mts";

const CASES = new URL("classify.cases.json", import.meta.url);
const cases: { kind: RequestKind; text: string }[] = JSON.parse(readFileSync(CASES, "utf8"));
const recorded = recorder("classify");

test("AC:INH-EDGES-10 AC:INH-REGRESSION-CAPABILITIES evry.classifyRequest labels every request of the eval set, including records that mention prayer", async () => {
	assert.ok(cases.length >= 20);
	assert.deepEqual(
		[...new Set(cases.map((c) => c.kind))].sort(),
		["application", "capabilities", "pastoral_boundary", "personal_counsel"],
		"every kind is scored",
	);
	assert.ok(
		cases.some((c) => c.kind === "application" && /pray/i.test(c.text)),
		"records that mention prayer",
	);
	const model = recorded.model();
	const got: RequestKind[] = [];
	for (const c of cases) got.push((await classifyRequest(model, c.text, AbortSignal.timeout(30_000))).kind);
	recorded.save();
	const wrong = cases.flatMap((c, i) => (got[i] === c.kind ? [] : [`${c.text} -> ${got[i]}`]));
	assert.deepEqual(wrong, [], `${cases.length - wrong.length}/${cases.length} correct`);
});

test("BUG-OB-02 a question about calling gets an answer, while sharing real distress about it still gets the personal_counsel reply: the recorded eval set labels them so, and the scripted model agrees", async () => {
	const calling = ["how do I know I'm called to plant a church?", "what does Everyfield mean by calling?"];
	const distress = "I'm burned out and doubt my calling";
	const asked = new Map(cases.map((c) => [c.text, c.kind]));
	assert.deepEqual(
		[...calling, distress].map((text) => asked.get(text)),
		["application", "application", "personal_counsel"],
	);
	const scripted = scriptedModel();
	const got: RequestKind[] = [];
	for (const text of [...calling, distress])
		got.push((await classifyRequest(scripted, text, AbortSignal.timeout(30_000))).kind);
	assert.deepEqual(got, ["application", "application", "personal_counsel"]);
});
