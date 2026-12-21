import "../../../tests/support/check-local.mts";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";
import {
	chmodSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	openSync,
	readdirSync,
	readFileSync,
	realpathSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import {
	MAIL_KEYS,
	runSeed,
	source,
	startQuietDatabase,
	stopQuietDatabase,
	tsxRun,
	type QuietDatabase,
} from "./fixtures.ts";
import { DEV_ENDPOINT, PROD_ENDPOINT, QA_LOGINS, QA_PASSWORD, seedRefusal } from "../qa-guard.ts";
import { seedLinks } from "../qa.ts";

const NEON_PASSWORD = "npg_SentinelNeonPassword01";
const BYPASS = "sentinel-bypass-secret-0f1e2d3c";
const API_KEY = "re_sentinel_resend_key_99";

const DEV = { id: DEV_ENDPOINT, branch_id: "br-dev" };
const PROD = { id: `${PROD_ENDPOINT}-b8tvq4ha`, branch_id: "br-main" };
const BRANCHES = [
	{ id: "br-dev", name: "development" },
	{ id: "br-main", name: "main" },
];

const TEST_MINUTE = 1_000;
const TEST_OFFSET = Math.round(TEST_MINUTE / 30);

function setup(endpoints = [DEV, PROD], seedPath = "tools/qa/qa-seed.ts") {
	const dir = realpathSync(mkdtempSync(join(tmpdir(), "qa-test-"))),
		root = join(dir, "repo"),
		bin = join(dir, "bin"),
		state = join(dir, "stub-state"),
		temp = join(dir, "tmp");
	for (const d of [root, bin, state, temp]) mkdirSync(d);
	const git = (...args: string[]) => spawnSync("git", ["-C", root, ...args], { encoding: "utf8" });
	git("init", "--quiet", "-b", "main");
	mkdirSync(dirname(join(root, seedPath)), { recursive: true });
	writeFileSync(join(root, seedPath), "// placeholder\n");
	git("add", ".");
	git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "--quiet", "-m", "init");
	git("branch", "feature/nora-qa");
	writeFileSync(join(state, "endpoints.json"), JSON.stringify({ endpoints }));
	writeFileSync(join(state, "branches.json"), JSON.stringify(BRANCHES));
	const stub = (name: string, body: string) => {
		writeFileSync(
			join(bin, name),
			`#!${process.execPath}
const fs = require("node:fs"), path = require("node:path");
const a = process.argv.slice(2), S = ${JSON.stringify(state)};
fs.appendFileSync(path.join(S, ${JSON.stringify(name + ".log")}), JSON.stringify(a) + "\\n");
const read = (f) => JSON.parse(fs.readFileSync(path.join(S, f), "utf8"));
const write = (f, v) => fs.writeFileSync(path.join(S, f), JSON.stringify(v));
${body}
`,
		);
		chmodSync(join(bin, name), 0o755);
	};
	const run = join(dir, "run");
	mkdirSync(run);
	mkdirSync(join(root, "bin"));
	writeFileSync(
		join(root, "bin/qa"),
		`#!/bin/sh\nexec "${process.execPath}" "${join(source, "tools/qa/main.ts")}" "$@"\n`,
		{ mode: 0o755 },
	);
	stub("launchctl", `if (a[0] === "bootstrap") fs.copyFileSync(a[2],path.join(S,"agent.plist"));`);
	for (const name of ["deployments", "alias"]) writeFileSync(join(state, name + ".json"), "{}");
	const cs = `postgres://neondb_owner:${NEON_PASSWORD}@ep-qa-branch-a1.c-14.us-east-1.aws.neon.tech/neondb?sslmode=require`;
	stub(
		"neonctl",
		`if (a[0] === "api") console.log(JSON.stringify(read("endpoints.json")));
else if (a[0] === "branches" && a[1] === "list") console.log(JSON.stringify(read("branches.json")));
else if (a[0] === "branches" && a[1] === "create") {
	const name = a[a.indexOf("--name") + 1], branch = { id: "br-" + name, name, project_id:"cool-math-76767811", parent_id:"br-dev" };
	write("branches.json", [...read("branches.json"), branch]);
	console.log(JSON.stringify({ branch }));
} else if (a[0] === "branches" && a[1] === "delete") write("branches.json", read("branches.json").filter((b) => b.id !== a[2]));
else if (a[0] === "connection-string") console.log(a.includes("--pooled") ? ${JSON.stringify(cs.replace("-a1.", "-a1-pooler."))} : ${JSON.stringify(cs)});
else process.exit(9);`,
	);
	stub(
		"corepack",
		`if (a.includes("--frozen-lockfile")) process.exit(0);
if (a.includes("db:migrate")) {
	console.log("migrating " + process.env.DATABASE_URL);
	console.error("using " + process.env.DATABASE_URL_UNPOOLED);
	process.exit(fs.existsSync(path.join(S, "FAIL_MIGRATE")) ? 1 : 0);
}
fs.writeFileSync(path.join(S, "role-password"), process.env.QA_ROLE_PASSWORD || "");
write("seed-keys.json", { IDENTITY_MAIL_KEY: process.env.IDENTITY_MAIL_KEY, IDENTITY_ADDRESS_KEY: process.env.IDENTITY_ADDRESS_KEY });
write("seed-recipients.json", { QA_TEST_RECIPIENTS: process.env.QA_TEST_RECIPIENTS ?? null });
console.log("seeded with " + process.env.QA_ROLE_PASSWORD);
// A SEED_OUT file holds more lines the seed prints, as a seed that made an old invitation does.
if (fs.existsSync(path.join(S, "SEED_OUT"))) console.log(fs.readFileSync(path.join(S, "SEED_OUT"), "utf8"));
// A FAIL_SEED file makes the seed fail and print the keys it got, as a leaky seed would.
if (fs.existsSync(path.join(S, "FAIL_SEED"))) {
	console.error("seed failed with " + process.env.IDENTITY_MAIL_KEY + " and " + process.env.IDENTITY_ADDRESS_KEY);
	process.exit(1);
}`,
	);
	stub(
		"vercel",
		`if (a[0] === "deploy") {
	const env = {};
	for (let i = 0; i < a.length; i++) if (a[i] === "-e") { const [k, ...v] = a[i + 1].split("="); env[k] = v.join("="); }
	write("deploy-env.json", env);
	const url = "everyfield-"+env.QA_PREVIEW_ID+"-team.vercel.app";
	write("deployments.json",{...read("deployments.json"),[url]:{id:"dpl_"+env.QA_PREVIEW_ID.split("-").pop(),url,projectId:JSON.parse(fs.readFileSync(".vercel/project.json")).projectId,target:null,meta:{qaPreviewId:a[a.indexOf("--meta")+1].split("=")[1]}}});
	write("deploy-link.json", JSON.parse(fs.readFileSync(".vercel/project.json", "utf8")));
	console.error("Inspect: https://vercel.com/x  bypass ${BYPASS}");
	// A DEPLOY_JSON file prints what Vercel CLI 65 prints off a terminal: one JSON object, the URL at deployment.url.
	if (fs.existsSync(path.join(S, "DEPLOY_JSON"))) {
		console.error("  Preview         https://everyfield-json456-team.vercel.app");
		console.log(JSON.stringify({
			status: "ok",
			deployment: { id: "dpl_json456", url: "https://everyfield-json456-team.vercel.app", readyState: "READY" },
			message: "Deployment everyfield-json456-team.vercel.app ready.",
			next: [{ command: "vercel curl https://everyfield-json456-team.vercel.app", when: "Verify deployment" }],
		}, null, 2));
	} else console.log("https://"+url);
} else if (a[0] === "curl" && a[1] === "/api/qa/stop") {
	// The STOP-P0 push: record the preview's secret and the state it sets; STOP_404 plays a deployment built before the route.
	fs.appendFileSync(path.join(S, "stop-calls.log"), JSON.stringify({
		at: Date.now(),
		authorization: fs.readFileSync(a[a.indexOf("--header") + 1].slice(1), "utf8"),
		body: JSON.parse(a[a.indexOf("--data") + 1]),
	}) + "\\n");
	if (fs.existsSync(path.join(S, "STOP_404"))) { process.stdout.write("Not Found\\nqa-cron-http:404\\n"); process.exit(0); }
	process.stdout.write('{"status":"ok"}\\nqa-cron-http:200\\n');
} else if (a[0] === "curl" && a[1] === "/api/qa/heartbeat") {
	// T-852: drive's heartbeat. HEARTBEAT_FAIL plays a preview that does not answer; HEARTBEAT_404 one built before the route.
	fs.appendFileSync(path.join(S, "heartbeat-calls.log"), JSON.stringify({
		at: Date.now(),
		authorization: fs.readFileSync(a[a.indexOf("--header") + 1].slice(1), "utf8"),
		driver:process.ppid,
		method: a[a.indexOf("--request") + 1],
	}) + "\\n");
	if (fs.existsSync(path.join(S, "HEARTBEAT_404"))) { process.stdout.write("Not Found\\nqa-cron-http:404\\n"); process.exit(0); }
	if (fs.existsSync(path.join(S, "HEARTBEAT_FAIL"))) { process.stdout.write("Bad Gateway\\nqa-cron-http:502\\n"); process.exit(0); }
	process.stdout.write('{"status":"ok","heard_at":"' + new Date().toISOString() + '"}\\nqa-cron-http:200\\n');
} else if (a[0] === "curl") {
	// T-255: the scheduled-send driver. Record the target, the linked project and the Authorization header curl got.
	const file = a[a.indexOf("--header") + 1].slice(1);
	fs.appendFileSync(path.join(S, "cron-calls.log"), JSON.stringify({
		path: a[1],
		deployment: a[a.indexOf("--deployment") + 1],
		linked: JSON.parse(fs.readFileSync(".vercel/project.json", "utf8")),
		authorization: fs.readFileSync(file, "utf8"),
		mode: fs.statSync(file).mode & 0o777,
	}) + "\\n");
	if (fs.existsSync(path.join(S, "FAIL_CRON"))) { process.stdout.write("Unauthorized\\nqa-cron-http:401\\n"); process.exit(0); }
	process.stdout.write('{"status":"ok","messages":1}\\nqa-cron-http:200\\n');
} else if (a[0] === "alias" && a[1] === "set") write("alias.json", { ...read("alias.json"), [a[3]]: a[2] });
else if (a[0] === "api") {
	const [,version,kind,key] = a[1].split("/");
	const deployments = read("deployments.json");
	const aliases = read("alias.json");
	const alias = kind === "aliases";
	const host = alias ? aliases[key]?.slice(8) : key;
	const d = deployments[host];
	if (fs.existsSync(path.join(S, "OFFLINE"))) process.exit(1);
	if (a.includes("DELETE")) {
		if (!a.includes("--dangerously-skip-permissions")) process.exit(1);
		console.log("HTTP 200 OK\\n");
		if (alias && version === "v2") delete aliases[key.replaceAll("_",".")];
		else if (version === "v13") {
			if (fs.existsSync(path.join(S,"FAIL_DELETE"))) process.exit(1);
			for (const [url, value] of Object.entries(deployments)) if (value.id === key) delete deployments[url];
		} else process.exit(1);
		write("alias.json",aliases);
		write("deployments.json",deployments);
	} else if (!d || fs.existsSync(path.join(S,"removed"))) {
		console.log("HTTP 404 Not Found\\n"); process.exit(1);
	} else {console.log("HTTP 200 OK\\n"); console.log(JSON.stringify(alias ? {alias:key,uid:key.replaceAll(".","_"),deploymentId:d.id,projectId:d.projectId} : d));}
}
`,
	);
	const env = {
		...process.env,
		HOME: dir,
		PATH: `${bin}${delimiter}${process.env.PATH}`,
		TMPDIR: temp,
		VERCEL_AUTOMATION_BYPASS_SECRET: BYPASS,
		RESEND_API_KEY: API_KEY,
	};
	const main = ["--disable-warning=ExperimentalWarning", join(source, "tools/qa/main.ts")];
	const raw = (...args: string[]) =>
		spawnSync(process.execPath, [...main, ...args], { cwd: root, encoding: "utf8", env });
	const qa = (...args: string[]) =>
		args[0] === "up"
			? raw(...args, "--owner", "Nora", "--expires", "2099-01-01T00:00:00Z", "--run", run)
			: raw(...args);
	const hook = (input: string, ...args: string[]) =>
		spawnSync(process.execPath, [...main, "stop-hook", ...args], { cwd: root, encoding: "utf8", env, input });
	const hosts: ChildProcess[] = [];
	const drive = (...flags: string[]) => {
		if (!flags.length) flags.push("--run", run);
		const out = join(dir, `drive-${hosts.length}.out`),
			tickLog = join(dir, `drive-${hosts.length}.ticks`);
		const watch = "data:text/javascript,process.stdin.on('end',()=>process.exit(1)).resume().unref()";
		const child = spawn(process.execPath, ["--import", watch, ...main, "drive", ...flags], {
			cwd: root,
			env: { ...env, QA_DRIVE_MINUTE_MS: String(TEST_MINUTE), QA_DRIVE_TICK_LOG: tickLog },
			stdio: ["pipe", openSync(out, "w"), openSync(out, "a")],
		});
		hosts.push(child);
		const exited = new Promise<number | null>((res) => child.on("exit", (code) => res(code)));
		const entries = () =>
			(existsSync(tickLog) ? readFileSync(tickLog, "utf8").trim().split("\n") : []).map((l) => l.split(" "));
		const plans = () => entries().flatMap(([at, kind, due]) => (kind === "next" ? [{ at: +at!, due: +due! }] : []));
		const ticks = (id: string): { at: number; due: number | "now" }[] =>
			entries().flatMap(([at, kind, of, due]) =>
				kind === "call" && of === id ? [{ at: +at!, due: due === "now" ? ("now" as const) : +due! }] : [],
			);
		const scans = () => entries().flatMap(([at, kind]) => (kind === "scan" ? [+at!] : []));
		const dispatches = () => entries().filter(([, kind]) => ["call", "push", "beat"].includes(kind!));
		return { child, exited, output: () => readFileSync(out, "utf8"), plans, ticks, scans, dispatches };
	};
	const calls = (name: string): string[][] => {
		try {
			return readFileSync(join(state, `${name}.log`), "utf8")
				.trim()
				.split("\n")
				.map((l) => JSON.parse(l));
		} catch {
			return [];
		}
	};
	const stubState = <T>(f: string): T => JSON.parse(readFileSync(join(state, f), "utf8"));
	const done = () => {
		for (const host of hosts) if (host.exitCode === null && host.signalCode === null) host.kill("SIGKILL");
		rmSync(dir, { recursive: true, force: true });
	};
	return { dir, root, temp, state, qa, raw, run, env, hook, drive, calls, stubState, done };
}

function files(dir: string): Array<[string, string]> {
	return readdirSync(dir, { recursive: true, withFileTypes: false })
		.map((rel) => join(dir, String(rel)))
		.filter((p) => statSync(p).isFile())
		.map((p) => [p, readFileSync(p).toString("latin1")]);
}

test("INV-qa-preview: qa up refuses before it creates anything when the parent is missing or production", () => {
	for (const [endpoints, reason] of [
		[[PROD], new RegExp(`No single ${DEV_ENDPOINT} endpoint`)],
		[[DEV, { ...PROD, branch_id: "br-dev" }], /production database/],
	] as const) {
		const s = setup([...endpoints]);
		try {
			const r = s.qa("up", "feature/nora-qa");
			assert.equal(r.status, 1, r.stdout);
			assert.match(r.stderr, /refused before creating anything/);
			assert.match(r.stderr, reason);
			assert.deepEqual(
				s.calls("neonctl").map((c) => c.slice(0, 2)),
				[
					["api", "/projects/cool-math-76767811/endpoints"],
					["branches", "list"],
				],
			);
			assert.deepEqual(s.calls("corepack"), []);
			assert.deepEqual(s.calls("vercel"), []);
			assert.equal(s.qa("list").stdout.trim(), "No open QA previews.");
		} finally {
			s.done();
		}
	}
});

test("INV-qa-secrets: qa up, list and down keep every secret out of output, the store and files; down twice is a no-op", () => {
	const s = setup();
	try {
		const up = s.qa("up", "feature/nora-qa");
		assert.equal(up.status, 0, up.stderr);
		const [idLine, url] = up.stdout.trim().split("\n");
		const id = /^QA preview (qa-feature-nora-qa-[0-9a-f]{16})$/.exec(idLine!)?.[1];
		assert.ok(id, up.stdout);
		assert.equal(url, `https://everyfield-${id}.vercel.app`);

		assert.ok(s.calls("neonctl").some((c) => c.join(" ").startsWith(`branches create --name ${id} --parent br-dev`)));
		assert.deepEqual(
			s.calls("corepack").map((c) => c.slice(0, 2)),
			[
				["pnpm", "install"],
				["pnpm", "db:migrate"],
				["pnpm", "--filter"],
			],
		);
		const env = s.stubState<Record<string, string>>("deploy-env.json");
		assert.deepEqual(Object.keys(env).sort(), [
			"CRON_SECRET",
			"DATABASE_URL",
			"DATABASE_URL_UNPOOLED",
			"EVERYFIELD_STAFF_EMAILS",
			"IDENTITY_ADDRESS_KEY",
			"IDENTITY_AUTH_DATABASE_URL",
			"IDENTITY_DATABASE_URL",
			"IDENTITY_MAIL_KEY",
			"IDENTITY_ORIGIN",
			"IDENTITY_SECRET",
			"LIFECYCLE_CLEANUP_DATABASE_URL",
			"NOTIFICATION_OPT_OUT_KEYS",
			"QA_PREVIEW_ID",
		]);
		assert.equal(env.IDENTITY_ORIGIN, url);
		assert.equal(env.QA_PREVIEW_ID, id);
		assert.equal(
			env.FLAGS_SECRET,
			undefined,
			"Flags Explorer on a QA preview uses tokens Vercel signs (flags 4.5), so a QA preview sets no FLAGS_SECRET",
		);
		assert.equal(new URL(env.IDENTITY_DATABASE_URL!).username, "evf_qa_runtime");
		assert.match(new URL(env.IDENTITY_DATABASE_URL!).hostname, /^ep-qa-branch-a1\./);
		const seedKeys = s.stubState<Record<string, string>>("seed-keys.json");
		assert.deepEqual(seedKeys, {
			IDENTITY_MAIL_KEY: env.IDENTITY_MAIL_KEY,
			IDENTITY_ADDRESS_KEY: env.IDENTITY_ADDRESS_KEY,
		});
		for (const k of Object.values(seedKeys)) assert.match(k!, /^[a-f0-9]{64}$/);
		assert.notEqual(seedKeys.IDENTITY_MAIL_KEY, seedKeys.IDENTITY_ADDRESS_KEY);
		assert.match(new URL(env.DATABASE_URL!).hostname, /^ep-qa-branch-a1-pooler\./);
		const deploy = s.calls("vercel").find((c) => c[0] === "deploy")!;
		for (const flag of ["-e", "-b"]) {
			const staff = deploy.filter((arg, i) => deploy[i - 1] === flag && arg.startsWith("EVERYFIELD_STAFF_EMAILS="));
			assert.deepEqual(staff, [`EVERYFIELD_STAFF_EMAILS=${QA_LOGINS.triage}`]);
		}
		assert.ok(s.calls("vercel").some((c) => c.includes("--target") && c.includes("preview")));
		assert.ok(!s.calls("vercel").some((c) => c.includes("--prod") || c.includes("production")));
		assert.ok(!s.calls("vercel").some((c) => c[0] === "env"));
		assert.deepEqual(s.stubState("seed-recipients.json"), { QA_TEST_RECIPIENTS: null });
		assert.match(
			up.stderr,
			/Real mail on this preview reaches no extra address: only delivered\+\.\.\.@resend\.dev\. Read every mail this preview sends, to delivered\+\.\.\.@resend\.dev and to any other address, at \/api\/dev\/outbox on the preview\./,
		);
		assert.ok(up.stderr.includes(`Sign in as ${QA_LOGINS.owner} (also qa-admin, qa-member;`), up.stderr);
		assert.ok(
			up.stderr.includes(
				`Ended residency: sign in as ${QA_LOGINS.endedResident} to see the ended-residency message on /my-residency.`,
			),
			up.stderr,
		);
		assert.deepEqual(s.stubState("alias.json"), {
			[`everyfield-${id}.vercel.app`]: `https://everyfield-${id}-team.vercel.app`,
		});

		const list = s.qa("list");
		assert.equal(list.status, 0, list.stderr);
		assert.match(
			list.stdout.trim(),
			new RegExp(
				`^${id}  feature/nora-qa  ${url}  neon:${id}  owner:Nora  expires:2099-01-01T00:00:00.000Z  run:${s.run}  branch:present  deployment:present  age 0m  [0-9a-f]{12}  heard never  writes:refused \\(drive silent\\)\nqa drive is not running: scheduled sends are off, STOP-P0 cannot reach the previews, and each QA preview refuses writes 2 minutes after its last heartbeat\. Start it with: bin/qa drive --run <run folder>$`,
			),
		);

		const down = s.qa("down", id);
		assert.equal(down.status, 0, down.stderr);
		assert.equal(
			down.stdout.trim(),
			`Removed QA preview ${id}: scheduled sends, alias, deployment, Neon branch ${id}.`,
		);
		assert.deepEqual(s.stubState("branches.json"), BRANCHES);
		assert.deepEqual(s.stubState("alias.json"), {});
		const again = s.qa("down", id);
		assert.equal(again.status, 0, again.stderr);
		assert.equal(again.stdout.trim(), `No QA preview ${id}. Nothing to remove.`);
		assert.equal(s.calls("neonctl").filter((c) => c[1] === "delete").length, 1);
		assert.equal(s.qa("list").stdout.trim(), "No open QA previews.");

		const secrets = [
			NEON_PASSWORD,
			BYPASS,
			API_KEY,
			readFileSync(join(s.state, "role-password"), "utf8"),
			...Object.entries(env)
				.filter(([k]) => k !== "IDENTITY_ORIGIN" && k !== "QA_PREVIEW_ID")
				.map(([, v]) => v),
		];
		assert.ok(secrets.every((v) => v.length >= 16));
		const seen = [
			...[up, list, down, again].map((r, i): [string, string] => [`output ${i}`, r.stdout + r.stderr]),
			...files(s.root),
			...files(s.temp),
		];
		assert.ok(
			seen.some(([p]) => p.endsWith(join(".git", "qa", "previews.json"))),
			"the store was scanned",
		);
		assert.ok(!existsSync(join(s.root, ".git/evf/work.sqlite")), "qa makes no v1 store");
		for (const [where, text] of seen)
			for (const secret of secrets) assert.ok(!text.includes(secret), `a secret reached ${where}`);
		assert.deepEqual(readdirSync(s.temp), [], "the deploy checkout is removed");
	} finally {
		s.done();
	}
});

test("INV-qa-preview: qa down finishes a preview whose alias and deployment are gone", () => {
	const s = setup();
	try {
		const up = s.qa("up", "feature/nora-qa");
		assert.equal(up.status, 0, up.stderr);
		const id = /^QA preview (qa-\S+)$/.exec(up.stdout.trim().split("\n")[0]!)?.[1];
		assert.ok(id, up.stdout);
		const deployment = `https://everyfield-${id}-team.vercel.app`;
		writeFileSync(join(s.state, "alias.json"), "{}");
		writeFileSync(join(s.state, "removed"), deployment);

		const down = s.qa("down", id);
		assert.equal(down.status, 0, down.stderr);
		assert.match(down.stdout, new RegExp(`^Removed QA preview ${id}: .*Neon branch ${id}\\.$`, "m"));
		assert.deepEqual(s.stubState("branches.json"), BRANCHES);
		assert.equal(s.qa("list").stdout.trim(), "No open QA previews.");
	} finally {
		s.done();
	}
});

test("INV-qa-preview: a failed qa up shows redacted output and removes the Neon branch it made", () => {
	const s = setup();
	try {
		writeFileSync(join(s.state, "FAIL_MIGRATE"), "");
		const r = s.qa("up", "feature/nora-qa");
		assert.equal(r.status, 1);
		assert.match(r.stderr, /corepack pnpm failed \(exit 1\):\nusing <redacted>\n/);
		assert.ok(!(r.stdout + r.stderr).includes(NEON_PASSWORD));
		assert.deepEqual(s.stubState("branches.json"), BRANCHES);
		assert.equal(s.qa("list").stdout.trim(), "No open QA previews.");
	} finally {
		s.done();
	}
	const seeded = setup();
	try {
		writeFileSync(join(seeded.state, "FAIL_SEED"), "");
		const r = seeded.qa("up", "feature/nora-qa");
		assert.equal(r.status, 1);
		assert.match(r.stderr, /seed failed with <redacted> and <redacted>/);
		for (const k of Object.values(seeded.stubState<Record<string, string>>("seed-keys.json")))
			assert.ok(!(r.stdout + r.stderr).includes(k), "a mail key reached the output");
		assert.ok(!seeded.calls("vercel").some((c) => c[0] === "deploy"));
		assert.deepEqual(seeded.stubState("branches.json"), BRANCHES);
	} finally {
		seeded.done();
	}
});

test("INV-qa-preview: qa up reads the deployment URL from the JSON Vercel CLI 65 prints off a terminal", () => {
	const s = setup();
	try {
		writeFileSync(join(s.state, "DEPLOY_JSON"), "");
		const up = s.qa("up", "feature/nora-qa");
		assert.equal(up.status, 0, up.stderr);
		const id = up.stdout.trim().split("\n")[0]!.replace("QA preview ", "");
		assert.deepEqual(s.stubState("alias.json"), {
			[`everyfield-${id}.vercel.app`]: "https://everyfield-json456-team.vercel.app",
		});
		const { previews } = JSON.parse(readFileSync(join(s.root, ".git/qa/previews.json"), "utf8"));
		assert.equal(previews[0].deployment, "https://everyfield-json456-team.vercel.app");
	} finally {
		s.done();
	}
});

test("INV-qa-preview: qa up prints the seed's expired-request link on the preview's own origin after the URL, and no other seed line", () => {
	const s = setup();
	try {
		const invitation = "3f2b8c1e-0d4a-4e6b-9c7f-5a1d2e3f4b6c",
			proof = "Zm9vYmFyX3Byb29mLXZhbHVlLTAxMjM0NTY3ODlhYmNkZWY";
		writeFileSync(
			join(s.state, "SEED_OUT"),
			[
				"QA seed wrote: login delivered+qa-discovery-sender@resend.dev.",
				`QA link, Expired discovery request: /connections/respond?invitation=${invitation}#${proof}`,
				"QA link, Elsewhere: https://example.com/connections/respond?invitation=x#y",
			].join("\n"),
		);
		const up = s.qa("up", "feature/nora-qa");
		assert.equal(up.status, 0, up.stderr);
		const [idLine, url, ...rest] = up.stdout.trim().split("\n");
		const id = idLine!.replace("QA preview ", "");
		assert.equal(url, `https://everyfield-${id}.vercel.app`);
		assert.deepEqual(rest, [
			`Expired discovery request: https://everyfield-${id}.vercel.app/connections/respond?invitation=${invitation}#${proof}`,
		]);
		assert.ok(!up.stdout.includes("seeded with") && !up.stderr.includes("seeded with"), up.stdout + up.stderr);
	} finally {
		s.done();
	}
});

test("INV-qa-preview: a branch with no tools/qa/qa-seed.ts refuses", () => {
	const none = setup([DEV, PROD], "docs/no-seed.txt");
	try {
		const up = none.qa("up", "feature/nora-qa");
		assert.equal(up.status, 1);
		assert.match(up.stderr, /This branch has no QA seed \(tools\/qa\/qa-seed\.ts\)/);
		assert.equal(none.qa("list").stdout.trim(), "No open QA previews.", "the failed run removed its record");
	} finally {
		none.done();
	}
});

test("INV-qa-preview: a previews file with a key an older qa wrote still loads, and the next write drops the key", () => {
	const s = setup();
	const preview = {
		id: "qa-main-b24e",
		branch: "task/qa-main-b24e",
		head: "a".repeat(40),
		neon_branch: "qa-main-b24e",
		url: "https://everyfield-qa-main-b24e.vercel.app",
		deployment: "https://d1.vercel.app",
		created_at: "2026-11-05T12:00:00.000Z",
		driver_pid: 999_999,
	};
	const file = join(s.root, ".git/qa/previews.json");
	try {
		mkdirSync(join(s.root, ".git/qa"), { recursive: true });
		writeFileSync(file, JSON.stringify({ previews: [preview], retiredIds: [preview.id] }));
		const listed = s.qa("list");
		assert.equal(listed.status, 0, listed.stderr);
		assert.match(listed.stdout, /owner:missing  expires:missing/);
		assert.match(listed.stdout, /^qa-main-b24e {2}task\/qa-main-b24e/);
		const down = s.qa("down", preview.id);
		assert.equal(down.status, 0, down.stderr);
		assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), { previews: [] });
	} finally {
		s.done();
	}
});

test("INV-qa-preview: every worktree of a repository shares one preview file, and bad usage exits 2", () => {
	const s = setup();
	const linked = join(s.dir, "linked");
	try {
		const up = s.qa("up", "feature/nora-qa");
		assert.equal(up.status, 0, up.stderr);
		const id = up.stdout.split("\n")[0]!.replace("QA preview ", "");
		assert.equal(spawnSync("git", ["-C", s.root, "worktree", "add", "-q", "--detach", linked]).status, 0);
		const seen = spawnSync(
			process.execPath,
			["--disable-warning=ExperimentalWarning", join(source, "tools/qa/main.ts"), "list"],
			{ cwd: linked, encoding: "utf8" },
		);
		assert.match(seen.stdout, new RegExp(`^${id}  `));
		assert.equal(s.qa("list", "extra").status, 2);
		assert.match(s.qa("down", "not-a-preview").stderr, /is not a QA preview id/);
	} finally {
		s.done();
	}
});

test("INV-qa-seed: the QA seed refuses production, the shared development branch, NODE_ENV=production and no URL", () => {
	const neon = (endpoint: string) =>
		`postgres://u:${NEON_PASSWORD}@${endpoint}-x1.c-14.us-east-1.aws.neon.tech/neondb?sslmode=require`;
	assert.match(seedRefusal({ DATABASE_URL: neon(PROD_ENDPOINT).replace("-x1.", "-x1-pooler.") })!, /production/);
	for (const [env, reason] of [
		[{ DATABASE_URL: neon(PROD_ENDPOINT) }, /production database/],
		[{ DATABASE_URL: neon(DEV_ENDPOINT) }, /shared development branch/],
		[{ DATABASE_URL: "postgres://u:p@127.0.0.1:1/qa", NODE_ENV: "production" }, /NODE_ENV is production/],
		[{}, /DATABASE_URL is not set/],
	] as const) {
		const r = runSeed({ ...env, QA_ROLE_PASSWORD: "x".repeat(20) });
		assert.equal(r.status, 2, r.stderr);
		assert.match(r.stderr, /QA seed refused: /);
		assert.match(r.stderr, reason);
		assert.ok(!r.stderr.includes(NEON_PASSWORD));
	}
});

const ROLE_PASSWORD = "qa-role-password-0123";
const started: QuietDatabase[] = [];
after(() => started.forEach(stopQuietDatabase));

function quiet(tag: string) {
	const db = startQuietDatabase(source, tag);
	started.push(db);
	const pg = createRequire(join(source, "packages/db/package.json"))("pg");
	const query = async (sql: string) => {
		const client = new pg.Client({ connectionString: db.adminUrl });
		await client.connect();
		try {
			return (await client.query(sql)).rows as Array<Record<string, unknown>>;
		} finally {
			await client.end();
		}
	};
	const counts = async () => {
		const tables = await query(
			"SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'schema_migration' ORDER BY 1",
		);
		const out: Record<string, number> = {};
		for (const { tablename } of tables)
			out[String(tablename)] = Number((await query(`SELECT count(*)::int AS n FROM "${tablename}"`))[0]!.n);
		return out;
	};
	const env = { DATABASE_URL: db.adminUrl, QA_ROLE_PASSWORD: ROLE_PASSWORD, ...MAIL_KEYS };
	const seed = () => {
		const r = runSeed(env);
		assert.equal(r.status, 0, r.stderr);
		return r.stdout.trim();
	};
	return { db, query, counts, env, seed };
}

function probe(env: Record<string, string>) {
	const r = tsxRun(["tools/qa/tests/fixtures/qa-probe.ts"], env);
	assert.equal(r.status, 0, r.stderr);
	return JSON.parse(r.stdout) as Record<string, any>;
}

let freshRun: ReturnType<typeof seedFresh> | undefined;
const fresh = () => (freshRun ??= seedFresh());
async function seedFresh() {
	const q = quiet("qa-seed");
	const before = await q.counts();
	assert.equal(runSeed({ ...q.env, NODE_ENV: "production", QA_ROLE_PASSWORD: "x".repeat(20) }).status, 2);
	assert.deepEqual(await q.counts(), before);
	const first = q.seed();
	const seeded = await q.counts();
	const second = q.seed();
	const after = await q.counts();
	const links = seedLinks(first, "https://qa.everyfield.invalid");
	const expired = new URL(links[0]?.replace(/^Expired discovery request: /, "") ?? "https://qa.everyfield.invalid/");
	const seen = probe({
		...q.env,
		QA_EXPIRED_INVITATION: expired.searchParams.get("invitation") ?? "",
		QA_EXPIRED_PROOF: expired.hash.slice(1),
	});
	return { ...q, before, first, seeded, second, after, links, expired, seen };
}

const ORGS = {
	network: "Harvest Network (QA)",
	sending: "Grace Church (QA)",
	grace: "Grace Austin (QA)",
	hill: "Hill Country Network (QA)",
};
const ACCEPTED_BY: Record<string, string> = {
	[ORGS.grace]: QA_LOGINS.graceOwner,
	[ORGS.sending]: QA_LOGINS.sending,
	[ORGS.network]: QA_LOGINS.network,
	[ORGS.hill]: QA_LOGINS.hillOwner,
};
const T312_LOGINS = [
	QA_LOGINS.graceOwner,
	QA_LOGINS.graceAdmin,
	QA_LOGINS.graceDirector,
	QA_LOGINS.graceStaff,
	QA_LOGINS.graceMember,
	QA_LOGINS.resident,
	QA_LOGINS.endedResident,
	QA_LOGINS.hillOwner,
];
const MULTIPLICATION = [
	...T312_LOGINS.map((login) => `login ${login}`),
	ORGS.grace,
	`${ORGS.grace} owner seat Dana Brooks`,
	`${ORGS.grace} admin seat Luis Ortega`,
	`${ORGS.grace} member seat Ana Ruiz`,
	`${ORGS.grace} member seat Dee Walker`,
	`${ORGS.grace} member seat Ben Carter`,
	ORGS.hill,
	`${ORGS.hill} owner seat Ruth Calder`,
	"pipeline person Casey Lee",
	"pipeline person Jordan Reyes",
	"pipeline person Morgan Diaz",
	"stage move Casey Lee",
	"note by Ana Ruiz on Casey Lee",
	"note by Dee Walker on Jordan Reyes",
	"note by Dana Brooks on Jordan Reyes",
	"program Church planting residency",
	"published Church planting residency",
	"enrollment Casey Lee",
	"milestone Preach on a Sunday",
	"feedback on Preach on a Sunday",
	"residency link Casey Lee",
	"marked Present your vision to the sending church leadership",
	"confirmed Present your vision to the sending church leadership",
	"sending goal",
	"conversation with Casey Lee",
	"conversation with Jordan Reyes",
	"pipeline person Riley Hart",
	"residency link Riley Hart",
	"left residency Riley Hart",
	`connection ${ORGS.grace} to ${ORGS.hill}`,
	`pipeline totals shared with ${ORGS.hill}`,
	`connection ${ORGS.grace}`,
	`connection ${ORGS.hill}`,
	`login ${QA_LOGINS.discoverySender}`,
	"Discovery Nico Alvarez",
	`expired request from Nico Alvarez to ${ORGS.hill}`,
	`withdrawn request from Harvest Point East (QA) to ${ORGS.network}`,
].join(", ");
const DISCOVERY_PLANTER = [
	`login ${QA_LOGINS.discovery}`,
	"Discovery Jo Rivera",
	`connection Jo Rivera to ${"Grace Church (QA)"}`,
	"foundation article discovery/is-church-planting-your-calling",
	"foundation article discovery/understanding-the-4-pillars",
	"foundation article discovery/defining-your-church-values",
	"foundation article discovery/the-worship-walk-work-witness-model",
	"foundation article discovery/setting-your-initial-goals",
	"foundation article discovery/finding-a-coach-mentor",
	"foundation 367a6c6b-7ec3-44e7-95fb-253097125e42 read by Jo Rivera",
	"foundation eded80bd-e505-4a56-91d6-67b8d071ef73 read by Jo Rivera",
	"Discovery document Notes on my calling",
	"Discovery document Questions for my sending church",
	"starter step vision-summary done by Jo Rivera",
	"starter step meet-a-coach done by Jo Rivera",
].join(", ");
const HOPE_LOGINS = [
	QA_LOGINS.hopeOwner,
	QA_LOGINS.hopeAdmin,
	QA_LOGINS.hopeMember,
	QA_LOGINS.hopeEmpty,
	QA_LOGINS.hopeOversight,
];
const FIXTURE = [
	"fixture church Hope Fellowship (QA)",
	"New Hope (QA)",
	"Grace Point (QA)",
	"Redeemer Church (QA) overseen by Hill Country Church (Hope QA)",
	...HOPE_LOGINS.map((login) => `login ${login}`),
	"launch-team goal 12",
].join(", ");
const NOV4_MAIL =
	"suppressed address of Leo Pratt, message QA delivery check, suppressed admin address, past restore of the admin address";

const QUIET_PEOPLE = { "Kim Wu": 11, "Tom Baker": 11, "Mia Hall": 30, "David Kim": 30 };
const QUIET = Object.entries(QUIET_PEOPLE)
	.map(([name, days]) => `no activity for ${days} days ${name}`)
	.join(", ");

function oldRows(rows: Array<Record<string, unknown>>, before: Array<Record<string, unknown>>) {
	const row = (r: Record<string, unknown>) => r.row as Record<string, unknown>;
	const seats = new Set(before.filter((r) => r.t === "seat").map((r) => row(r).account_id));
	return rows
		.filter(
			(r) =>
				!(r.t === "person" && row(r).display_name === "Owen Price") &&
				!(r.t === "task" && row(r).title === "Confirm the launch Sunday sound check") &&
				!(r.t === "communication" && row(r).subject === "QA delivery check") &&
				!(r.t === "seat" && !seats.has(row(r).account_id)),
		)
		.map((r) =>
			r.t === "plant"
				? {
						...r,
						row: { ...row(r), material_revision: null, street: null, state_province: null, country: null },
					}
				: r.t === "person" && String(row(r).display_name) in QUIET_PEOPLE
					? { ...r, row: { ...row(r), created_at: null } }
					: r,
		);
}
const LAST_WEEK = {
	answers: { spiritual: "steady", family: "strained", financial: "steady", pace: "strained" },
	note: "Still busy. Took one evening off.",
};
const NOTES = [
	"First check-in after the core group meeting.",
	"Budget talk with the sending church went well.",
	"Launch planning took most evenings.",
	"Too many nights out. Sleep is short.",
	LAST_WEEK.note,
];

test("INV-qa-seed: the QA seed fills a fresh database, and a second run changes no table's row count", async () => {
	const { first, second, seeded, after, before, query } = await fresh();
	assert.ok(
		first.includes(`wiki, ministry templates, owner timezone, 13 check-in weeks, ${DISCOVERY_PLANTER}, ${FIXTURE}.`),
		first,
	);
	assert.equal(second, "QA seed: the branch is already complete.");
	assert.deepEqual(after, seeded);

	assert.deepEqual(
		await query(`SELECT u.email, s.role FROM seat s JOIN account a ON a.id = s.account_id
			JOIN auth_user u ON u.id = a.auth_user_id JOIN plant p ON p.id = s.plant_id
			WHERE p.name = 'Harvest Point (QA)' ORDER BY s.role DESC, u.email`),
		[
			{ email: QA_LOGINS.owner, role: "owner" },
			{ email: QA_LOGINS.member2, role: "member" },
			{ email: QA_LOGINS.member, role: "member" },
			{ email: QA_LOGINS.admin, role: "admin" },
		],
	);
	for (const [table, least] of [
		["person", 10],
		["household", 1],
		["team", 3],
		["meeting", 2],
		["task", 5],
		["document", 1],
		["communication", 1],
		["reference_activation", 1],
	] as const)
		assert.ok(seeded[table]! - before[table]! >= least, `${table}: ${seeded[table]} after, ${before[table]} before`);
	assert.deepEqual(
		await query(
			"SELECT count(*)::int AS n FROM person WHERE email IS NOT NULL AND email NOT LIKE 'delivered+%@resend.dev'",
		),
		[{ n: 0 }],
	);
});

test("INV-qa-seed: twenty-five QA logins; the seed makes both organization logins verified and active, and each signs in", async () => {
	assert.deepEqual(QA_LOGINS, {
		owner: "delivered+qa-owner@resend.dev",
		admin: "delivered+qa-admin@resend.dev",
		member: "delivered+qa-member@resend.dev",
		network: "delivered+qa-network-admin@resend.dev",
		sending: "delivered+qa-sending-director@resend.dev",
		member2: "delivered+qa-member-2@resend.dev",
		signup: "delivered+qa-signup@resend.dev",
		riverside: "delivered+qa-riverside-owner@resend.dev",
		triage: "delivered+qa-triage@resend.dev",
		graceOwner: "delivered+qa-grace-owner@resend.dev",
		graceAdmin: "delivered+qa-grace-admin@resend.dev",
		graceDirector: "delivered+qa-grace-director@resend.dev",
		graceStaff: "delivered+qa-grace-staff@resend.dev",
		graceMember: "delivered+qa-grace-member@resend.dev",
		resident: "delivered+qa-resident@resend.dev",
		endedResident: "delivered+qa-resident-ended@resend.dev",
		hillOwner: "delivered+qa-hill-owner@resend.dev",
		discoverySender: "delivered+qa-discovery-sender@resend.dev",
		discovery: "delivered+qa-discovery@resend.dev",
		hopeOwner: "delivered+qa-hope-owner@resend.dev",
		hopeAdmin: "delivered+qa-hope-admin@resend.dev",
		hopeMember: "delivered+qa-hope-member@resend.dev",
		hopeEmpty: "delivered+qa-hope-empty@resend.dev",
		hopeOversight: "delivered+qa-hope-org@resend.dev",
		eastOwner: "delivered+qa-east-owner@resend.dev",
	});
	const { first, query, seen } = await fresh();
	for (const email of [QA_LOGINS.network, QA_LOGINS.sending]) assert.ok(first.includes(`login ${email},`), first);
	assert.deepEqual(
		await query(`SELECT u.email, u.email_verified, a.registration_state, a.registration_kind FROM auth_user u
			JOIN account a ON a.auth_user_id = u.id WHERE u.email IN ('${QA_LOGINS.network}', '${QA_LOGINS.sending}') ORDER BY 1`),
		[
			{ email: QA_LOGINS.network, email_verified: true, registration_state: "active", registration_kind: "network" },
			{
				email: QA_LOGINS.sending,
				email_verified: true,
				registration_state: "active",
				registration_kind: "sending_church",
			},
		],
	);
	for (const login of ["network", "sending"]) {
		assert.equal(seen[login].signedIn, "signed_in");
		assert.equal(seen[login].session, "active");
	}
	assert.equal(QA_PASSWORD, "Everyfield-QA-preview-1");
});

test("INV-qa-seed: the network login holds an admin seat and the sending-church login an owner seat, none on the church", async () => {
	const { query, seen } = await fresh();
	assert.deepEqual(
		await query(`SELECT u.email, o.name, o.kind, s.role, s.accepted_at IS NOT NULL AS accepted, s.ended_at IS NULL AS live,
			s.plant_id FROM seat s JOIN account a ON a.id = s.account_id JOIN auth_user u ON u.id = a.auth_user_id
			LEFT JOIN organization o ON o.id = s.organization_id
			WHERE u.email IN ('${QA_LOGINS.network}', '${QA_LOGINS.sending}') ORDER BY 1`),
		[
			{
				email: QA_LOGINS.network,
				name: ORGS.network,
				kind: "sending_network",
				role: "admin",
				accepted: true,
				live: true,
				plant_id: null,
			},
			{
				email: QA_LOGINS.sending,
				name: ORGS.sending,
				kind: "sending_church",
				role: "owner",
				accepted: true,
				live: true,
				plant_id: null,
			},
		],
	);
	assert.deepEqual(await query("SELECT name, kind FROM organization WHERE name LIKE '%(QA)' ORDER BY name"), [
		{ name: ORGS.grace, kind: "sending_church" },
		{ name: ORGS.sending, kind: "sending_church" },
		{ name: "Grace Fellowship (QA)", kind: "sending_church" },
		{ name: ORGS.network, kind: "sending_network" },
		{ name: ORGS.hill, kind: "sending_network" },
	]);
	assert.deepEqual(seen.network.context, {
		kind: "seat",
		role: "admin",
		owner: { kind: "organization", id: seen.network.context.owner.id, organizationKind: "sending_network" },
	});
	assert.deepEqual(seen.sending.context, {
		kind: "seat",
		role: "owner",
		owner: { kind: "organization", id: seen.sending.context.owner.id, organizationKind: "sending_church" },
	});
});

test("INV-qa-seed: the Owner's own zone is Eastern on the Central-time church, with timed meetings and a 7 PM CT task", async () => {
	const { query } = await fresh();
	assert.deepEqual(
		await query(`SELECT a.personal_timezone AS own, p.timezone AS church, s.role FROM seat s
			JOIN account a ON a.id = s.account_id JOIN auth_user u ON u.id = a.auth_user_id JOIN plant p ON p.id = s.plant_id
			WHERE u.email = '${QA_LOGINS.owner}'`),
		[{ own: "America/New_York", church: "America/Chicago", role: "owner" }],
	);
	assert.deepEqual(
		await query(`SELECT title, to_char(starts_at AT TIME ZONE 'America/Chicago', 'HH24:MI') AS central FROM meeting
			WHERE plant_id = (SELECT id FROM plant WHERE name = 'Harvest Point (QA)') ORDER BY title`),
		[
			{ title: "QA orientation", central: "18:30" },
			{ title: "QA vision meeting", central: "18:30" },
		],
	);
	assert.deepEqual(
		await query(`SELECT t.due_kind AS kind, t.timezone AS zone, to_char(t.due_time, 'HH24:MI') AS local,
			to_char(t.due_at AT TIME ZONE 'America/Chicago', 'HH24:MI') AS central, u.email AS assignee
			FROM task t JOIN plant p ON p.id = t.plant_id JOIN task_assignee x ON x.task_id = t.id
			JOIN account a ON a.id = x.account_id JOIN auth_user u ON u.id = a.auth_user_id
			WHERE p.name = 'Harvest Point (QA)' AND t.title = 'Confirm the launch Sunday sound check'`),
		[{ kind: "timed", zone: "America/Chicago", local: "19:00", central: "19:00", assignee: QA_LOGINS.owner }],
	);
});

test("INV-qa-seed: each organization has one active connection to the church, made by invitation and acceptance, with the build's defaults", async () => {
	const { query } = await fresh();
	assert.deepEqual(
		await query(`SELECT o.name, i.purpose, i.state, i.recipient_email, u.email AS accepted_by, f.revision::text,
			f.consent_revision::text, f.share_people, f.share_meetings, f.share_tasks, f.share_ministry_teams, f.share_wiki,
			f.share_activity, f.shared_findings,
			(SELECT array_agg(e.action ORDER BY e.id) FROM audit_event e WHERE e.subject_id = f.id) AS events
			FROM affiliation f JOIN plant p ON p.id = f.plant_id JOIN organization o ON o.id = f.organization_id
			JOIN invitation i ON i.id = f.invitation_id JOIN account a ON a.id = i.accepted_account_id
			JOIN auth_user u ON u.id = a.auth_user_id
			WHERE p.name = 'Harvest Point (QA)' AND f.ended_at IS NULL ORDER BY o.name`),
		[ORGS.grace, ORGS.sending, ORGS.network, ORGS.hill].map((name) => {
			const network = name === ORGS.network || name === ORGS.hill;
			return {
				name,
				purpose: network ? "plant_network" : "plant_church",
				state: "accepted",
				recipient_email: ACCEPTED_BY[name],
				accepted_by: ACCEPTED_BY[name],
				revision: "1",
				consent_revision: "1",
				share_people: true,
				share_meetings: true,
				share_tasks: true,
				share_ministry_teams: true,
				share_wiki: true,
				share_activity: true,
				shared_findings: true,
				events: ["affiliation.approved"],
			};
		}),
	);
	assert.deepEqual(
		await query(`SELECT u.email, count(*)::int AS n FROM audit_event e JOIN account a ON a.id = e.actor_id
			JOIN auth_user u ON u.id = a.auth_user_id JOIN invitation i ON i.id = e.subject_id
			WHERE i.purpose IN ('plant_network', 'plant_church') AND e.kind = 'create' GROUP BY 1 ORDER BY 1`),
		[
			{ email: QA_LOGINS.eastOwner, n: 1 },
			{ email: QA_LOGINS.owner, n: 4 },
			{ email: QA_LOGINS.riverside, n: 1 },
		],
	);
});

test("INV-qa-seed: the sharing-page reads list Harvest Point (QA) for the network Admin and the sending-church director", async () => {
	const { seen } = await fresh();
	assert.deepEqual(seen.network.connections, [
		{ kind: "plant", subject: "Harvest Point (QA)", organization: ORGS.network },
	]);
	assert.deepEqual(
		seen.sending.connections.filter((c: { kind: string }) => c.kind === "plant"),
		[{ kind: "plant", subject: "Harvest Point (QA)", organization: ORGS.sending }],
	);
});

test("INV-qa-seed: the seed writes the Owner's check-ins through the private-care writer, and he reads them back as his own", async () => {
	const { query, seen } = await fresh();
	assert.deepEqual(
		await query(`SELECT u.email, p.name, count(*)::int AS weeks, max(w.ordinal) AS last FROM private_week w
			JOIN account a ON a.id = w.author_id JOIN auth_user u ON u.id = a.auth_user_id JOIN plant p ON p.id = w.plant_id
			WHERE w.answer_revision > 0 GROUP BY 1, 2`),
		[{ email: QA_LOGINS.owner, name: "Harvest Point (QA)", weeks: 13, last: 13 }],
	);
	assert.deepEqual(
		await query(`SELECT w.spiritual, w.family, w.financial, w.pace, w.note FROM private_week w WHERE w.ordinal = 13`),
		[{ ...LAST_WEEK.answers, note: LAST_WEEK.note }],
	);
	assert.equal(seen.owner.selected.kind, "plant");
	assert.equal(seen.owner.checkIn.status, "ok");
	assert.equal(seen.owner.checkIn.value.week.current, true);
	const [open, last] = seen.owner.history.value.weeks;
	assert.deepEqual([open.ordinal, open.current, open.answer], [14, true, null]);
	assert.deepEqual([last.ordinal, last.answer.answers, last.answer.note], [13, LAST_WEEK.answers, LAST_WEEK.note]);
});

test("INV-qa-seed: Harvest Point's pipeline warns on two quiet people past the warning days and two past the alert days; the rest are active", async () => {
	const { seen, query } = await fresh();
	const [limits] = await query("SELECT warning_days, alert_days FROM plant WHERE name = 'Harvest Point (QA)'");
	assert.equal(seen.owner.people.status, "ok");
	const pipeline = seen.owner.people.value;
	assert.deepEqual(pipeline.inactivity, { warningDays: limits!.warning_days, alertDays: limits!.alert_days });
	const warned: Record<string, [string, string]> = {};
	let active = 0;
	for (const group of pipeline.groups)
		for (const card of group.cards)
			if (card.inactivity.level === "none") active++;
			else warned[card.person.displayName] = [group.column, card.inactivity.level];
	assert.deepEqual(warned, {
		"Kim Wu": ["attendee", "warning"],
		"Tom Baker": ["core_group", "warning"],
		"Mia Hall": ["prospect", "alert"],
		"David Kim": ["attendee", "alert"],
	});
	assert.ok(active > Object.keys(warned).length, `${active} active`);
});

test("INV-privacy: the QA organization logins read no check-in and no person of the church", async () => {
	const { seen } = await fresh();
	const refused = (code: string) => ({
		status: "refused",
		error: { code, details: {}, correlationId: null, retry: "never" },
	});
	for (const login of ["network", "sending"]) {
		const care = refused("access_denied"),
			people = refused("unavailable");
		assert.deepEqual(seen[login].care, { current: care, history: care, trends: care });
		assert.deepEqual(seen[login].people, { list: people, person: people, page: people });
		const shown = JSON.stringify(seen[login]);
		for (const part of [...NOTES, "strained", "struggling", "Daniel Reyes"])
			assert.ok(!shown.includes(part), `${login}: ${part}`);
	}
});

test("INV-qa-seed: the seed stays idempotent, and a branch seeded before the organization logins gains only the new parts", async () => {
	const { second, seeded, after } = await fresh();
	assert.equal(second, "QA seed: the branch is already complete.");
	assert.deepEqual(after, seeded);

	const old = quiet("qa-seed-old");
	const dir = mkdtempSync(join(tmpdir(), "qa-test-old-")),
		script = join(dir, "qa-seed.mts");
	try {
		const shown = readFileSync(join(source, "tools/qa/tests/fixtures/qa-seed-ops106.ts.txt"), "utf8");
		const welcome = '"Welcome to Harvest Point. We meet Sundays at 10 AM at Travis Elementary."';
		assert.ok(shown.includes(`body: ${welcome}`), "the old seed's document body");
		writeFileSync(
			script,
			`import { nativeFromText } from "${source}/packages/contracts/src/documents/native.ts";\n` +
				shown
					.replaceAll('"../../', `"${source}/`)
					.replace('"./qa-guard.ts"', `"${source}/tools/qa/qa-guard.ts"`)
					.replace(`body: ${welcome}`, `body: nativeFromText(${welcome})`),
		);
		const r = tsxRun([script], old.env);
		assert.equal(r.status, 0, r.stderr);
		assert.match(r.stdout, /QA seed wrote: .*church.*wiki\./);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
	const church = () =>
		old.query(`WITH p AS (SELECT id FROM plant WHERE name = 'Harvest Point (QA)')
			SELECT t, row FROM (SELECT 'plant' AS t, to_jsonb(x) AS row FROM plant x WHERE x.id IN (SELECT id FROM p)
			UNION ALL SELECT 'seat', to_jsonb(x) FROM seat x WHERE x.plant_id IN (SELECT id FROM p)
			UNION ALL SELECT 'person', to_jsonb(x) FROM person x WHERE x.plant_id IN (SELECT id FROM p)
			UNION ALL SELECT 'household', to_jsonb(x) FROM household x WHERE x.plant_id IN (SELECT id FROM p)
			UNION ALL SELECT 'team', to_jsonb(x) FROM team x WHERE x.plant_id IN (SELECT id FROM p)
			UNION ALL SELECT 'meeting', to_jsonb(x) FROM meeting x WHERE x.plant_id IN (SELECT id FROM p)
			UNION ALL SELECT 'task', to_jsonb(x) FROM task x WHERE x.plant_id IN (SELECT id FROM p)
			UNION ALL SELECT 'document', to_jsonb(x) FROM document x WHERE x.tenant_id IN (SELECT id FROM p)
			UNION ALL SELECT 'communication', to_jsonb(x) FROM communication x WHERE x.plant_id IN (SELECT id FROM p)) rows
			ORDER BY t, row::text`);
	const logins = () =>
		old.query(`SELECT u.email, u.email_verified, a.id, a.registration_state FROM auth_user u
			JOIN account a ON a.auth_user_id = u.id ORDER BY 1`);
	const beforeChurch = await church(),
		beforeLogins = await logins();
	assert.equal(beforeLogins.length, 3);

	const [upgradeSummary, upgradeLink, withdrawnLink, ...more] = old.seed().split("\n");
	assert.match(
		upgradeLink!,
		/^QA link, Expired discovery request: \/connections\/respond\?invitation=[0-9a-f-]{36}#\S+$/,
	);
	assert.ok(withdrawnLink?.startsWith("QA link, Withdrawn connection request: "));
	assert.deepEqual(more, []);
	const upgrade = upgradeSummary!.split(
		/wiki copies of [^,]+, wiki revision of [^,]+, wiki reading, wiki church versions of [^,]+/,
	);
	assert.deepEqual(upgrade, [
		`QA seed wrote: login ${QA_LOGINS.network}, login ${QA_LOGINS.sending}, login ${QA_LOGINS.member2}, ` +
			`login ${QA_LOGINS.signup}, login ${QA_LOGINS.triage}, feedback triage grant, spare member seat Owen Price, ` +
			`login ${QA_LOGINS.eastOwner}, church Harvest Point East (QA), onboarding Harvest Point East (QA), Harvest Point East examples, ` +
			`task Confirm the launch Sunday sound check, ${QUIET}, ${NOV4_MAIL.replace("message QA delivery check", "church mailing address, message QA delivery check")}, ` +
			`${ORGS.network}, ${ORGS.network} admin seat, ` +
			`connection ${ORGS.network}, ${ORGS.sending}, ${ORGS.sending} owner seat, connection ${ORGS.sending}, ` +
			`login ${QA_LOGINS.riverside}, church Riverside (QA), onboarding Riverside (QA), person Ana Lee in Riverside (QA), ` +
			`pending request from Riverside (QA) to ${ORGS.network}, ${MULTIPLICATION}, ` +
			"sending church Grace Fellowship (QA), affiliation with Grace Fellowship (QA), ",
		`, ministry templates, owner timezone, 13 check-in weeks, ${DISCOVERY_PLANTER}, ${FIXTURE}.`,
	]);
	assert.deepEqual(
		await old.query(`SELECT count(DISTINCT i.id)::int AS items, count(v.id)::int AS versions FROM reference_item i
			JOIN reference_version v ON v.item_id = i.id WHERE i.kind = 'ministry_template'`),
		[{ items: 10, versions: 10 }],
	);
	assert.deepEqual(oldRows(await church(), beforeChurch), oldRows(beforeChurch, beforeChurch));
	const addressed = (await church()).find((r) => r.t === "plant")!.row as Record<string, unknown>;
	assert.deepEqual(
		[addressed.street, addressed.state_province, addressed.country],
		["1200 Congress Ave", "TX", "United States"],
	);
	assert.deepEqual(
		(await logins()).filter(
			(l) =>
				!(
					[
						QA_LOGINS.network,
						QA_LOGINS.sending,
						QA_LOGINS.member2,
						QA_LOGINS.signup,
						QA_LOGINS.riverside,
						QA_LOGINS.triage,
						...T312_LOGINS,
						QA_LOGINS.eastOwner,
						QA_LOGINS.discoverySender,
						QA_LOGINS.discovery,
					] as string[]
				).includes(String(l.email)) && !String(l.email).startsWith("delivered+qa-hope-"),
		),
		beforeLogins,
	);
	const upgraded = await old.counts();
	assert.equal(old.seed(), "QA seed: the branch is already complete.");
	assert.deepEqual(await old.counts(), upgraded);
	const seen = probe(old.env);
	assert.deepEqual(seen.network.connections, [
		{ kind: "plant", subject: "Harvest Point (QA)", organization: ORGS.network },
	]);
	assert.deepEqual(
		seen.sending.connections.filter((c: { kind: string }) => c.kind === "plant"),
		[{ kind: "plant", subject: "Harvest Point (QA)", organization: ORGS.sending }],
	);
});

test("INV-qa-runbook: the runbook's login table lists exactly the QA logins and says what the organization logins see", () => {
	const runbook = readFileSync(join(source, "docs/runbooks/qa-preview.md"), "utf8");
	const section = runbook.slice(runbook.indexOf("### Local QA logins"), runbook.indexOf("### Pipeline, residency"));
	const table = section
		.split("\n")
		.filter((line) => /^\|.*`delivered\+/.test(line))
		.map((line) => line.split("|").map((cell) => cell.trim().replaceAll("`", "")));
	assert.deepEqual(
		table.map((cells) => cells[2]),
		Object.values(QA_LOGINS),
	);
	assert.deepEqual(
		table.map((cells) => cells[3]),
		Object.keys(QA_LOGINS),
	);
	assert.deepEqual(
		table.map((cells) => cells[1]),
		[
			"Owner",
			"Admin",
			"Member",
			"Network Admin",
			"Sending-church director",
			"Second Member",
			"Sign-up",
			"Riverside Owner",
			"Feedback triager",
			"Grace Austin Owner",
			"Grace Austin Admin",
			"Residency director",
			"Responsible Member",
			"Counts-only Member",
			"Linked resident",
			"Ended resident",
			"Hill Country Owner",
			"Discovery sender",
			"Discovery planter",
			"Hope Owner",
			"Hope Admin",
			"Hope Member",
			"New Hope Owner",
			"Hope oversight Owner",
			"Harvest Point East Owner",
		],
	);
	for (const words of [
		ORGS.network,
		ORGS.sending,
		"oversees Harvest Point (QA)",
		"/settings/sharing",
		'"Connections" list',
		"lands on the organization home at `/network`",
		"check-ins",
	])
		assert.ok(section.replace(/\s+/g, " ").includes(words), words);
});

test("INV-qa-seed: a second Member, Owen Price, holds a seat on the church and signs in to it; Ruth Allen's seat is unchanged", async () => {
	const { query, seen } = await fresh();
	assert.deepEqual(
		await query(`SELECT u.email, u.email_verified, a.registration_state, s.role, s.ended_at IS NULL AS live,
			s.accepted_at IS NOT NULL AS accepted, pe.display_name
			FROM seat s JOIN account a ON a.id = s.account_id JOIN auth_user u ON u.id = a.auth_user_id
			JOIN plant p ON p.id = s.plant_id
			LEFT JOIN person pe ON pe.linked_account_id = a.id AND pe.plant_id = p.id AND pe.state = 'live'
			WHERE p.name = 'Harvest Point (QA)' AND s.role = 'member' ORDER BY u.email`),
		[
			{
				email: QA_LOGINS.member2,
				email_verified: true,
				registration_state: "active",
				role: "member",
				live: true,
				accepted: true,
				display_name: "Owen Price",
			},
			{
				email: QA_LOGINS.member,
				email_verified: true,
				registration_state: "active",
				role: "member",
				live: true,
				accepted: true,
				display_name: "Ruth Allen",
			},
		],
	);
	assert.equal(seen.member2.signedIn, "signed_in");
	assert.equal(seen.member2.session, "active");
	assert.deepEqual([seen.member2.context.kind, seen.member2.context.role], ["seat", "member"]);
	assert.deepEqual(seen.member2.context.owner, seen.owner.selected);
});

test("INV-qa-seed: the sign-up login is verified, holds no seat or organization, and signs in with church setup still to do", async () => {
	const { query, seen } = await fresh();
	assert.deepEqual(
		await query(`SELECT u.email_verified, a.registration_state, a.registration_kind,
			(SELECT count(*)::int FROM seat s WHERE s.account_id = a.id) AS seats
			FROM auth_user u JOIN account a ON a.auth_user_id = u.id WHERE u.email = '${QA_LOGINS.signup}'`),
		[{ email_verified: true, registration_state: "pending_domain", registration_kind: "planter", seats: 0 }],
	);
	assert.equal(seen.signup.signedIn, "signed_in");
	assert.equal(seen.signup.session, "pending_domain");
	assert.equal(seen.signup.actor.status, "pending_domain");
});

test("INV-qa-seed: the sent delivery message has one refused recipient, counted as failed and not delivered", async () => {
	const { seen } = await fresh();
	assert.equal(seen.delivery.recipients.status, "ok");
	assert.deepEqual(
		seen.delivery.recipients.value.items
			.map((r: { name: string; deliveryStatus: string; deliveryAddress: string }) => [
				r.name,
				r.deliveryStatus,
				r.deliveryAddress,
			])
			.sort(),
		[
			["Leo Pratt", "refused", "delivered+qa-leo@resend.dev"],
			["Maria Santos", "delivered", "delivered+qa-maria@resend.dev"],
			["Sara Nunez", "delivered", "delivered+qa-sara@resend.dev"],
		],
	);
	const t = seen.delivery.totals.value;
	assert.deepEqual(
		[t.state, t.selected, t.attempted, t.accepted, t.delivered, t.failed, t.suppressed, t.unknown, t.bounced],
		["sent", 3, 3, 2, 2, 1, 1, 0, 0],
	);
});

test("INV-qa-seed: the Admin's own address is suppressed and has one past restore by Lena Park with a reason", async () => {
	const { seen } = await fresh();
	assert.equal(seen.address.status, "ok");
	const { address, active, restores } = seen.address.value;
	assert.deepEqual([address, active, restores.length], [QA_LOGINS.admin, true, 1]);
	assert.equal(restores[0].actorName, "Lena Park");
	assert.equal(restores[0].reason, "Lena confirmed her inbox works again after the first bounce.");
	const days = (Date.now() - Date.parse(restores[0].at)) / 86_400_000;
	assert.ok(days > 20 && days < 22, restores[0].at);
});

test("INV-qa-seed: the first run names each new part once; the second writes nothing", async () => {
	const { first, second, seeded, after } = await fresh();
	const parts = first
		.replace(/^QA seed wrote: /, "")
		.replace(/\.$/, "")
		.split(", ");
	for (const part of [
		`login ${QA_LOGINS.member2}`,
		`login ${QA_LOGINS.signup}`,
		"spare member seat Owen Price",
		...NOV4_MAIL.split(", "),
	])
		assert.equal(parts.filter((p) => p === part).length, 1, part);
	assert.equal(parts.filter((p) => p.startsWith("wiki church versions of ")).length, 1, first);
	assert.equal(second, "QA seed: the branch is already complete.");
	assert.deepEqual(after, seeded);
});

const ANA = "ana.qa@example.com",
	OTHER = "second.qa@example.org";

test("INV-qa-preview: --test-recipients sets EMAIL_TEST_RECIPIENTS on that one deployment and the seed, and stores no address", () => {
	const s = setup();
	try {
		const up = s.qa("up", "feature/nora-qa", "--test-recipients", ` ${ANA}, ${OTHER}`);
		assert.equal(up.status, 0, up.stderr);
		const [idLine, url] = up.stdout.trim().split("\n");
		const id = idLine!.replace("QA preview ", "");
		const env = s.stubState<Record<string, string>>("deploy-env.json");
		assert.equal(env.EMAIL_TEST_RECIPIENTS, `${ANA},${OTHER}`);
		assert.equal(env.IDENTITY_ORIGIN, url);
		const deploy = s.calls("vercel").find((c) => c[0] === "deploy")!;
		assert.equal(deploy[deploy.indexOf(`EMAIL_TEST_RECIPIENTS=${ANA},${OTHER}`) - 1], "-e");
		assert.deepEqual(
			s
				.calls("vercel")
				.map((c) => c[0])
				.filter((c) => c !== "curl"),
			["deploy", "alias"],
		);
		assert.deepEqual(s.stubState("seed-recipients.json"), { QA_TEST_RECIPIENTS: `${ANA},${OTHER}` });
		const line = `Real mail on this preview also reaches: ${ANA}, ${OTHER}. Ana Lee uses ${ANA} in both churches. Read every mail this preview sends, to delivered+...@resend.dev and to any other address, at /api/dev/outbox on the preview. These addresses also get it in their real inbox.`;
		assert.ok(up.stderr.includes(line), up.stderr);
		for (const [k, v] of Object.entries(env))
			if (!["IDENTITY_ORIGIN", "EMAIL_TEST_RECIPIENTS", "QA_PREVIEW_ID"].includes(k))
				assert.ok(!(up.stdout + up.stderr).includes(v), k);
		const stored = readFileSync(join(s.root, ".git/qa/previews.json"), "utf8");
		assert.ok(!stored.includes("example."), stored);
		assert.match(
			s.qa("list").stdout.trim(),
			new RegExp(
				`^${id}  feature/nora-qa  ${url}  neon:${id}  owner:Nora  expires:2099-01-01T00:00:00.000Z  run:${s.run}  branch:present  deployment:present  age 0m  [0-9a-f]{12}  heard never  writes:refused \\(drive silent\\)\nqa drive is not running`,
			),
		);
	} finally {
		s.done();
	}
});

const cronCalls = (state: string) =>
	existsSync(join(state, "cron-calls.log"))
		? readFileSync(join(state, "cron-calls.log"), "utf8")
				.trim()
				.split("\n")
				.map(
					(l) =>
						JSON.parse(l) as {
							path: string;
							deployment: string;
							linked: unknown;
							authorization: string;
							mode: number;
						},
				)
		: [];

const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));
async function until(ready: () => boolean, what = "not ready", ms = 10_000): Promise<void> {
	for (let waited = 0; !ready(); waited += 50) {
		if (waited > ms) assert.fail(`${what} within ${ms} ms`);
		await sleep(50);
	}
}
function assertOnceAMinute(
	host: {
		plans: () => { at: number; due: number }[];
		ticks: (id: string) => { at: number; due: number | "now" }[];
		scans: () => number[];
	},
	id: string,
): void {
	const plans = host.plans(),
		scans = host.scans(),
		[pickup, ...calls] = host.ticks(id);
	for (const p of plans)
		assert.ok(
			(p.due - TEST_OFFSET) % TEST_MINUTE === 0 && p.at < p.due && p.due <= p.at + TEST_MINUTE,
			`at ${p.at} the host planned its next minute for ${p.due}, not the next minute's start`,
		);
	for (const [p, fired] of plans.slice(0, -1).map((p, i) => [p, plans[i + 1]!.at] as const)) {
		const waiting = scans.filter((at) => at > p.due && at < fired).length;
		assert.ok(
			waiting <= 1,
			`the host's minute ${p.due} fired at ${fired}, though it scanned ${waiting} times while that minute was due`,
		);
	}
	assert.equal(pickup?.due, "now", `${id}'s first call did not start at once`);
	for (const c of calls)
		assert.ok(
			typeof c.due === "number" && c.at >= c.due - TEST_OFFSET,
			`${id} got a call at ${c.at}, before its minute ${c.due} began`,
		);
	const dues = calls.map((c) => c.due as number),
		planned = plans.map((p) => p.due).filter((due) => due >= dues[0]! && due <= dues.at(-1)!);
	assert.deepEqual(dues, planned, `${id} did not get exactly one call in each planned minute`);
}
const lines = (file: string) => (existsSync(file) ? readFileSync(file, "utf8").trim().split("\n").filter(Boolean) : []);
const okLines = (file: string) => lines(file).filter((l) => / ok: HTTP 200 \{"status":"ok","messages":1\}$/.test(l));
const upId = (up: { stdout: string }) => up.stdout.split("\n")[0]!.replace("QA preview ", "");
const deploySecret = (s: ReturnType<typeof setup>) =>
	s.stubState<Record<string, string>>("deploy-env.json").CRON_SECRET!;
const stopSecret = (s: ReturnType<typeof setup>, id: string) =>
	readFileSync(join(s.root, `.git/qa/${id}.cron-secret`), "utf8");

test("INV-qa-cron: qa up writes the cron secret to a private file and starts no driver; it names the drive command", () => {
	const s = setup();
	try {
		const up = s.qa("up", "feature/nora-qa");
		assert.equal(up.status, 0, up.stderr);
		const id = upId(up);
		const secretFile = join(s.root, `.git/qa/${id}.cron-secret`);
		assert.equal(readFileSync(secretFile, "utf8"), deploySecret(s));
		assert.equal(statSync(secretFile).mode & 0o777, 0o600);
		assert.ok(!readFileSync(join(s.root, ".git/qa/previews.json"), "utf8").includes(deploySecret(s)));
		assert.ok(!(up.stdout + up.stderr).includes(deploySecret(s)), "the cron secret was printed");
		assert.equal(
			up.stderr.trim().split("\n").pop(),
			`Scheduled sends: off, and the preview refuses writes, until you run, outside a seat: cd '${s.root}' && bin/qa drive --run '${s.run}'`,
		);
		assert.ok(!existsSync(join(s.root, ".git/qa/drive.lock")), "qa up started a driver");
		assert.deepEqual(cronCalls(s.state), [], "qa up started a driver");
		assert.ok(!existsSync(join(s.root, `.git/qa/${id}.cron.log`)));
		const down = s.qa("down", id);
		assert.equal(down.status, 0, down.stderr);
		assert.ok(!existsSync(secretFile), "qa down left the cron secret");
	} finally {
		s.done();
	}
});

test("INV-qa-cron: qa drive calls every preview each minute, picks up new ones, outlives qa up, and qa down stops one only", async () => {
	const s = setup();
	try {
		const first = s.qa("up", "feature/nora-qa");
		assert.equal(first.status, 0, first.stderr);
		const a = upId(first),
			secretA = deploySecret(s);
		const host = s.drive();
		const logA = join(s.root, `.git/qa/${a}.cron.log`);
		await until(() => okLines(logA).length >= 1);
		const second = s.qa("up", "feature/nora-qa");
		assert.equal(second.status, 0, second.stderr);
		const b = upId(second),
			secretB = deploySecret(s),
			logB = join(s.root, `.git/qa/${b}.cron.log`);
		const pid = host.child.pid!;
		assert.equal(
			second.stderr.trim().split("\n").pop(),
			`Scheduled sends: on. qa drive (pid ${pid}) calls /api/cron/jobs on https://everyfield-${b}-team.vercel.app every minute until bin/qa down. Log: ${logB}`,
		);
		assert.match(
			lines(logB)[0]!,
			new RegExp(
				`started: qa drive pid ${pid}, /api/cron/jobs every minute and /api/qa/heartbeat every 0.5 seconds on https://`,
			),
		);

		const [startA, startB] = [host.ticks(a).length, host.ticks(b).length];
		await until(
			() => host.ticks(a).length >= startA + 4 && host.ticks(b).length >= startB + 4,
			"the host did not call both previews in 4 more minutes",
		);
		for (const [id, log] of [
			[a, logA],
			[b, logB],
		] as const) {
			const started = host.ticks(id).length;
			await until(() => okLines(log).length >= started, `${log} did not log the ${started} calls the host started`);
			const answered = okLines(log).length;
			assert.ok(answered <= host.ticks(id).length, `${log} has ${answered} answers for ${started} calls`);
			assertOnceAMinute(host, id);
		}
		const calls = cronCalls(s.state);
		assert.ok(calls.every((c) => c.path === "/api/cron/jobs" && c.mode === 0o600));
		assert.deepEqual(calls.at(-1)!.linked, {
			orgId: "team_JKEPRxDWACtp9hugEthW215I",
			projectId: "prj_N6MhFGqi0UW5Iaa6RBDpusMKxMwu",
		});
		const callsOf = (secret: string) =>
			cronCalls(s.state).filter((c) => c.authorization === `Authorization: Bearer ${secret}\n`).length;
		assert.ok(callsOf(secretA) >= 4 && callsOf(secretB) >= 4);

		const down = s.qa("down", a);
		assert.equal(down.status, 0, down.stderr);
		assert.equal(down.stdout.trim(), `Removed QA preview ${a}: scheduled sends, alias, deployment, Neon branch ${a}.`);
		assert.match(host.output(), new RegExp(`qa drive: stopped ${a}: preview no longer eligible`));
		assert.ok(!existsSync(logA), "qa down removed the log");
		assert.ok(!existsSync(join(s.root, `.git/qa/${a}.cron-secret`)), "qa down removed the cron secret");
		const [ticksA, ticksB] = [host.ticks(a).length, host.ticks(b).length];
		await until(
			() => host.ticks(b).length >= ticksB + 2 && okLines(logB).length >= ticksB + 2,
			"the other preview stopped being called",
		);
		assert.equal(host.ticks(a).length, ticksA, "the removed preview is still called");
		assert.ok(callsOf(secretA) <= ticksA, "the route got a call of the removed preview the host did not start");
		assert.ok(!existsSync(logA), "the host wrote to the removed preview's log");
		assertOnceAMinute(host, b);

		const secretFile = join(s.root, `.git/qa/${b}.cron-secret`);
		assert.equal(statSync(secretFile).mode & 0o777, 0o600);
		const seen = [
			...[first, second, down].map((r, i): [string, string] => [`output ${i}`, r.stdout + r.stderr]),
			["host output", host.output()] as [string, string],
			...files(s.root).filter(([p]) => p !== secretFile),
		];
		assert.ok(seen.some(([p]) => p === logB) && seen.some(([p]) => p.endsWith("previews.json")));
		for (const [where, text] of seen)
			for (const secret of [secretA, secretB]) assert.ok(!text.includes(secret), `a cron secret reached ${where}`);

		host.child.kill("SIGTERM");
		assert.equal(await host.exited, 0);
		assert.match(lines(logB).at(-1)!, / stopped: qa drive ended \(SIGTERM\)$/);
		assert.match(host.output(), /qa drive: stopped \(SIGTERM\)\.\n$/);
		assert.ok(!existsSync(join(s.root, ".git/qa/drive.lock")), "the lock is left");
		assert.deepEqual(readdirSync(s.temp), [], "the host left its temporary files");
	} finally {
		s.done();
	}
});

test("INV-qa-cron: one qa drive per repository; a second refuses with the pid, and a stale lock does not block a start", async () => {
	const s = setup();
	try {
		const one = s.drive();
		const lock = join(s.root, ".git/qa/drive.lock");
		await until(() => existsSync(lock) && /pid \d+ calls/.test(one.output()));
		assert.equal(readFileSync(lock, "utf8").trim(), String(one.child.pid));
		const two = s.drive();
		await until(() => two.child.exitCode !== null, "second drive did not refuse");
		assert.equal(await two.exited, 1);
		assert.match(two.output(), new RegExp(`qa drive already runs for this repository \\(pid ${one.child.pid}\\)`));
		assert.equal(readFileSync(lock, "utf8").trim(), String(one.child.pid), "the refused host touched the lock");

		one.child.kill("SIGKILL");
		await one.exited;
		assert.ok(existsSync(lock));
		const three = s.drive();
		await until(() => new RegExp(`pid ${three.child.pid} calls`).test(three.output()));
		assert.equal(readFileSync(lock, "utf8").trim(), String(three.child.pid));
		three.child.kill("SIGINT");
		assert.equal(await three.exited, 0);
		assert.ok(!existsSync(lock));
	} finally {
		s.done();
	}
});

test("INV-qa-cron: with qa drive running, a failed first call is reported by qa up and the host keeps trying", async () => {
	const s = setup();
	try {
		writeFileSync(join(s.state, "FAIL_CRON"), "");
		const host = s.drive();
		await until(() => /pid \d+ calls/.test(host.output()));
		const up = s.qa("up", "feature/nora-qa");
		assert.equal(up.status, 0, up.stderr);
		assert.match(
			up.stderr,
			/Scheduled sends: the first run FAILED \(HTTP 401 Unauthorized\)\. It keeps trying\. qa drive \(pid \d+\)/,
		);
		const log = join(s.root, `.git/qa/${upId(up)}.cron.log`);
		await until(() => lines(log).filter((l) => / failed: HTTP 401 /.test(l)).length >= 3);
		host.child.kill("SIGTERM");
		assert.equal(await host.exited, 0);
	} finally {
		s.done();
	}
});

const stopCalls = (state: string) =>
	lines(join(state, "stop-calls.log")).map(
		(l) => JSON.parse(l) as { at: number; authorization: string; body: { stopped: boolean } },
	);
const stopsOf = (state: string, secret: string) =>
	stopCalls(state)
		.filter((c) => c.authorization === `Authorization: Bearer ${secret}\n`)
		.map((c) => ({ at: c.at, stopped: c.body.stopped }));
const ET_TIME = String.raw`[A-Z][a-z]{2} \d{1,2}, \d{1,2}:\d{2}:\d{2} [AP]M ET`;
const heartbeats = (state: string, secret?: string) =>
	lines(join(state, "heartbeat-calls.log"))
		.map((l) => JSON.parse(l) as { at: number; authorization: string; driver: number; method: string })
		.filter((c) => secret === undefined || c.authorization === `Authorization: Bearer ${secret}\n`);
const heardFile = (s: ReturnType<typeof setup>, id: string) => join(s.root, `.git/qa/${id}.heard`);

const EXEMPT_F = (id: string) => `# Jonah · STOP-P0 exemption · Dec 4, 6:22 PM ET

STOP-P0.md (Seat 1, 6:16 PM ET) is an Evry read-only disclosure on R. F2 (${id}) is a separate preview and database, so F sign-ups and F onboarding writes cannot change the R evidence.

**Exemption:** STOP-P0 does NOT block F2 work. R stays read-only; W stays under STOP-P0 until Jonah says otherwise.
`;

test("INV-qa-stop: drive --run pushes STOP-P0 to every preview no exemption names within 15 seconds, logs it in ET, and lifts it when the file goes", async () => {
	const s = setup();
	try {
		const [w, f] = [s.qa("up", "feature/nora-qa"), s.qa("up", "feature/nora-qa")].map((up) => {
			assert.equal(up.status, 0, up.stderr);
			return { id: upId(up), secret: "" };
		});
		w!.secret = stopSecret(s, w!.id);
		f!.secret = stopSecret(s, f!.id);
		const run = s.run;
		const host = s.drive("--run", run);
		await until(() => stopsOf(s.state, w!.secret).length === 1 && stopsOf(s.state, f!.secret).length === 1);
		await until(() => existsSync(heardFile(s, w!.id)) && existsSync(heardFile(s, f!.id)), "no heartbeat answered");
		assert.deepEqual(
			[w, f].map((p) => stopsOf(s.state, p!.secret).map((c) => c.stopped)),
			[[false], [false]],
		);
		assert.match(host.output(), new RegExp(`watching ${run} for STOP-P0\\.md`));
		const watching = s.qa("list").stdout.trim().split("\n");
		assert.match(watching.at(-1)!, new RegExp(`^qa drive \\(pid ${host.child.pid}\\) watches ${run}: no STOP-P0\\.$`));
		assert.deepEqual(
			watching.slice(0, 2).map((l) => l.split("  ").at(-1)),
			["writes:open", "writes:open"],
		);
		assert.equal(s.hook('{"hook_event_name":"PreToolUse"}').stdout, "", "the hook spoke with no STOP file");

		writeFileSync(join(run, "STOP-P0-EXEMPT-F.md"), EXEMPT_F(f!.id));
		const raised = Date.now();
		writeFileSync(join(run, "STOP-P0.md"), "# STOP-P0 · Seat 1\n");
		await until(() => stopsOf(s.state, w!.secret).length === 2, "the stop was not pushed", 15_000);
		const stop = stopsOf(s.state, w!.secret)[1]!;
		assert.deepEqual(stop.stopped, true);
		assert.ok(stop.at - raised < 15_000, `the stop reached the preview ${stop.at - raised} ms after the file`);
		await sleep(1_000);
		assert.deepEqual(
			stopsOf(s.state, f!.secret).map((c) => c.stopped),
			[false],
			"the exempt preview was stopped",
		);
		const wLog = join(s.root, `.git/qa/${w!.id}.cron.log`);
		assert.match(
			lines(wLog)
				.filter((l) => / stop pushed: /.test(l))
				.at(-1)!,
			new RegExp(`stop pushed: writes refused at ${ET_TIME} \\(${run}/STOP-P0\\.md, raised ${ET_TIME}\\)$`),
		);
		assert.match(host.output(), new RegExp(`qa drive: ${ET_TIME} ${w!.id}: stop pushed: writes refused`));

		const stopped = s.qa("list").stdout.trim().split("\n");
		assert.deepEqual(
			stopped.slice(0, 2).map((l) => [l.split("  ")[0], l.split("  ").at(-1)]),
			[
				[w!.id, "writes:stopped"],
				[f!.id, "writes:exempt"],
			],
		);
		assert.match(stopped.at(-1)!, new RegExp(`watches ${run}: STOP-P0 raised ${ET_TIME}\\.$`));

		const before = { neon: s.calls("neonctl").length, corepack: s.calls("corepack").length };
		const refused = s.qa("johnsons", w!.id, "contacted");
		assert.equal(refused.status, 1);
		assert.equal(
			refused.stderr.trim(),
			`qa: qa johnsons refused before writing: STOP-P0 is raised (${run}/STOP-P0.md, since ${refused.stderr.match(new RegExp(ET_TIME))![0]}) and no STOP-P0-EXEMPT-*.md in that folder names ${w!.id}. Do read-only checks only. Writes resume when Jonah removes STOP-P0.md.`,
		);
		assert.deepEqual({ neon: s.calls("neonctl").length, corepack: s.calls("corepack").length }, before);
		const exempt = s.qa("johnsons", f!.id, "contacted");
		assert.equal(exempt.status, 0, exempt.stderr);
		assert.equal(s.calls("corepack").at(-1)!.includes("johnsons"), true);
		const fresh = s.qa("up", "feature/nora-qa");
		assert.equal(fresh.status, 0, "qa up of a new preview was refused during a stop");

		for (const event of ["PreToolUse", "PostToolUse"]) {
			const notice = s.hook(JSON.stringify({ hook_event_name: event, session_id: "seat-04" }));
			assert.equal(notice.status, 0);
			const said = JSON.parse(notice.stdout) as { hookSpecificOutput: Record<string, string> };
			assert.deepEqual(Object.keys(said.hookSpecificOutput), ["hookEventName", "additionalContext"]);
			assert.equal(said.hookSpecificOutput.hookEventName, event);
			assert.match(
				said.hookSpecificOutput.additionalContext!,
				new RegExp(
					`^STOP-P0 is raised: ${run}/STOP-P0\\.md exists \\(since ${ET_TIME}\\)\\. Stop every write on QA previews now.* Exempt previews, where writes still go through: ${f!.id}\\.$`,
				),
			);
		}
		const elsewhere = spawnSync(
			process.execPath,
			["--disable-warning=ExperimentalWarning", join(source, "tools/qa/main.ts"), "stop-hook", "--run", run],
			{ cwd: s.temp, encoding: "utf8", input: "{}" },
		);
		assert.match(elsewhere.stdout, /"hookEventName":"PreToolUse".*STOP-P0 is raised/);

		rmSync(join(run, "STOP-P0.md"));
		const lifted = Date.now();
		await until(() => stopsOf(s.state, w!.secret).length === 3, "the lift was not pushed", 15_000);
		const lift = stopsOf(s.state, w!.secret)[2]!;
		assert.equal(lift.stopped, false);
		assert.ok(lift.at - lifted < 15_000);
		assert.match(
			lines(wLog)
				.filter((l) => / lift pushed: /.test(l))
				.at(-1)!,
			new RegExp(`lift pushed: writes open at ${ET_TIME} \\(no STOP-P0\\.md in ${run}\\)$`),
		);
		assert.equal(s.hook("{}").stdout, "");
		assert.equal(s.qa("list").stdout.split("\n")[0]!.split("  ").at(-1), "writes:open");

		host.child.kill("SIGTERM");
		assert.equal(await host.exited, 0);
		assert.ok(!existsSync(join(s.root, ".git/qa/drive.run")), "the host left its run folder record");
		assert.match(
			s.qa("list").stdout.trim().split("\n").at(-1)!,
			/^qa drive is not running: scheduled sends are off, STOP-P0 cannot reach the previews, and each QA preview refuses writes 2 minutes after its last heartbeat\. Start it with: bin\/qa drive --run <run folder>$/,
		);
	} finally {
		s.done();
	}
});

test("INV-qa-stop: drive without --run refuses before sending traffic, and a deployment without the stop route is listed as unreachable", async () => {
	const s = setup();
	try {
		const up = s.qa("up", "feature/nora-qa");
		assert.equal(up.status, 0, up.stderr);
		const id = upId(up);
		assert.equal(s.raw("drive").status, 2);
		assert.deepEqual(stopCalls(s.state), []);
		assert.deepEqual(heartbeats(s.state), []);
		assert.deepEqual(cronCalls(s.state), []);

		const run = s.run;
		writeFileSync(join(run, "STOP-P0.md"), "stop\n");
		writeFileSync(join(s.state, "STOP_404"), "");
		writeFileSync(join(s.state, "HEARTBEAT_404"), "");
		const beatsBefore = heartbeats(s.state).length;
		const old = s.drive(`--run=${run}`);
		const log = join(s.root, `.git/qa/${id}.cron.log`);
		await until(() => lines(log).some((l) => / stop push failed: HTTP 404/.test(l)));
		await until(() => lines(log).some((l) => / heartbeat failed: HTTP 404/.test(l)));
		await sleep(1_000);
		assert.equal(stopCalls(s.state).length, 1, "the host kept pushing to a deployment without the route");
		assert.equal(heartbeats(s.state).length, beatsBefore + 1, "the host kept beating a deployment without the route");
		const beatLines = lines(log).filter((l) => / heartbeat /.test(l));
		assert.equal(beatLines.length, 1, beatLines.join("\n"));
		assert.match(
			beatLines[0]!,
			/ heartbeat failed: HTTP 404, this deployment has no \/api\/qa\/heartbeat \(built before T-852\), so it does not fail closed$/,
		);
		assert.match(
			s.qa("list").stdout.split("\n")[0]!,
			/  heard n\/a \(built before the heartbeat route\)  writes:open \(built before the stop route: STOP-P0 cannot reach it\)$/,
		);
		old.child.kill("SIGTERM");
		assert.equal(await old.exited, 0);
		const missing = s.drive("--run", join(s.dir, "no-such-run"));
		assert.equal(await missing.exited, 1);
		assert.match(missing.output(), /qa drive --run needs an existing run folder/);
	} finally {
		s.done();
	}
});

test("INV-qa-heartbeat: drive beats every preview with its own cron secret at least twice a minute, in its run; a failed beat is logged and retried; a good one is logged only after a start or a failure", async () => {
	const s = setup();
	try {
		const ups = [s.qa("up", "feature/nora-qa"), s.qa("up", "feature/nora-qa")];
		const previews = ups.map((up) => {
			assert.equal(up.status, 0, up.stderr);
			const id = upId(up);
			return { id, secret: stopSecret(s, id), log: join(s.root, `.git/qa/${id}.cron.log`) };
		});
		const host = s.drive();
		const started = Date.now();
		await until(() => previews.every((p) => heartbeats(s.state, p.secret).length >= 1), "no first heartbeat");
		assert.ok(Date.now() - started < 15_000);
		assert.match(
			host.output(),
			/sends each preview a heartbeat every 0\.5 seconds at most\. A QA preview that has not heard one for 2 minutes refuses writes\./,
		);
		await sleep(TEST_MINUTE * 3);
		for (const p of previews) {
			const beats = heartbeats(s.state, p.secret);
			assert.ok(beats.every((b) => b.method === "POST"));
			const gaps = beats.slice(1).map((b, i) => b.at - beats[i]!.at);
			assert.ok(beats.length >= 5, `${p.id} got ${beats.length} heartbeats in 3 minutes`);
			assert.ok(
				Math.max(...gaps) <= TEST_MINUTE / 2 + TEST_MINUTE / 5,
				`${p.id} went ${Math.max(...gaps)} ms between heartbeats: ${gaps.join(", ")}`,
			);
			assert.equal(lines(p.log).filter((l) => / heartbeat /.test(l)).length, 1, "each good heartbeat was logged");
			assert.match(
				lines(p.log).find((l) => / heartbeat /.test(l))!,
				new RegExp(` heartbeat ok at ${ET_TIME}: writes open unless STOP-P0 applies$`),
			);
			const heard = new Date(readFileSync(heardFile(s, p.id), "utf8").trim());
			assert.ok(Date.now() - heard.getTime() < TEST_MINUTE, "the last good heartbeat was not recorded");
		}
		const [first] = previews;
		assert.match(s.qa("list").stdout.split("\n")[0]!, new RegExp(`^${first!.id}  .*  heard ${ET_TIME}  writes:open$`));

		writeFileSync(join(s.state, "HEARTBEAT_FAIL"), "");
		await until(
			() => lines(first!.log).filter((l) => / heartbeat failed at /.test(l)).length >= 3,
			"failed heartbeats were not logged and retried",
		);
		assert.match(
			lines(first!.log).filter((l) => / heartbeat failed at /.test(l))[0]!,
			new RegExp(` heartbeat failed at ${ET_TIME}: HTTP 502; retrying$`),
		);
		rmSync(join(s.state, "HEARTBEAT_FAIL"));
		await until(() => lines(first!.log).filter((l) => / heartbeat ok at /.test(l)).length === 2, "no recovery logged");
		await sleep(TEST_MINUTE);
		assert.equal(lines(first!.log).filter((l) => / heartbeat ok at /.test(l)).length, 2);

		host.child.kill("SIGKILL");
		await host.exited;
		const run = s.run;
		const restarted = s.drive("--run", run);
		const restartedAt = Date.now();
		const firstBeat = () => heartbeats(s.state, first!.secret).find((beat) => beat.driver === restarted.child.pid);
		await until(() => !!firstBeat(), "the restarted drive did not beat");
		const firstScan = restarted.scans()[0]!;
		assert.ok(
			firstBeat()!.at - firstScan < 15_000 && Date.now() - restartedAt < 15_000,
			"the restarted drive's first heartbeat came more than 15 seconds after its first scan",
		);
		restarted.child.kill("SIGTERM");
		assert.equal(await restarted.exited, 0);
	} finally {
		s.done();
	}
});

test("INV-qa-heartbeat: qa list shows each preview's last good heartbeat in ET and marks it refused (drive silent) after 2 minutes or never; STOP-P0 is shown over it", () => {
	const s = setup();
	try {
		const ids = [1, 2, 3, 4].map(() => {
			const up = s.qa("up", "feature/nora-qa");
			assert.equal(up.status, 0, up.stderr);
			return upId(up);
		});
		const [fresh, stale, never, stopped] = ids as [string, string, string, string];
		writeFileSync(heardFile(s, fresh), `${new Date(Date.now() - 119_000).toISOString()}\n`);
		writeFileSync(heardFile(s, stale), `${new Date(Date.now() - 121_000).toISOString()}\n`);
		writeFileSync(heardFile(s, stopped), `${new Date(Date.now() - 600_000).toISOString()}\n`);
		writeFileSync(join(s.root, `.git/qa/${stopped}.stop`), "stopped\n");
		const listed = s.qa("list").stdout.trim().split("\n");
		const tail = (id: string) =>
			listed
				.find((l) => l.startsWith(`${id}  `))!
				.split("  ")
				.slice(-2)
				.join("  ");
		assert.match(tail(fresh), new RegExp(`^heard ${ET_TIME}  writes:open$`));
		assert.match(tail(stale), new RegExp(`^heard ${ET_TIME}  writes:refused \\(drive silent\\)$`));
		assert.equal(tail(never), "heard never  writes:refused (drive silent)");
		assert.match(tail(stopped), new RegExp(`^heard ${ET_TIME}  writes:stopped$`));
		assert.ok(
			s.qa("down", stale).status === 0 && !existsSync(heardFile(s, stale)),
			"qa down left the heartbeat record",
		);
	} finally {
		s.done();
	}
});

test("INV-qa-preview: a bad --test-recipients list exits 2 and says what to fix before anything is made; help lists the flag", () => {
	for (const value of [
		"",
		" , ",
		`${ANA},`,
		"example.com",
		`*@example.com`,
		"ana@*.example.com",
		"@example.com",
		"ana@",
		"ana@example",
		"ana @example.com",
	]) {
		const s = setup();
		try {
			const r = s.qa("up", "feature/nora-qa", `--test-recipients=${value}`);
			assert.equal(r.status, 2, `${JSON.stringify(value)}: ${r.stderr}`);
			assert.match(r.stderr, /qa up refused before creating anything\. --test-recipients (needs|takes) /, value);
			assert.deepEqual(s.calls("neonctl"), [], value);
			assert.deepEqual(s.calls("vercel"), [], value);
			assert.equal(s.qa("list").stdout.trim(), "No open QA previews.");
		} finally {
			s.done();
		}
	}
	const s = setup();
	try {
		for (const args of [
			["up", "feature/nora-qa", "--test-recipients"],
			["up", "feature/nora-qa", "--recipients", ANA],
			["up", "feature/nora-qa", "--test-recipients", ANA, "extra"],
			["up", "--test-recipients", ANA],
		]) {
			const r = s.qa(...args);
			assert.equal(r.status, 2, args.join(" "));
			assert.deepEqual(s.calls("neonctl"), [], args.join(" "));
		}
		assert.match(s.qa("help").stdout, /qa up <branch> .*\[--test-recipients a@x,b@x\]/);
	} finally {
		s.done();
	}
});

function churches(env: Record<string, string>) {
	const r = tsxRun(["tools/qa/tests/fixtures/qa-churches-probe.ts"], env);
	assert.equal(r.status, 0, r.stderr);
	return JSON.parse(r.stdout) as Record<string, any>;
}

let givenRun: Promise<{ first: string; seen: Record<string, any>; query: (sql: string) => Promise<any[]> }> | undefined;
const given = () =>
	(givenRun ??= (async () => {
		const q = quiet("qa-seed-given");
		const r = runSeed({ ...q.env, QA_TEST_RECIPIENTS: `${ANA},${OTHER}` });
		assert.equal(r.status, 0, r.stderr);
		return { first: r.stdout.trim(), seen: churches(q.env), query: q.query };
	})());

test("INV-qa-seed: Riverside (QA) is a church plant with its own Owner login, whose session lands on it", async () => {
	const { query, first } = await fresh();
	assert.ok(first.includes(`login ${QA_LOGINS.riverside}, church Riverside (QA), onboarding Riverside (QA)`), first);
	assert.deepEqual(
		await query(`SELECT p.name, p.onboarding_completed_at IS NOT NULL AS onboarded, u.email, u.email_verified,
			a.registration_state, s.role, s.ended_at IS NULL AS live
			FROM plant p JOIN seat s ON s.plant_id = p.id JOIN account a ON a.id = s.account_id
			JOIN auth_user u ON u.id = a.auth_user_id WHERE p.name = 'Riverside (QA)'`),
		[
			{
				name: "Riverside (QA)",
				onboarded: true,
				email: QA_LOGINS.riverside,
				email_verified: true,
				registration_state: "active",
				role: "owner",
				live: true,
			},
		],
	);
	assert.deepEqual(await query("SELECT count(*)::int AS n FROM organization WHERE name = 'Riverside (QA)'"), [
		{ n: 0 },
	]);
	const seen = churches((await fresh()).env);
	assert.deepEqual(seen.riverside.context, { kind: "seat", selected: "plant", church: "Riverside (QA)" });
	assert.deepEqual(seen.owner.context, { kind: "seat", selected: "plant", church: "Harvest Point (QA)" });
});

test("INV-qa-seed: with no test recipients, Ana Lee is in both churches at her resend.dev address, and each Owner sees only its church", async () => {
	const seen = churches((await fresh()).env);
	const ana = { name: "Ana Lee", email: "delivered+qa-ana@resend.dev" };
	assert.ok(
		seen.owner.people.some((p: any) => p.name === "Ana Lee" && p.email === ana.email),
		JSON.stringify(seen.owner),
	);
	assert.deepEqual(
		seen.riverside.people.filter((p: any) => p.name !== "Rachel Moss"),
		[ana],
	);
	assert.deepEqual(seen.owner.other, { refused: "unavailable" });
	assert.deepEqual(seen.riverside.other, { refused: "unavailable" });
	assert.ok(!seen.owner.people.some((p: any) => p.name === "Rachel Moss"));
	assert.ok(!seen.riverside.people.some((p: any) => p.name === "Daniel Reyes" || p.name === "Maria Santos"));
});

test("INV-qa-seed: given test recipients, Ana Lee has the first address in both churches and no one else has a given address", async () => {
	const { seen, query, first } = await given();
	assert.ok(first.includes("person Ana Lee in Riverside (QA)"), first);
	const ana = { name: "Ana Lee", email: ANA };
	assert.deepEqual(
		seen.owner.people.filter((p: any) => p.name === "Ana Lee"),
		[ana],
	);
	assert.deepEqual(
		seen.riverside.people.filter((p: any) => p.name !== "Rachel Moss"),
		[ana],
	);
	assert.deepEqual(
		await query(`SELECT p.display_name, pl.name AS church, p.email FROM person p JOIN plant pl ON pl.id = p.plant_id
			WHERE p.email NOT LIKE 'delivered+%@resend.dev' ORDER BY 2, 1`),
		[
			{ display_name: "Ana Lee", church: "Harvest Point (QA)", email: ANA },
			{ display_name: "Ana Lee", church: "Riverside (QA)", email: ANA },
		],
	);
	assert.deepEqual([seen.owner.other, seen.riverside.other], [{ refused: "unavailable" }, { refused: "unavailable" }]);
});

const CASEY_NOTE = "Casey is steady with the youth group. We talked through the Austin plant timeline.";
const JORDAN_NOTES = [
	"Jordan's family is open to a move. Revisit at the fall elders meeting.",
	"Jordan asked about leading a launch team next spring. Follow up after Easter.",
];
const GOAL = "Send two new churches from Grace Austin by 2028.";
const FEEDBACK = "Clear outline and a warm close. Next time, slow down in the second point.";
const VISION = "Present your vision to the sending church leadership";
const PREACH = "Preach on a Sunday";
const refused = { refused: { code: "unavailable" } };

test("INV-qa-seed: the multiplication example's parts are written once, and the second run writes none", async () => {
	const { first, second } = await fresh();
	assert.ok(
		first.includes(
			`person Ana Lee in Riverside (QA), pending request from Riverside (QA) to ${ORGS.network}, ${MULTIPLICATION}, `,
		),
		first,
	);
	assert.equal(second, "QA seed: the branch is already complete.");
});

test("INV-qa-seed: each Grace Austin (QA) and Hill Country login holds its seat and signs in to it; Casey and Riley hold none", async () => {
	const { query, seen } = await fresh();
	assert.deepEqual(
		await query(`SELECT u.email, u.email_verified, a.registration_state, a.registration_kind, o.name, s.role,
			s.id IS NOT NULL AND s.ended_at IS NULL AS live FROM auth_user u JOIN account a ON a.auth_user_id = u.id
			LEFT JOIN seat s ON s.account_id = a.id LEFT JOIN organization o ON o.id = s.organization_id
			WHERE u.email IN (${T312_LOGINS.map((l) => `'${l}'`).join(", ")}) ORDER BY 1`),
		[
			[QA_LOGINS.graceAdmin, "sending_church", ORGS.grace, "admin"],
			[QA_LOGINS.graceDirector, "sending_church", ORGS.grace, "member"],
			[QA_LOGINS.graceMember, "sending_church", ORGS.grace, "member"],
			[QA_LOGINS.graceOwner, "sending_church", ORGS.grace, "owner"],
			[QA_LOGINS.graceStaff, "sending_church", ORGS.grace, "member"],
			[QA_LOGINS.hillOwner, "network", ORGS.hill, "owner"],
			[QA_LOGINS.endedResident, "discovery", null, null],
			[QA_LOGINS.resident, "discovery", null, null],
		].map(([email, kind, name, role]) => ({
			email,
			email_verified: true,
			registration_state: "active",
			registration_kind: kind,
			name,
			role,
			live: role !== null,
		})),
	);
	for (const [login, role, organization] of [
		["graceOwner", "owner", ORGS.grace],
		["graceAdmin", "admin", ORGS.grace],
		["graceDirector", "member", ORGS.grace],
		["graceStaff", "member", ORGS.grace],
		["graceMember", "member", ORGS.grace],
		["hillOwner", "owner", ORGS.hill],
	] as const) {
		assert.equal(seen[login].signedIn, "signed_in", login);
		assert.equal(seen[login].session, "active", login);
		assert.deepEqual(seen[login].context, { kind: "seat", role, organization }, login);
	}
	assert.deepEqual([seen.resident.signedIn, seen.resident.session], ["signed_in", "active"]);
	assert.deepEqual(seen.resident.context, { kind: "account", owner: "account" });
	assert.deepEqual([seen.endedResident.signedIn, seen.endedResident.session], ["signed_in", "active"]);
	assert.deepEqual(seen.endedResident.context, { kind: "account", owner: "account" });
	assert.deepEqual(
		await query(`SELECT u.email, d.revision::text AS revision, d.converted_at FROM discovery d
			JOIN account a ON a.id = d.account_id JOIN auth_user u ON u.id = a.auth_user_id
			WHERE u.email IN ('${QA_LOGINS.endedResident}', '${QA_LOGINS.resident}') ORDER BY 1`),
		[QA_LOGINS.endedResident, QA_LOGINS.resident].map((email) => ({ email, revision: "1", converted_at: null })),
	);
	assert.deepEqual(
		await query(`SELECT s->>'key' AS key, d.steps_revision::text AS revision FROM discovery d
			JOIN account a ON a.id = d.account_id JOIN auth_user u ON u.id = a.auth_user_id
			CROSS JOIN jsonb_array_elements(d.steps) s WHERE u.email = '${QA_LOGINS.discovery}' ORDER BY 1`),
		["meet-a-coach", "vision-summary"].map((key) => ({ key, revision: "3" })),
	);
});

test("INV-qa-seed: Casey linked through the residency invitation and shares milestone progress, not foundations", async () => {
	const { query, seen } = await fresh();
	assert.deepEqual(
		await query(`SELECT i.state, inviter.email AS invited_by, accepter.email AS accepted_by, l.share_milestones,
			l.share_foundations, l.ended_at IS NULL AS live, p.display_name
			FROM residency_link l JOIN organization o ON o.id = l.organization_id
			JOIN person p ON p.id = l.person_id JOIN invitation i ON i.resident_person_id = l.person_id AND i.purpose = 'residency_link'
			JOIN account ia ON ia.id = i.inviter_id JOIN auth_user inviter ON inviter.id = ia.auth_user_id
			JOIN account aa ON aa.id = i.accepted_account_id JOIN auth_user accepter ON accepter.id = aa.auth_user_id
			WHERE o.name = '${ORGS.grace}' AND p.display_name = 'Casey Lee'`),
		[
			{
				state: "accepted",
				invited_by: QA_LOGINS.graceAdmin,
				accepted_by: QA_LOGINS.resident,
				share_milestones: true,
				share_foundations: false,
				live: true,
				display_name: "Casey Lee",
			},
		],
	);
	assert.deepEqual(seen.resident.residency, {
		status: "linked",
		organizationName: ORGS.grace,
		sharing: { shareMilestones: true, shareFoundations: false },
		milestones: [
			["Start a small group and raise a replacement", null, []],
			[VISION, { source: "resident", confirmed: true }, []],
			["Write a church planting prospectus", null, []],
			[PREACH, { source: "program_leader", confirmed: true }, [FEEDBACK]],
		],
	});
	assert.deepEqual(seen.resident.board, refused);
	assert.deepEqual(
		await query(`SELECT d.title, c.source, c.confirmed_at > l.accepted_at AS confirmed_after_link
			FROM enrollment_milestone c JOIN development_milestone d ON d.id = c.milestone_id
			JOIN development_enrollment e ON e.id = c.enrollment_id
			JOIN residency_link l ON l.person_id = e.person_id ORDER BY d.title`),
		[
			{ title: PREACH, source: "program_leader", confirmed_after_link: false },
			{ title: VISION, source: "resident", confirmed_after_link: true },
		],
	);
});

test("INV-qa-seed: Riley left the Grace Austin (QA) residency through the leave command and sees only that it ended", async () => {
	const { query, seen } = await fresh();
	assert.deepEqual(
		await query(`SELECT i.state, inviter.email AS invited_by, u.email AS linked_account, l.ended_at IS NOT NULL AS ended,
			l.share_milestones, l.share_foundations,
			(SELECT array_agg(e.request_identity->>'operation' ORDER BY e.recorded_at) FROM audit_event e
				WHERE e.subject_id = l.id AND e.actor_id = l.account_id AND e.kind = 'remove') AS removed_by
			FROM residency_link l JOIN organization o ON o.id = l.organization_id JOIN person p ON p.id = l.person_id
			JOIN account a ON a.id = l.account_id JOIN auth_user u ON u.id = a.auth_user_id
			JOIN invitation i ON i.id = l.invitation_id JOIN account ia ON ia.id = i.inviter_id
			JOIN auth_user inviter ON inviter.id = ia.auth_user_id
			WHERE p.display_name = 'Riley Hart'`),
		[
			{
				state: "accepted",
				invited_by: QA_LOGINS.graceAdmin,
				linked_account: QA_LOGINS.endedResident,
				ended: true,
				share_milestones: false,
				share_foundations: false,
				removed_by: ["residency.leave"],
			},
		],
	);
	assert.deepEqual(
		await query(`SELECT count(*)::int AS n FROM invitation i JOIN person p ON p.id = i.resident_person_id
			WHERE p.display_name = 'Riley Hart'`),
		[{ n: 1 }],
	);
	const ended = seen.endedResident as { residency: { status: string; history?: { kind: string }[] } };
	assert.deepEqual(
		{
			...seen.endedResident,
			signedIn: undefined,
			session: undefined,
			context: undefined,
			residency: { status: ended.residency.status, history: ended.residency.history?.map((e) => e.kind) },
		},
		{
			signedIn: undefined,
			session: undefined,
			context: undefined,
			residency: { status: "ended", history: ["left", "linked"] },
			board: refused,
			goals: refused,
		},
	);
});

test("INV-privacy: each Grace Austin (QA) login reads only the pipeline its role and duty allow", async () => {
	const { seen } = await fresh();
	const enrollment = {
		resident: { status: "linked", milestones: "shared", foundations: { status: "not_shared" } },
		milestones: [
			["Start a small group and raise a replacement", null],
			[VISION, { source: "resident", confirmer: "Ana Ruiz" }],
			["Write a church planting prospectus", null],
			[PREACH, { source: "program_leader", confirmer: "Ana Ruiz" }],
		],
	};
	const casey = { notes: [CASEY_NOTE], conversations: 1, residency: "linked" };
	const jordan = { notes: JORDAN_NOTES, conversations: 1, residency: "not_linked" };
	const goals = { goals: [GOAL], conversations: 2 };
	for (const login of ["graceOwner", "graceAdmin"])
		assert.deepEqual(
			{ ...seen[login], signedIn: undefined, session: undefined, context: undefined },
			{
				signedIn: undefined,
				session: undefined,
				context: undefined,
				board: { audience: "administrator", count: 3, people: ["Casey Lee", "Jordan Reyes", "Riley Hart"] },
				goals,
				records: { casey, jordan, morgan: refused },
				enrollment,
			},
			login,
		);
	assert.deepEqual(seen.graceDirector.board, { audience: "responsible", count: 3, people: ["Casey Lee"] });
	assert.deepEqual(seen.graceDirector.records, { casey, jordan: refused, morgan: refused });
	assert.deepEqual(seen.graceDirector.enrollment, enrollment);
	assert.deepEqual(seen.graceStaff.board, { audience: "responsible", count: 3, people: ["Jordan Reyes"] });
	assert.deepEqual(seen.graceStaff.records, { casey: refused, jordan, morgan: refused });
	assert.deepEqual(seen.graceStaff.enrollment, refused);
	assert.deepEqual(seen.graceMember.board, { audience: "counts", count: 3, people: [] });
	assert.deepEqual(seen.graceMember.goals, goals);
	assert.deepEqual(seen.graceMember.records, { casey: refused, jordan: refused, morgan: refused });
	assert.deepEqual(seen.graceMember.enrollment, refused);
});

test("INV-privacy: Hill Country's Owner sees none of Grace Austin's pipeline with totals shared, and Harvest Point's planter sees neither", async () => {
	const { query, seen } = await fresh();
	assert.deepEqual(
		await query(`SELECT i.purpose, i.recipient_email, s.share_pipeline_totals, f.ended_at IS NULL AS live
			FROM affiliation f JOIN organization c ON c.id = f.sending_church_id JOIN organization n ON n.id = f.organization_id
			JOIN invitation i ON i.id = f.invitation_id JOIN pipeline_sharing s ON s.relationship_id = f.id
			WHERE c.name = '${ORGS.grace}' AND n.name = '${ORGS.hill}'`),
		[{ purpose: "church_network", recipient_email: QA_LOGINS.hillOwner, share_pipeline_totals: true, live: true }],
	);
	const hill = seen.hillOwner;
	assert.deepEqual(hill.board, { audience: "administrator", count: 1, people: ["Morgan Diaz"] });
	assert.deepEqual(hill.goals, { goals: [], conversations: 0 });
	assert.deepEqual(hill.records, {
		casey: refused,
		jordan: refused,
		morgan: { notes: [], conversations: 0, residency: "not_linked" },
	});
	assert.deepEqual(hill.enrollment, refused);
	assert.deepEqual(hill.aggregate, { allowed: false, minimumContributors: 2 });
	const shown = JSON.stringify(hill);
	for (const part of ["Casey Lee", "Jordan Reyes", GOAL, CASEY_NOTE, ...JORDAN_NOTES, FEEDBACK])
		assert.ok(!shown.includes(part), part);
	assert.deepEqual(seen.owner.pipeline, {
		board: refused,
		goals: refused,
		casey: refused,
		enrollment: refused,
		residency: "not_linked",
	});
});

test("INV-qa-seed: the Discovery planter has two private documents, two foundations read and an ordinary link its director sees by name", async () => {
	const { seen, query } = await fresh();
	assert.deepEqual(seen.discovery, {
		signedIn: "signed_in",
		context: { kind: "account", owner: "account" },
		documents: ["Notes on my calling", "Questions for my sending church"],
		sharing: [false],
		seenByDirector: "Jo Rivera",
		connected: 1,
	});
	assert.deepEqual(
		await query(`SELECT (SELECT count(*)::int FROM reading r WHERE r.account_id = a.id AND r.completed_at IS NOT NULL) AS read,
			(SELECT count(*)::int FROM seat s WHERE s.account_id = a.id) AS seats
			FROM account a JOIN auth_user u ON u.id = a.auth_user_id WHERE u.email = '${QA_LOGINS.discovery}'`),
		[{ read: 2, seats: 0 }],
	);
});

test("INV-qa-seed: the withdrawn link identifies Harvest Network's revoked request alongside accepted and pending requests", async () => {
	const { links, query } = await fresh();
	assert.equal(links.length, 2);
	const link = links.find((line) => line.startsWith("Withdrawn connection request: "));
	assert.ok(link);
	const withdrawn = new URL(link.slice("Withdrawn connection request: ".length));
	assert.equal(withdrawn.pathname, "/connections/respond");
	assert.deepEqual(
		await query(`SELECT p.name, i.state, i.id = '${withdrawn.searchParams.get("invitation")}' AS linked
		FROM invitation i JOIN relationship_invitation r ON r.invitation_id=i.id
		JOIN organization o ON o.id=r.organization_id JOIN plant p ON p.id=r.plant_id
		WHERE o.name='${ORGS.network}' ORDER BY i.state`),
		[
			{ name: "Harvest Point (QA)", state: "accepted", linked: false },
			{ name: "Riverside (QA)", state: "pending", linked: false },
			{ name: "Harvest Point East (QA)", state: "revoked", linked: true },
		],
	);
});

test("INV-qa-seed: the Discovery sender's request to the Hill Country Owner is 35 days old, and its printed link reads as expired", async () => {
	const { links, expired, query, seen } = await fresh();

	assert.match(
		links[0]!,
		/^Expired discovery request: https:\/\/qa\.everyfield\.invalid\/connections\/respond\?invitation=[0-9a-f-]{36}#[A-Za-z0-9_-]{43}$/,
	);
	const [nico] = await query(`SELECT a.id, u.email_verified, a.registration_state, a.registration_kind,
		(SELECT count(*)::int FROM seat s WHERE s.account_id = a.id) AS seats,
		(SELECT count(*)::int FROM discovery d WHERE d.account_id = a.id AND d.converted_at IS NULL) AS discovery
		FROM account a JOIN auth_user u ON u.id = a.auth_user_id WHERE u.email = '${QA_LOGINS.discoverySender}'`);
	assert.deepEqual(
		{ ...nico, id: undefined },
		{
			id: undefined,
			email_verified: true,
			registration_state: "active",
			registration_kind: "discovery",
			seats: 0,
			discovery: 1,
		},
	);
	assert.deepEqual(
		await query(`SELECT i.id, i.purpose, i.state, i.recipient_email, i.inviter_id = r.account_id AS sent_by_sender,
			r.inviter_description, i.created_at <= clock_timestamp() - interval '31 days' AS old,
			i.created_at > clock_timestamp() - interval '36 days' AS from_the_seed, i.resent_at
			FROM invitation i JOIN relationship_invitation r ON r.invitation_id = i.id JOIN organization o ON o.id = r.organization_id
			WHERE r.account_id = '${nico!.id}' AND o.name = '${ORGS.hill}'`),
		[
			{
				id: expired.searchParams.get("invitation"),
				purpose: "discovery_network",
				state: "pending",
				recipient_email: QA_LOGINS.hillOwner,
				sent_by_sender: true,
				inviter_description: "Nico Alvarez",
				old: true,
				from_the_seed: true,
				resent_at: null,
			},
		],
	);
	assert.deepEqual(
		await query(`SELECT
			(SELECT count(*)::int FROM affiliation WHERE account_id = '${nico!.id}') AS connections,
			(SELECT count(*)::int FROM relationship_invitation WHERE account_id = '${nico!.id}') AS requests,
			(SELECT count(*)::int FROM invitation WHERE recipient_email = '${QA_LOGINS.hillOwner}'
				AND created_at > clock_timestamp() - interval '30 days') AS recent_to_hill`),
		[{ connections: 0, requests: 1, recent_to_hill: 2 }],
	);
	assert.deepEqual(seen.discoverySender, {
		signedIn: "signed_in",
		session: "active",
		context: { kind: "account", owner: "account" },
		pending: [],
	});
	const read = seen.expiredRequest;
	assert.equal(read.status, "expired");
	assert.equal(read.inviterDescription, "Nico Alvarez");
	assert.deepEqual(
		[read.pair.kind, read.pair.accountId, read.pair.organization.kind],
		["discovery", nico!.id, "organization"],
	);
	const fiveDaysAgo = Date.now() - 5 * 86_400_000;
	assert.ok(Math.abs(Date.parse(read.expiredAt) - fiveDaysAgo) < 600_000, read.expiredAt);
	assert.deepEqual(seen.expiredRequestAsPlanter, { status: "unavailable" });
});

test("INV-qa-seed: Harvest Point East is ready for Eastern Evry date checks", async () => {
	const { query } = await fresh();
	const east = "(SELECT id FROM plant WHERE name = 'Harvest Point East (QA)')";
	assert.deepEqual(
		await query(`SELECT p.timezone, u.email, s.role FROM plant p JOIN seat s ON s.plant_id=p.id
			JOIN account a ON a.id=s.account_id JOIN auth_user u ON u.id=a.auth_user_id
			WHERE p.id=${east} AND s.ended_at IS NULL AND s.accepted_at IS NOT NULL
			AND a.registration_state='active' AND u.email_verified`),
		[{ timezone: "America/New_York", email: QA_LOGINS.eastOwner, role: "owner" }],
	);
	assert.deepEqual(
		await query(`SELECT name FROM venue WHERE plant_id=${east} AND archived_at IS NULL AND name='Coffee shop'`),
		[{ name: "Coffee shop" }],
	);
	assert.deepEqual(
		await query(`SELECT status, starts_at > now() AS upcoming,
			starts_at AT TIME ZONE 'America/New_York' IN ('2026-12-17 19:00', '2026-12-24 19:00') AS collision
			FROM meeting WHERE plant_id=${east} AND type='vision_meeting'`),
		[{ status: "planning", upcoming: true, collision: false }],
	);
	const family =
		await query(`SELECT p.email FROM household h JOIN person p ON p.household_id=h.id AND p.plant_id=h.plant_id
		WHERE h.plant_id=${east} AND h.name='Garcia' AND p.state='live'`);
	assert.equal(family.length, 2);
	for (const guest of family) assert.match(String(guest.email), /^delivered\+[^@]+@resend\.dev$/);
	assert.deepEqual(
		await query(`SELECT t.name, p.display_name FROM team t
			JOIN training_program g ON g.team_id=t.id AND g.plant_id=t.plant_id
			JOIN training_assignment a ON a.program_id=g.id AND a.plant_id=t.plant_id
			JOIN person p ON p.id=a.person_id AND p.plant_id=t.plant_id
			JOIN team_role r ON r.team_id=t.id AND r.plant_id=t.plant_id
			JOIN team_tenure x ON x.role_id=r.id AND x.person_id=p.id AND x.plant_id=t.plant_id
			WHERE t.plant_id=${east} AND g.name='Guest welcome' AND g.required AND g.archived_at IS NULL
			AND a.state='active' AND p.state='live' AND r.retired_at IS NULL AND x.ended_on IS NULL
			AND NOT EXISTS (SELECT FROM training_credit c WHERE c.program_id=g.id AND c.person_id=p.id)
			ORDER BY p.display_name`),
		[
			{ name: "Hospitality", display_name: "Ana Lee" },
			{ name: "Hospitality", display_name: "Tom Baker" },
		],
	);
});

const future = ["--expires", "2099-01-01T02:00:00+02:00"];
const owner = ["--owner", "Jonah"];
const branchName = "feature/nora-qa";

test("INV-qa-cost: reject missing or invalid leases before provider access", () => {
	const s = setup();
	try {
		for (const flags of [
			[],
			owner,
			future,
			["--owner", "  ", ...future],
			...["bad", "2099-02-30T00:00:00Z", "2099-01-01T12:00", "2000-01-01T00:00:00Z"].map((v) => [
				...owner,
				"--expires",
				v,
			]),
		]) {
			const result = s.raw("up", branchName, ...flags);
			assert.equal(result.status, 2);
			const reason = result.stderr.split("\n")[0]!;
			if (!flags.includes("Jonah")) assert.match(reason, /--owner/);
			if (!flags.includes(future[1]!)) assert.match(reason, /--expires/);
		}
		for (const tool of ["launchctl", "neonctl", "vercel", "corepack"]) assert.deepEqual(s.calls(tool), []);
	} finally {
		s.done();
	}
});

test("INV-qa-cost: same-branch runs retain independent leases, small suspendable computes and explicit replacement", () => {
	const s = setup();
	try {
		const old = upId(s.qa("up", branchName));
		const other = upId(s.raw("up", branchName, ...owner, ...future, "--run", s.root));
		const create = s.calls("neonctl").find((c) => c[1] === "create")!;
		assert.ok(create.includes("--compute"));
		assert.equal(create[create.indexOf("--expires-at") + 1], "2099-01-01T00:00:00.000Z");
		assert.equal(create[create.indexOf("--cu") + 1], "0.25");
		assert.equal(create[create.indexOf("--suspend-timeout") + 1], "300");
		const beforeList = s.calls("neonctl").length;
		const list = s.qa("list").stdout;
		const reads = s.calls("neonctl").slice(beforeList);
		assert.equal(reads.filter((c) => c[1] === "list").length, 1);
		assert.equal(reads.filter((c) => c[0] === "api").length, 1);
		assert.ok(list.includes("owner:Jonah  expires:2099-01-01T00:00:00.000Z  run:" + s.root));
		assert.ok(list.includes("owner:Nora  expires:2099-01-01T00:00:00.000Z  run:" + s.run));
		const rebuild = () => s.qa("up", branchName, "--replace", old);
		writeFileSync(join(s.state, "FAIL_MIGRATE"), "");
		assert.equal(rebuild().status, 1);
		assert.ok(s.qa("list").stdout.includes(old));
		rmSync(join(s.state, "FAIL_MIGRATE"));
		const fresh = upId(rebuild());
		const after = s.qa("list").stdout;
		assert.ok(!after.includes(old) && after.includes(other) && after.includes(fresh));
		for (const file of ["branches.json", "alias.json", "deployments.json"]) {
			const resources = JSON.stringify(s.stubState(file));
			assert.ok(!resources.includes(old) && resources.includes(other) && resources.includes(fresh));
		}
	} finally {
		s.done();
	}
});

test("INV-qa-cost: registered timer cleans up at expiry without drive, retrying partial removal", () => {
	const s = setup();
	try {
		const id = upId(s.qa("up", branchName));
		const plist = readFileSync(join(s.state, "agent.plist"), "utf8");
		assert.match(plist, /StartInterval<\/key><integer>60<\/integer>/);
		const args = [
			...plist
				.split("ProgramArguments</key><array>")[1]!
				.split("</array>")[0]!
				.matchAll(/<string>(.*?)<\/string>/g),
		].map((m) => m[1]!);
		const fire = (time: string) =>
			spawnSync(args[0]!, args.slice(1), {
				cwd: s.root,
				env: { ...s.env, NODE_OPTIONS: "--import=data:text/javascript,Date.now=()=>" + Date.parse(time) },
			}).status;
		assert.equal(fire("2098-12-31T23:59:59Z"), 0);
		assert.ok(s.qa("list").stdout.includes(id));
		assert.equal(fire("2099-01-01T00:00:00Z"), 0);
		assert.deepEqual(s.stubState("branches.json"), BRANCHES);
		assert.deepEqual(s.stubState("alias.json"), {});
		assert.deepEqual(s.stubState("deployments.json"), {});
		assert.equal(s.qa("list").stdout.trim(), "No open QA previews.");
		const retry = upId(s.qa("up", branchName));
		assert.ok(s.qa("list").stdout.includes(retry));
		writeFileSync(join(s.state, "FAIL_DELETE"), "");
		assert.equal(fire("2099-01-01T00:00:00Z"), 1);
		assert.deepEqual(s.stubState("alias.json"), {});
		assert.ok(s.qa("list").stdout.includes(retry));
		rmSync(join(s.state, "FAIL_DELETE"));
		assert.equal(fire("2099-01-01T00:01:00Z"), 0);
		assert.deepEqual(s.stubState("branches.json"), BRANCHES);
		assert.deepEqual(s.stubState("deployments.json"), {});
		assert.equal(s.qa("list").stdout.trim(), "No open QA previews.");
	} finally {
		s.done();
	}
});

test("INV-qa-cost: every teardown rejects protected IDs, misleading names, wrong projects and unavailable identities", () => {
	const s = setup();
	try {
		const id = upId(s.qa("up", branchName));
		const registry = join(s.root, ".git/qa/previews.json");
		const original = JSON.parse(readFileSync(registry, "utf8")).previews[0];
		const branches = s.stubState<typeof BRANCHES>("branches.json");
		const candidate = branches.at(-1)!;
		for (const protectedId of ["br-main", "br-dev"]) {
			writeFileSync(registry, JSON.stringify({ previews: [{ ...original, neon_id: protectedId }] }));
			writeFileSync(
				join(s.state, "branches.json"),
				JSON.stringify([...BRANCHES.filter((b) => b.id !== protectedId), { ...candidate, id: protectedId }]),
			);
			assert.equal(s.qa("down", id).status, 1);
		}
		writeFileSync(join(s.state, "branches.json"), JSON.stringify(branches));
		for (const patch of [{ neon_branch: "main" }, { neon_project: "other" }]) {
			writeFileSync(
				registry,
				JSON.stringify({ previews: [{ ...original, ...patch, expires_at: "2000-01-01T00:00:00Z" }] }),
			);
			assert.equal(s.qa("sweep").status, 1);
		}
		assert.equal(s.qa("up", branchName, "--replace", id).status, 0);
		writeFileSync(registry, JSON.stringify({ previews: [original] }));
		const deployments = s.stubState<Record<string, { projectId: string }>>("deployments.json");
		const host = new URL(original.deployment).hostname;
		const project = deployments[host]!.projectId;
		deployments[host]!.projectId = "other";
		writeFileSync(join(s.state, "deployments.json"), JSON.stringify(deployments));
		assert.equal(s.qa("down", id).status, 1);
		deployments[host]!.projectId = project;
		writeFileSync(join(s.state, "deployments.json"), JSON.stringify(deployments));
		writeFileSync(join(s.state, "endpoints.json"), JSON.stringify({ endpoints: [DEV] }));
		assert.equal(s.qa("down", id).status, 1);
		assert.ok(!s.calls("neonctl").some((c) => c[1] === "delete"));
		assert.ok(!s.calls("vercel").some((c) => c.includes("DELETE")));
	} finally {
		s.done();
	}
});

test("INV-qa-cost: list distinguishes missing and unknown resources without preview traffic", () => {
	const s = setup();
	try {
		s.qa("up", branchName);
		const check = (branch: string, deployment: string) =>
			assert.ok(s.qa("list").stdout.includes("branch:" + branch + "  deployment:" + deployment));
		check("present", "present");
		writeFileSync(join(s.state, "removed"), "");
		check("present", "missing");
		writeFileSync(join(s.state, "branches.json"), JSON.stringify(BRANCHES));
		check("missing", "missing");
		rmSync(join(s.state, "removed"));
		check("missing", "present");
		writeFileSync(join(s.state, "OFFLINE"), "");
		writeFileSync(join(s.state, "branches.json"), "bad");
		check("unknown", "unknown");
		assert.ok(!s.calls("vercel").some((c) => c[0] === "curl"));
		assert.equal(s.calls("neonctl").filter((c) => c[0] === "connection-string").length, 2);
	} finally {
		s.done();
	}
});

test("INV-qa-cost: scans and retries exclude other runs, unassigned, retired and expired previews across restart", async () => {
	const s = setup();
	try {
		const first = upId(s.qa("up", branchName));
		const second = upId(s.qa("up", branchName));
		s.raw("up", branchName, ...owner, ...future, "--run", s.root);
		s.raw("up", branchName, ...owner, ...future);
		const traffic = () => s.calls("vercel").filter((c) => c[0] === "curl");
		writeFileSync(join(s.state, "HEARTBEAT_FAIL"), "");
		const host = s.drive();
		await until(() =>
			[first, second].every(
				(id) => traffic().filter((c) => c[1] === "/api/qa/heartbeat" && c[3]!.includes(id)).length >= 2,
			),
		);
		assert.ok(traffic().every((c) => c[3]!.includes(first) || c[3]!.includes(second)));
		const registry = join(s.root, ".git/qa/previews.json");
		const data = JSON.parse(readFileSync(registry, "utf8"));
		data.retiredIds = [first];
		data.previews[1].expires_at = new Date().toISOString();
		data.previews[2].run = s.run;
		data.previews[2].expires_at = "invalid";
		writeFileSync(registry, JSON.stringify(data));
		writeFileSync(join(s.run, "STOP-P0.md"), "stop");
		await until(() => host.output().includes("stopped " + first) && host.output().includes("stopped " + second));
		const dispatched = host.dispatches();
		await sleep(TEST_MINUTE + 300);
		host.child.kill("SIGTERM");
		await host.exited;
		const next = s.drive();
		await until(() => next.scans().length >= 6);
		assert.deepEqual(host.dispatches(), dispatched);
		assert.deepEqual(next.dispatches(), []);
		assert.equal(traffic().length, dispatched.length);
		assert.ok(traffic().every((c) => c[3]!.includes(first) || c[3]!.includes(second)));
	} finally {
		s.done();
	}
});
