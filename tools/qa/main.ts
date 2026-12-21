import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { drive } from "./cron-driver.ts";
import { parseTestRecipients, qaDown, qaJohnsons, qaList, qaUp } from "./qa.ts";
import { hookNotice } from "./stop.ts";
import { fail, QaError, watchedRun } from "./store.ts";

const HELP = `Local QA (docs/runbooks/qa-preview.md)
  qa campaign qa-YYYY-MM-DD-name    run read, write and fresh until Ctrl-C
  qa local-flag <persona> <flag> on|off|clear    change one account in this campaign checkout
  qa local-johnsons contacted|attempted|admin|none    switch GST-04 in this campaign checkout
  qa recover qa-YYYY-MM-DD-name     clean up an abandoned local campaign

Legacy QA previews for Nora (docs/runbooks/qa-preview.md). Run on Sebastian's Mac with neonctl and vercel logged in.
  qa up <branch> [--test-recipients a@x,b@x]
                   Neon branch off development, migrate, seed, Vercel preview of the branch head; prints the id and URL.
                   --test-recipients: full addresses that get real mail on this one deployment (EMAIL_TEST_RECIPIENTS);
                   the first is Ana Lee's address in both test churches
                   Never starts a driver: it says whether qa drive is running, else the command to start it
  qa drive [--run <run folder>]
                   scheduled sends: calls /api/cron/jobs once a minute for every open preview, until Ctrl-C or SIGTERM.
                   Jonah starts it in a terminal outside any seat (a seat's processes end with its turn);
                   seats never start it. One per repository; previews that qa up adds join without a restart.
                   --run: while <run folder>/STOP-P0.md exists, every preview no STOP-P0-EXEMPT-*.md there names
                   refuses writes (pushed within 15 seconds); removing the file lifts the stop.
                   With or without --run, drive sends each preview a heartbeat at least every 30 seconds;
                   a QA preview that has not heard one for 2 minutes refuses writes until drive runs again
  qa list          open QA previews: id, branch, URL, Neon branch, age, head, last heartbeat (ET),
                   writes stopped|exempt|open|refused (drive silent), and whether qa drive watches a run folder
  qa stop-hook [--run <run folder>]
                   a seat session's PreToolUse hook: while STOP-P0.md exists in the run folder (default: the one
                   qa drive watches), adds a notice naming it and any exempt previews; otherwise prints nothing
  qa johnsons <id> contacted|attempted|admin|none
                   Hope Fellowship (QA) only: record Ana Rivera's call with Beth Johnson as that outcome, or remove it.
                   Refused while STOP-P0 applies to the preview
  qa down <id>     remove the cron secret (qa drive stops calling it within a minute), the alias, the deployment and the
                   Neon branch; a second run does nothing and succeeds`;

const usage = (args: string[], why = "") => {
	console.error(`${why || `Unknown command: qa ${args.filter(Boolean).join(" ")}`}\n\n${HELP}`);
	return 2;
};

const runFlag = (args: string[]): string | undefined | null => {
	if (!args.length) return undefined;
	const [flag, ...value] = args[0]!.split("=");
	if (flag !== "--run" || args.length !== (value.length ? 1 : 2)) return null;
	return (value.length ? value.join("=") : args[1]) || null;
};

function stopHook(args: string[]): number {
	const given = runFlag(args);
	if (given === null) return usage(["stop-hook", ...args]);
	const top = spawnSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" });
	const run = given ?? (top.status === 0 ? watchedRun(top.stdout.trim()) : undefined);
	let event = "PreToolUse";
	if (!process.stdin.isTTY)
		try {
			const input: unknown = JSON.parse(readFileSync(0, "utf8") || "{}");
			if (input && typeof input === "object" && "hook_event_name" in input && typeof input.hook_event_name === "string")
				event = input.hook_event_name;
		} catch {}
	const notice = hookNotice(run, event);
	if (notice) console.log(notice);
	return 0;
}

async function main(args: string[]): Promise<number> {
	const [sub, arg, ...rest] = args;
	if (!sub || sub === "help" || sub === "--help") {
		console.log(HELP);
		return 0;
	}
	if (sub === "stop-hook") return stopHook(args.slice(1));
	if (sub === "local-johnsons" || sub === "local-flag") {
		if (!arg || rest.length !== (sub === "local-flag" ? 2 : 0)) return usage([sub]);
		const { repoAt } = await import("../app/state.ts");
		console.log((await import("../app/local.ts")).localFixture(repoAt(process.cwd()), sub, [arg, ...rest]));
		return 0;
	}
	if (sub === "campaign" || sub === "recover") {
		if (!arg || rest.length) return usage([sub]);
		await (await import("./campaign.ts")).campaign(arg, sub === "recover");
		return 0;
	}
	let recipients: string[] = [];
	if (sub === "up" && rest.length) {
		const [flag, ...value] = rest[0]!.split("=");
		const raw = value.length ? value.join("=") : rest[1];
		if (flag !== "--test-recipients" || rest.length !== (value.length ? 1 : 2)) return usage(args);
		const parsed = parseTestRecipients(raw ?? "");
		if (typeof parsed === "string") return usage(args, `qa up refused before creating anything. ${parsed}`);
		recipients = parsed;
	}
	const top = spawnSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" });
	if (top.status !== 0) fail("qa must run inside the everyfield repository.");
	const root = top.stdout.trim();
	if (sub === "up" && arg && !arg.startsWith("-")) return qaUp(root, arg, recipients);
	if (sub === "johnsons" && arg && rest.length === 1) return qaJohnsons(root, arg, rest[0]!);
	if (!rest.length) {
		if (sub === "down" && arg) return qaDown(root, arg);
		if (sub === "list" && !arg) return qaList(root);
		if (sub === "drive" && !arg) return drive(root);
	}
	if (sub === "drive") {
		const run = runFlag(args.slice(1));
		if (run) return drive(root, run);
	}
	return usage(args);
}

try {
	process.exitCode = await main(process.argv.slice(2));
} catch (error) {
	if (!(error instanceof QaError)) throw error;
	console.error(`qa: ${error.message}`);
	process.exitCode = 1;
}
