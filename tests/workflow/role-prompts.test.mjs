import "../support/check-local.mts";
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const root = new URL("../../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const toml = read("evf.toml");

const ROLES = ["planner", "implementer", "ui", "simplifier", "ideator", "comparer", "prototype-merger", "verifier"];

function role(name) {
	const start = toml.indexOf(`[role.${name}]\n`);
	assert.notEqual(start, -1, `evf.toml has [role.${name}]`);
	const rest = toml.slice(start + `[role.${name}]\n`.length);
	const next = rest.search(/^\[/m);
	return next === -1 ? rest : rest.slice(0, next);
}

const promptPath = (name) => /^prompt_file = "([^"]+)"$/m.exec(role(name))?.[1];
const RULES_HEADING = "## This repository's rules";
const rulesOf = (text) => text.slice(text.indexOf(RULES_HEADING), text.lastIndexOf("\n\n"));

test("every evf role has a prompt file on disk, with this repo's rules and no v1 command", () => {
	const shared = new Set();
	for (const name of ROLES) {
		const path = promptPath(name);
		assert.ok(path, `role ${name} sets prompt_file`);
		assert.ok(existsSync(new URL(path, root)), `${path} exists`);
		const text = read(path);
		assert.match(text, /This repository's rules/, path);
		assert.match(text, /production database/, path);
		assert.match(text, /390 and 1440 px/, path);
		assert.match(text, /interactive browser checks with `bin\/app`/, path);
		assert.doesNotMatch(text, /bin\/evf/, path);
		shared.add(rulesOf(text));
	}
	assert.equal(shared.size, 1, "the repo rules are the same text in every prompt");
});

test("a prompt file holds only this repo's rules, because evf adds its built-in prompt itself", () => {
	for (const name of ROLES) {
		const path = promptPath(name);
		assert.ok(
			read(path).startsWith(`${RULES_HEADING}\n`),
			`${path} has text before "${RULES_HEADING}". evf puts its built-in role prompt before this file itself, so delete that text, or move a rule of this repo below the heading.`,
		);
	}
});

test("the verifier stays read-only on an Opus model", () => {
	assert.match(role("verifier"), /^read_only = true$/m);
	assert.match(role("verifier"), /^model = "claude-opus-/m);
});

test("the five owner classes stay in evf.toml, each with an owner outcome", () => {
	const classes = toml.split("[[policy.class]]").slice(1);
	const names = classes.map((block) => /^name = "([^"]+)"$/m.exec(block)?.[1]);
	assert.deepEqual(names, ["document-templates", "landing-marketing", "wiki", "brand-prototype", "workflow-gates"]);
	for (const block of classes) assert.match(block, /^outcome = "owner"$/m);
});

test("the workflow-gates class asks the owner for .github/, evf.toml and the timing exemptions", () => {
	const block = toml
		.replace(/^\s*#.*$/gm, "")
		.split("[[policy.class]]")
		.find((text) => /^name = "workflow-gates"$/m.test(text));
	assert.ok(block, "evf.toml has a workflow-gates class");
	const paths = [.../^paths = \[(.*?)\]/ms.exec(block)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
	for (const path of [".github/", "evf.toml", "tests/workflow/integration-timing-exempt.json"])
		assert.ok(paths.includes(path), `workflow-gates holds ${path}`);
	assert.match(block, /^outcome = "owner"$/m);
});

test("the landing-marketing class holds the public legal copy in design/marketing-copy.json for the owner", () => {
	const holds = (entry, path) => (entry.endsWith("/") ? path.startsWith(entry) : path === entry);
	const block = toml
		.replace(/^\s*#.*$/gm, "")
		.split("[[policy.class]]")
		.find((text) => /^name = "landing-marketing"$/m.test(text));
	assert.ok(block, "evf.toml has a landing-marketing class");
	const paths = [.../^paths = \[(.*?)\]/ms.exec(block)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
	assert.ok(
		paths.some((entry) => holds(entry, "design/marketing-copy.json")),
		"landing-marketing holds design/marketing-copy.json",
	);
	assert.match(block, /^outcome = "owner"$/m);
});

const ROOT_LIMIT = { lines: 80, bytes: 7000 };

function rootProblems(text) {
	const lines = text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
	const bytes = Buffer.byteLength(text);
	return lines > ROOT_LIMIT.lines || bytes > ROOT_LIMIT.bytes
		? [
				`AGENTS.md has ${lines} lines and ${bytes} bytes; the cap is ${ROOT_LIMIT.lines} lines and ${ROOT_LIMIT.bytes} bytes. It loads into every session, so keep only what no check can catch and move detail to a skill (.agents/skills/) or a role note (.agents/roles/).`,
			]
		: [];
}

test("AGENTS.md stays within its always-on budget", () => {
	assert.deepEqual(rootProblems(read("AGENTS.md")), []);
});

test("an AGENTS.md over the line or byte cap fails with where the detail goes", () => {
	assert.deepEqual(rootProblems("rule\n".repeat(80)), []);
	assert.match(rootProblems("rule\n".repeat(81))[0], /81 lines .* a skill \(\.agents\/skills\/\)/);
	assert.match(rootProblems(`${"x".repeat(7001)}\n`)[0], /7002 bytes/);
});
