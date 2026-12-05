import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const web = join(dirname(fileURLToPath(import.meta.url)), "../../../apps/web");
const { ESLint } = createRequire(join(web, "package.json"))("eslint");
const eslint = new ESLint({ cwd: web });

async function refusals(body) {
	const source = `import { Input, Textarea } from "@everyfield/ui/controls";

export function Form() {
	return (
		${body}
	);
}
`;
	const [result] = await eslint.lintText(source, { filePath: join(web, "src/features/fixture.tsx") });
	return result.messages.filter((m) => m.ruleId === "no-restricted-syntax").map((m) => m.message);
}

test("INV-a11y: a raw input or textarea with maxLength fails the web lint, since it stops at its limit without saying so", async () => {
	for (const body of ["<input maxLength={200} />", '<textarea maxLength={5000} name="notes" />']) {
		const [message, ...rest] = await refusals(body);
		assert.match(message ?? "", /Use Input or Textarea from @everyfield\/ui/, body);
		assert.deepEqual(rest, [], body);
	}
});

test("INV-a11y: Input and Textarea with maxLength, and raw controls without it, pass the web lint", async () => {
	for (const body of [
		"<Input maxLength={200} />",
		"<Textarea maxLength={5000} />",
		'<input type="checkbox" />',
		"<textarea />",
	]) {
		assert.deepEqual(await refusals(body), [], body);
	}
});
