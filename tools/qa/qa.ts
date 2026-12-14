import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	devParent,
	FULL_ADDRESS,
	NEON_PROJECT,
	QA_LOGINS,
	Redactor,
	QA_ROLES,
	roleUrl,
	type NeonBranch,
	type NeonEndpoint,
} from "./qa-guard.ts";
import {
	addPreview,
	cronSecretPath,
	drivePid,
	driverLogPath,
	heardPath,
	fail,
	QaError,
	readPreviews,
	removePreview,
	repoHome,
	setDeployment,
	stopStatePath,
	watchedRun,
	writeCronSecret,
} from "./store.ts";
import { inEastern, readStop, refuseWhileStopped, writeState } from "./stop.ts";

const OUTBOX_LINE =
	"Read every mail this preview sends, to delivered+...@resend.dev and to any other address, at /api/dev/outbox on the preview.";

const VERCEL = { orgId: "team_JKEPRxDWACtp9hugEthW215I", projectId: "prj_N6MhFGqi0UW5Iaa6RBDpusMKxMwu" };
const QA_ID = /^qa-[a-z0-9]+(-[a-z0-9]+)*$/;
const aliasHost = (id: string) => `everyfield-${id}.vercel.app`;
const SEED_PATHS = ["tools/qa/qa-seed.ts"];
const FIXTURE = "../../tools/qa/fixture.ts";

type Result = { code: number; stdout: string; stderr: string };

function tool(
	redactor: Redactor,
	cmd: string,
	args: string[],
	opts: { cwd?: string; env?: Record<string, string | undefined>; allow?: RegExp } = {},
): Result {
	const env: NodeJS.ProcessEnv = { ...process.env };
	for (const [k, v] of Object.entries(opts.env ?? {}))
		if (v === undefined) delete env[k];
		else env[k] = v;
	const r = spawnSync(cmd, args, { cwd: opts.cwd, env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
	const result = {
		code: r.error ? 127 : (r.status ?? 1),
		stdout: r.stdout ?? "",
		stderr: r.stderr ?? String(r.error ?? ""),
	};
	if (result.code !== 0 && !(opts.allow && opts.allow.test(result.stdout + result.stderr))) {
		const tail = (result.stderr.trim() || result.stdout.trim()).split("\n").slice(-15).join("\n");
		fail(`${cmd} ${args[0]} failed (exit ${result.code}):\n${redactor.clean(tail)}`);
	}
	return result;
}

const json = <T>(r: Result): T => JSON.parse(r.stdout) as T;

function deploymentUrl(stdout: string): string | undefined {
	const isUrl = (s: unknown): s is string => typeof s === "string" && /^https:\/\/\S+\.vercel\.app$/.test(s);
	try {
		const url = (JSON.parse(stdout) as { deployment?: { url?: unknown } }).deployment?.url;
		if (isUrl(url)) return url;
	} catch {}
	return stdout
		.split("\n")
		.map((line) => line.trim())
		.filter(isUrl)
		.pop();
}

function neon(redactor: Redactor, ...args: string[]): Result {
	return tool(redactor, "neonctl", [...args, "--project-id", NEON_PROJECT]);
}

function neonBranches(redactor: Redactor): NeonBranch[] {
	return json<NeonBranch[]>(neon(redactor, "branches", "list", "--output", "json"));
}

const slug = (branch: string) =>
	branch
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 24)
		.replace(/-+$/, "") || "branch";

function resolveHead(root: string, branch: string): string {
	spawnSync("git", ["-C", root, "fetch", "--quiet", "origin", branch], { encoding: "utf8" });
	for (const ref of [`refs/remotes/origin/${branch}`, `refs/heads/${branch}`]) {
		const r = spawnSync("git", ["-C", root, "rev-parse", "--verify", "--quiet", `${ref}^{commit}`], {
			encoding: "utf8",
		});
		if (r.status === 0) return r.stdout.trim();
	}
	fail(`No branch ${branch} on origin or in this checkout.`);
}

export function parseTestRecipients(raw: string): string[] | string {
	const entries = raw.split(",").map((entry) => entry.trim());
	if (!raw.trim())
		return "--test-recipients needs one or more full addresses, comma-separated: --test-recipients a@example.com";
	const bad = entries.filter((entry) => !FULL_ADDRESS.test(entry));
	if (bad.length)
		return `--test-recipients takes full addresses only, comma-separated, with no empty entry, bare domain or wildcard. Fix: ${bad.map((b) => JSON.stringify(b)).join(", ")}`;
	return entries;
}

const SEED_LINK = /^QA link, ([A-Za-z][A-Za-z ]*): (\/[a-z/-]+\?invitation=[0-9a-f-]{36}#[A-Za-z0-9_-]+)$/;

export function seedLinks(stdout: string, origin: string): string[] {
	return stdout.split("\n").flatMap((line) => {
		const link = SEED_LINK.exec(line.trim());
		return link ? [`${link[1]}: ${origin}${link[2]}`] : [];
	});
}

export function qaUp(root: string, branch: string, recipients: string[] = []): number {
	if (!/^[A-Za-z0-9._/-]+$/.test(branch) || branch.startsWith("-")) fail(`${branch} is not a branch name.`);
	const redactor = new Redactor();
	const head = resolveHead(root, branch);
	const endpoints = json<{ endpoints: NeonEndpoint[] }>(
		tool(redactor, "neonctl", ["api", `/projects/${NEON_PROJECT}/endpoints`]),
	).endpoints;
	const parent = devParent(endpoints, neonBranches(redactor));
	if (typeof parent === "string") fail(`qa up refused before creating anything. ${parent}`);

	const id = `qa-${slug(branch)}-${randomBytes(2).toString("hex")}`,
		url = `https://${aliasHost(id)}`;
	addPreview(root, {
		id,
		branch,
		head,
		neon_branch: id,
		url,
		deployment: null,
		created_at: new Date().toISOString(),
	});
	let cron = "",
		links: string[] = [];
	console.error(`qa up: ${id} for ${branch} at ${head.slice(0, 12)}, Neon branch off ${parent.name}.`);
	try {
		const created = json<{ branch: NeonBranch }>(
			neon(redactor, "branches", "create", "--name", id, "--parent", parent.id, "--output", "json"),
		);
		const cs = (...extra: string[]) => {
			const value = neon(
				redactor,
				"connection-string",
				created.branch.id,
				"--role-name",
				"neondb_owner",
				"--database-name",
				"neondb",
				...extra,
			).stdout.trim();
			redactor.add(value, new URL(value).password);
			return value;
		};
		const direct = cs(),
			pooled = cs("--pooled");
		const { deployment, cronSecret, seeded } = deployCheckout(root, redactor, {
			id,
			head,
			url,
			direct,
			pooled,
			recipients,
		});
		links = seedLinks(seeded, url);
		writeCronSecret(root, id, cronSecret);
		cron = scheduledSends(root, id, deployment);
	} catch (error) {
		console.error(`qa up: ${id} failed; removing what it made.`);
		try {
			qaDown(root, id);
		} catch (cleanup) {
			const why =
				cleanup instanceof QaError ? cleanup.message : cleanup instanceof Error ? cleanup.name : typeof cleanup;
			console.error(`qa up: cleanup failed (${why}). Run: bin/qa down ${id}`);
		}
		throw error;
	}
	console.log([`QA preview ${id}`, url, ...links].join("\n"));
	console.error(
		`Sign in as ${QA_LOGINS.owner} (also qa-admin, qa-member; Riverside (QA): ${QA_LOGINS.riverside}). Remove it with: bin/qa down ${id}. Runbook: docs/runbooks/qa-preview.md`,
	);
	console.error(
		`Ended residency: sign in as ${QA_LOGINS.endedResident} to see the ended-residency message on /my-residency.`,
	);
	console.error(
		recipients.length
			? `Real mail on this preview also reaches: ${recipients.join(", ")}. Ana Lee uses ${recipients[0]} in both churches. ${OUTBOX_LINE} These addresses also get it in their real inbox.`
			: `Real mail on this preview reaches no extra address: only delivered+...@resend.dev. ${OUTBOX_LINE}`,
	);
	console.error(cron);
	return 0;
}

const FIRST_RUN_WAIT_MS = 90_000;
const STOP_WAIT_MS = 15_000;

const lastLine = (log: string) => (existsSync(log) ? (readFileSync(log, "utf8").trim().split("\n").pop() ?? "") : "");
const pause = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const shellQuote = (s: string) => `'${s.replaceAll("'", "'\\''")}'`;

function scheduledSends(root: string, id: string, deployment: string): string {
	const pid = drivePid(root);
	if (!pid)
		return `Scheduled sends: off, and the preview refuses writes, until you run, outside a seat: cd ${shellQuote(repoHome(root))} && bin/qa drive`;
	const log = driverLogPath(root, id);
	let first = "";
	for (let waited = 0; waited < FIRST_RUN_WAIT_MS && !first; waited += 250) {
		pause(250);
		first = existsSync(log)
			? (readFileSync(log, "utf8")
					.split("\n")
					.find((line) => / (ok|failed): /.test(line)) ?? "")
			: "";
	}
	const where = `qa drive (pid ${pid}) calls /api/cron/jobs on ${deployment} every minute until bin/qa down. Log: ${log}`;
	if (/ ok: /.test(first)) return `Scheduled sends: on. ${where}`;
	if (!first) return `Scheduled sends: the first run has not answered yet. ${where}`;
	return `Scheduled sends: the first run FAILED (${first.split(" failed: ")[1]}). It keeps trying. ${where}`;
}

function deployCheckout(
	root: string,
	redactor: Redactor,
	p: { id: string; head: string; url: string; direct: string; pooled: string; recipients: string[] },
): { deployment: string; cronSecret: string; seeded: string } {
	const checkout = mkdtempSync(join(tmpdir(), "evf-qa-"));
	tool(redactor, "git", ["-C", root, "worktree", "add", "--quiet", "--detach", checkout, p.head]);
	try {
		const seed = SEED_PATHS.find((path) => existsSync(join(checkout, path)));
		if (!seed) fail(`This branch has no QA seed (${SEED_PATHS[0]}). Merge main into it and push, then retry.`);
		const dbEnv = { DATABASE_URL: p.direct, DATABASE_URL_UNPOOLED: p.direct, NODE_ENV: undefined };
		console.error("qa up: installing the branch's dependencies.");
		tool(redactor, "corepack", ["pnpm", "install", "--frozen-lockfile"], { cwd: checkout });
		console.error("qa up: migrating the Neon branch with the branch's db:migrate.");
		tool(redactor, "corepack", ["pnpm", "db:migrate"], { cwd: checkout, env: dbEnv });
		const rolePassword = randomBytes(24).toString("hex");
		const key = () => randomBytes(32).toString("hex");
		const mailKeys = { IDENTITY_MAIL_KEY: key(), IDENTITY_ADDRESS_KEY: key() };
		redactor.add(rolePassword, ...Object.values(mailKeys));
		console.error("qa up: seeding the test churches.");
		const seeded = tool(
			redactor,
			"corepack",
			["pnpm", "--filter", "@everyfield/domain", "exec", "tsx", "--conditions=react-server", `../../${seed}`],
			{
				cwd: checkout,
				env: {
					...dbEnv,
					QA_ROLE_PASSWORD: rolePassword,
					...mailKeys,
					QA_TEST_RECIPIENTS: p.recipients.length ? p.recipients.join(",") : undefined,
				},
			},
		).stdout;
		const cronSecret = key();
		const settings: Record<string, string> = {
			DATABASE_URL: p.pooled,
			DATABASE_URL_UNPOOLED: p.direct,
			IDENTITY_DATABASE_URL: roleUrl(p.direct, QA_ROLES.runtime, rolePassword),
			IDENTITY_AUTH_DATABASE_URL: roleUrl(p.pooled, QA_ROLES.auth, rolePassword),
			IDENTITY_ORIGIN: p.url,
			IDENTITY_SECRET: key(),
			...mailKeys,
			NOTIFICATION_OPT_OUT_KEYS: randomBytes(32).toString("base64"),
			CRON_SECRET: cronSecret,
			QA_PREVIEW_ID: p.id,
			EVERYFIELD_STAFF_EMAILS: QA_LOGINS.triage,
			LIFECYCLE_CLEANUP_DATABASE_URL: p.direct,
			...(p.recipients.length ? { EMAIL_TEST_RECIPIENTS: p.recipients.join(",") } : {}),
		};
		const notSecret = new Set(["IDENTITY_ORIGIN", "EMAIL_TEST_RECIPIENTS", "QA_PREVIEW_ID"]);
		redactor.add(...Object.entries(settings).flatMap(([k, v]) => (notSecret.has(k) ? [] : [v])));
		mkdirSync(join(checkout, ".vercel"));
		writeFileSync(join(checkout, ".vercel/project.json"), JSON.stringify(VERCEL));
		const flags = Object.entries(settings).flatMap(([k, v]) => ["-e", `${k}=${v}`, "-b", `${k}=${v}`]);
		console.error("qa up: deploying to a Vercel preview (several minutes).");
		const deployed = tool(redactor, "vercel", ["deploy", "--yes", "--target", "preview", ...flags], { cwd: checkout });
		const deployment = deploymentUrl(deployed.stdout);
		if (!deployment) fail("vercel deploy printed no deployment URL.");
		setDeployment(root, p.id, deployment);
		tool(redactor, "vercel", ["alias", "set", deployment, aliasHost(p.id), "--scope", VERCEL.orgId], { cwd: checkout });
		return { deployment, cronSecret, seeded };
	} finally {
		spawnSync("git", ["-C", root, "worktree", "remove", "--force", checkout], { encoding: "utf8" });
		rmSync(checkout, { recursive: true, force: true });
	}
}

const age = (from: string) => {
	const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(from)) / 60_000));
	if (minutes < 60) return `${minutes}m`;
	const hours = Math.floor(minutes / 60);
	return hours < 48 ? `${hours}h ${minutes % 60}m` : `${Math.floor(hours / 24)}d ${hours % 24}h`;
};

const SILENT_MS = 120_000;

function lastHeard(root: string, id: string): Date | "unsupported" | null {
	let text: string;
	try {
		text = readFileSync(heardPath(root, id), "utf8").trim();
	} catch {
		return null;
	}
	if (text === "unsupported") return text;
	const at = new Date(text);
	return Number.isNaN(at.getTime()) ? null : at;
}

function pushedState(root: string, id: string): string {
	try {
		return readFileSync(stopStatePath(root, id), "utf8").trim();
	} catch {
		return "";
	}
}

export function qaList(root: string): number {
	const open = readPreviews(root);
	if (!open.length) {
		console.log("No open QA previews.");
		return 0;
	}
	const pid = drivePid(root),
		run = watchedRun(root);
	const stop = run ? readStop(run) : undefined;
	for (const r of open) {
		const pushed = pushedState(root, r.id);
		const heard = lastHeard(root, r.id);
		const stopState =
			pushed === "unsupported" ? "open" : stop ? writeState(stop, r.id) : pushed === "stopped" ? "stopped" : "open";
		const silent = heard !== "unsupported" && (!heard || Date.now() - heard.getTime() > SILENT_MS);
		const state = stopState !== "stopped" && silent ? "refused (drive silent)" : stopState;
		const confirmed =
			state === "refused (drive silent)"
				? ""
				: pushed === "unsupported"
					? " (built before the stop route: STOP-P0 cannot reach it)"
					: stop && pushed !== (state === "stopped" ? "stopped" : "open")
						? " (not confirmed by the preview yet)"
						: "";
		console.log(
			[
				r.id,
				r.branch,
				r.url,
				`neon:${r.neon_branch}`,
				`age ${age(r.created_at)}`,
				r.head.slice(0, 12),
				heard === "unsupported"
					? "heard n/a (built before the heartbeat route)"
					: `heard ${heard ? inEastern(heard) : "never"}`,
				`writes:${state}${confirmed}`,
			].join("  "),
		);
	}
	console.log(
		!pid
			? "qa drive is not running: scheduled sends are off, STOP-P0 cannot reach the previews, and each QA preview refuses writes 2 minutes after its last heartbeat. Start it with: bin/qa drive --run <run folder>"
			: !stop
				? `qa drive (pid ${pid}) is not watching a run folder: STOP-P0 is not enforced. Restart it with: bin/qa drive --run <run folder>`
				: `qa drive (pid ${pid}) watches ${run}: ${stop.raised ? `STOP-P0 raised ${inEastern(stop.since)}` : "no STOP-P0"}.`,
	);
	return 0;
}

const JOHNSON_STATES = ["contacted", "attempted", "admin", "none"];

export function qaJohnsons(root: string, id: string, state: string): number {
	if (!QA_ID.test(id)) fail(`${id} is not a QA preview id (qa-...). See bin/qa list.`);
	if (!JOHNSON_STATES.includes(state)) fail(`qa johnsons takes ${JOHNSON_STATES.join(", ")}, not ${state}.`);
	refuseWhileStopped(watchedRun(root), id, "qa johnsons");
	const redactor = new Redactor();
	const branch = neonBranches(redactor).find((b) => b.name === id);
	if (!branch) fail(`No Neon branch for QA preview ${id}. See bin/qa list.`);
	const direct = neon(
		redactor,
		"connection-string",
		branch.id,
		"--role-name",
		"neondb_owner",
		"--database-name",
		"neondb",
	).stdout.trim();
	redactor.add(direct, new URL(direct).password);
	const r = tool(
		redactor,
		"corepack",
		["pnpm", "--filter", "@everyfield/domain", "exec", "tsx", "--conditions=react-server", FIXTURE, "johnsons", state],
		{ cwd: root, env: { DATABASE_URL: direct, NODE_ENV: undefined } },
	);
	console.log(redactor.clean(r.stdout.trim().split("\n").pop() ?? ""));
	return 0;
}

const NOT_FOUND = /not found|doesn't exist|does not exist|no such|couldn't find|could not find/i;

export function qaDown(root: string, id: string): number {
	if (!QA_ID.test(id)) fail(`${id} is not a QA preview id (qa-...). See bin/qa list.`);
	const redactor = new Redactor();
	const row = readPreviews(root).find((r) => r.id === id);
	const removed: string[] = [];
	const secret = cronSecretPath(root, id);
	if (existsSync(secret)) removed.push("scheduled sends");
	rmSync(secret, { force: true });
	if (row?.deployment) {
		const alias = aliasHost(id);
		tool(redactor, "vercel", ["alias", "rm", alias, "--confirm-name", alias, "--scope", VERCEL.orgId], {
			allow: NOT_FOUND,
		});
		tool(redactor, "vercel", ["remove", row.deployment, "--confirm-name", row.deployment, "--scope", VERCEL.orgId], {
			allow: NOT_FOUND,
		});
		removed.push("alias", "deployment");
	}
	const branch = neonBranches(redactor).find((b) => b.name === id);
	if (branch) {
		neon(redactor, "branches", "delete", branch.id);
		removed.push(`Neon branch ${branch.name}`);
	}
	const log = driverLogPath(root, id);
	if (drivePid(root))
		for (let waited = 0; waited < STOP_WAIT_MS && existsSync(log) && !/ stopped: /.test(lastLine(log)); waited += 100)
			pause(100);
	rmSync(log, { force: true });
	rmSync(stopStatePath(root, id), { force: true });
	rmSync(heardPath(root, id), { force: true });
	if (row) removePreview(root, id);
	console.log(
		row || branch
			? `Removed QA preview ${id}: ${removed.join(", ") || "its record"}.`
			: `No QA preview ${id}. Nothing to remove.`,
	);
	return 0;
}
