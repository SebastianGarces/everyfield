import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	devParent,
	PROD_ENDPOINT,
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
	type QaPreview,
	activatePreview,
	updatePreview,
	deadline,
	eligible,
	stopStatePath,
	watchedRun,
	writeCronSecret,
} from "./store.ts";
import { pidAlive } from "./containers.ts";
import { ensureSweep } from "./expiry.ts";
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
	opts: { cwd?: string; env?: Record<string, string | undefined> } = {},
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
	if (result.code !== 0) {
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

function neonEndpoints(redactor: Redactor) {
	return json<{ endpoints: (NeonEndpoint & { project_id?: string })[] }>(
		tool(redactor, "neonctl", ["api", `/projects/${NEON_PROJECT}/endpoints`]),
	).endpoints;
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

export function qaUp(
	root: string,
	branch: string,
	lease: { owner: string; expires_at: string; run?: string },
	recipients: string[],
	replace?: string,
): number {
	if (!/^[A-Za-z0-9._/-]+$/.test(branch) || branch.startsWith("-")) fail(`${branch} is not a branch name.`);
	const redactor = new Redactor();
	if (
		replace !== undefined &&
		(!QA_ID.test(replace) || !readPreviews(root).some((r) => r.id === replace && r.status !== "creating"))
	)
		fail("--replace needs an existing preview id.");
	const head = resolveHead(root, branch);
	const endpoints = neonEndpoints(redactor);
	const parent = devParent(endpoints, neonBranches(redactor));
	if (typeof parent === "string") fail(`qa up refused before creating anything. ${parent}`);

	ensureSweep(root);
	const id = `qa-${slug(branch)}-${randomBytes(8).toString("hex")}`,
		url = `https://${aliasHost(id)}`;
	if (!(deadline(lease.expires_at) > Date.now())) fail("--expires has elapsed.");
	addPreview(root, {
		...lease,
		neon_project: NEON_PROJECT,
		status: "creating",
		creator: process.pid,
		id,
		branch,
		head,
		neon_branch: id,
		url,
		deployment: null,
		created_at: new Date().toISOString(),
	});
	let preview;
	let links: string[];
	console.error(`qa up: ${id} for ${branch} at ${head.slice(0, 12)}, Neon branch off ${parent.name}.`);
	try {
		const created = json<{ branch: NeonBranch }>(
			neon(
				redactor,
				"branches",
				"create",
				"--name",
				id,
				"--parent",
				parent.id,
				"--expires-at",
				lease.expires_at,
				"--no-secrets",
				"--compute",
				"--cu",
				"0.25",
				"--suspend-timeout",
				"300",
				"--output",
				"json",
			),
		);
		updatePreview(root, id, { neon_id: created.branch.id });
		if (
			created.branch.name !== id ||
			created.branch.id === parent.id ||
			endpoints.some((e) => e.branch_id === created.branch.id)
		)
			fail("Unexpected new Neon branch.");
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
		preview = deployCheckout(root, redactor, {
			id,
			head,
			url,
			direct,
			pooled,
			recipients,
		});
		links = seedLinks(preview.seeded, url);
		writeCronSecret(root, id, preview.cronSecret);
		if (!(deadline(lease.expires_at) > Date.now())) fail("Preview expired during creation.");
		activatePreview(root, id, replace);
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
	if (replace) {
		try {
			qaDown(root, replace, true);
		} catch {
			console.error(`Removal of ${replace} pending. Automatic cleanup will retry.`);
		}
	}
	const cron = scheduledSends(root, id, preview.deployment, lease.run);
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

function scheduledSends(root: string, id: string, deployment: string, run?: string): string {
	const pid = drivePid(root);
	if (!run) return "Scheduled sends: off. No run assigned.";
	if (!pid || watchedRun(root) !== run)
		return `Scheduled sends: off, and the preview refuses writes, until you run, outside a seat: cd ${shellQuote(repoHome(root))} && bin/qa drive --run ${shellQuote(run)}`;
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
		const deployed = tool(
			redactor,
			"vercel",
			["deploy", "--yes", "--target", "preview", "--meta", "qaPreviewId=" + p.id, ...flags],
			{ cwd: checkout },
		);
		const deployment = deploymentUrl(deployed.stdout);
		if (!deployment) fail("vercel deploy printed no deployment URL.");
		updatePreview(root, p.id, { deployment });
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
	const watched = run ? readStop(run) : undefined;
	const snapshot = neonSnapshot(new Redactor());
	for (const r of open) {
		const stop = run && eligible(r, run) ? watched : undefined;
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
				`owner:${r.owner || "missing"}`,
				`expires:${r.expires_at || "missing"}`,
				`run:${r.run || "unassigned"}`,
				`branch:${resourceStatus(() => branchOf(r, snapshot))}`,
				`deployment:${resourceStatus(() => deploymentOf(r))}`,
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
			: !watched
				? `qa drive (pid ${pid}) is not watching a run folder: STOP-P0 is not enforced. Restart it with: bin/qa drive --run <run folder>`
				: `qa drive (pid ${pid}) watches ${run}: ${watched.raised ? `STOP-P0 raised ${inEastern(watched.since)}` : "no STOP-P0"}.`,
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

type Branch = NeonBranch & {
	project_id: string;
	parent_id: string;
	protected?: boolean;
	default?: boolean;
	primary?: boolean;
};
type Deployment = {
	id: string;
	url: string;
	projectId: string;
	target: string | null;
	meta?: { qaPreviewId?: string };
};
type Alias = { uid: string; alias: string; projectId: string; deploymentId: string };

function vercelApi<T>(path: string, method: "GET" | "DELETE" = "GET"): T | null {
	const args = ["api", path, "--method", method, "--include", "--raw", "--scope", VERCEL.orgId];
	if (method === "DELETE") args.push("--dangerously-skip-permissions");
	const result = spawnSync("vercel", args, {
		encoding: "utf8",
		timeout: 30000,
	});
	const response = result.stdout?.replaceAll("\r\n", "\n") ?? "";
	const status = /^HTTP(?:\/\S+)? (\d{3})\b/.exec(response)?.[1];
	if (status === "404") return null;
	if (result.status !== 0 || !status?.startsWith("2")) fail("Vercel resource request failed.");
	if (method === "DELETE") return null;
	try {
		const value = JSON.parse(response.slice(response.indexOf("\n\n") + 2));
		if (value && !value.error) return value;
	} catch {}
	fail("Invalid Vercel response.");
}

function deploymentOf(row: QaPreview) {
	if (row.deployment === null) return null;
	if (!/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(row.deployment)) fail("Invalid preview deployment.");
	const host = new URL(row.deployment).hostname;
	const d = vercelApi<Deployment>("/v13/deployments/" + host);
	if (
		d &&
		(!/^dpl_[a-zA-Z0-9]+$/.test(d.id) ||
			d.url !== host ||
			d.projectId !== VERCEL.projectId ||
			(d.target !== null && d.target !== "preview") ||
			d.meta?.qaPreviewId !== row.id)
	)
		fail("Unverified QA deployment.");
	return d;
}

function neonSnapshot(redactor: Redactor) {
	function once<T>(read: () => T) {
		let result: T | null | undefined;
		return () => {
			if (result === undefined) {
				result = null;
				result = read() ?? null;
			}
			if (result === null) fail("Neon lookup failed.");
			return result;
		};
	}
	return {
		branches: once(() => neonBranches(redactor) as Branch[]),
		endpoints: once(() => neonEndpoints(redactor)),
	};
}

function branchOf(row: QaPreview, snapshot: ReturnType<typeof neonSnapshot>) {
	if (
		!QA_ID.test(row.id) ||
		row.neon_branch !== row.id ||
		(row.neon_project !== undefined && row.neon_project !== NEON_PROJECT)
	)
		fail("Invalid QA branch record.");
	const branches = snapshot.branches();
	const matches = branches.filter((b) => b.name === row.id || b.id === row.neon_id);
	if (!matches.length) return null;
	const b = matches[0]!;
	if (
		matches.length !== 1 ||
		b.name !== row.id ||
		b.id !== row.neon_id ||
		typeof b.id !== "string" ||
		!/^br-[a-z0-9-]+$/.test(b.id) ||
		b.project_id !== NEON_PROJECT ||
		b.protected ||
		b.default ||
		b.primary
	)
		fail("Unverified QA branch.");
	const endpoints = snapshot.endpoints();
	const dev = devParent(endpoints, branches);
	const prod = endpoints.filter((e) => e.id.startsWith(PROD_ENDPOINT));
	if (
		typeof dev === "string" ||
		dev.name !== "development" ||
		dev.id === b.id ||
		b.parent_id !== dev.id ||
		prod.length !== 1 ||
		!branches.some((other) => other.id === prod[0]!.branch_id && ["main", "production"].includes(other.name)) ||
		endpoints.some((e) => e.project_id !== undefined && e.project_id !== NEON_PROJECT) ||
		prod[0]!.branch_id === b.id
	)
		fail("Cannot verify protected Neon branches.");
	return b;
}

function resourceStatus(lookup: () => unknown) {
	try {
		return lookup() ? "present" : "missing";
	} catch {
		return "unknown";
	}
}

export function qaSweep(root: string): number {
	let errors = 0;
	for (const row of readPreviews(root)) {
		if (row.status !== "removing" && !(deadline(row.expires_at) <= Date.now())) continue;
		try {
			qaDown(root, row.id);
		} catch {
			console.error(`Cleanup pending for ${row.id}. Will retry.`);
			errors++;
		}
	}
	return errors ? 1 : 0;
}

export function qaDown(root: string, id: string, quiet = false): number {
	if (!QA_ID.test(id)) fail(`${id} is not a QA preview id (qa-...). See bin/qa list.`);
	const redactor = new Redactor();
	const row = readPreviews(root).find((r) => r.id === id);
	if (!row) {
		console.log(`No QA preview ${id}. Nothing to remove.`);
		return 0;
	}
	if (row.status === "creating" && row.creator && row.creator !== process.pid && pidAlive(row.creator))
		fail("Preview creation in progress.");
	updatePreview(root, id, { status: "removing" });
	const removed: string[] = [];
	const secret = cronSecretPath(root, id);
	if (existsSync(secret)) removed.push("scheduled sends");
	rmSync(secret, { force: true });
	const branch = branchOf(row, neonSnapshot(redactor));
	if (row.deployment !== null) {
		const d = deploymentOf(row);
		const host = aliasHost(id);
		const alias = vercelApi<Alias>("/v4/aliases/" + host);
		if (alias) {
			if (
				!d ||
				alias.alias !== host ||
				alias.projectId !== VERCEL.projectId ||
				alias.deploymentId !== d.id ||
				typeof alias.uid !== "string" ||
				!/^[a-zA-Z0-9_-]+$/.test(alias.uid)
			)
				fail("Unverified QA alias.");
			vercelApi("/v2/aliases/" + alias.uid, "DELETE");
			removed.push("alias");
		}
		if (d) {
			vercelApi("/v13/deployments/" + d.id, "DELETE");
			removed.push("deployment");
		}
	}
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
	removePreview(root, id);
	if (!quiet) console.log(`Removed QA preview ${id}: ${removed.join(", ") || "its record"}.`);
	return 0;
}
