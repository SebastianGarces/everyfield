import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const CHECK = fileURLToPath(new URL("../../scripts/lint/check-repo-files.mjs", import.meta.url));

function check(t, files) {
	const dir = mkdtempSync(join(tmpdir(), "repo-files-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const put = (path, text) => {
		mkdirSync(dirname(join(dir, path)), { recursive: true });
		writeFileSync(join(dir, path), text);
	};
	put("evf.toml", `[[policy.class]]\nname = "document-templates"\npaths = []\noutcome = "owner"\n`);
	put("packages/domain/src/documents/templates/.keep", "");
	for (const [path, text] of Object.entries(files)) put(path, text);
	execFileSync("git", ["init", "-q"], { cwd: dir });
	const { status, stderr } = spawnSync(process.execPath, [CHECK], {
		cwd: dir,
		encoding: "utf8",
		env: { ...process.env, EVERYFIELD_ROOT: dir },
	});
	return { status, failures: stderr.split("\n").slice(1).filter(Boolean), stderr };
}

const manifest = (dependencies, devDependencies = {}) => JSON.stringify({ dependencies, devDependencies });
const BACKEND =
	"Next.js server actions and route handlers are the backend; no separate server, queue, workflow engine or client query cache";

test("Hugeicons and the Next.js stack pass", (t) => {
	const { status, stderr } = check(t, {
		"package.json": manifest({ next: "16.0.0" }),
		"packages/ui/package.json": manifest({ "@hugeicons/react": "1.1.10" }),
	});
	assert.equal(status, 0, stderr);
});

test("a second icon set or a separate backend stack in any workspace manifest fails by name", (t) => {
	const { status, failures } = check(t, {
		"package.json": manifest({}, { "@tanstack/react-query": "5.0.0" }),
		"apps/web/package.json": manifest({ "lucide-react": "1.0.0", "@phosphor-icons/react": "2.0.0" }),
		"packages/domain/package.json": manifest({ bullmq: "5.0.0", "@temporalio/client": "1.0.0" }),
	});
	assert.equal(status, 1);
	assert.deepEqual(failures.sort(), [
		"apps/web/package.json: depends on @phosphor-icons/react; Hugeicons only",
		"apps/web/package.json: depends on lucide-react; Hugeicons only",
		`package.json: depends on @tanstack/react-query; ${BACKEND}`,
		`packages/domain/package.json: depends on @temporalio/client; ${BACKEND}`,
		`packages/domain/package.json: depends on bullmq; ${BACKEND}`,
	]);
});
