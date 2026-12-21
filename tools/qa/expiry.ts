import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fail, repoHome } from "./store.ts";

// The shared registry and the CLI logins belong to this Mac user. Use the
// permanent checkout so deleting a task worktree cannot disable cleanup.
export function ensureSweep(root: string) {
	const home = repoHome(root);
	const command = join(home, "bin/qa");
	if (!existsSync(command)) fail("Missing bin/qa in the home checkout.");
	const label = "com.everyfield.qa-expiry." + createHash("sha256").update(home).digest("hex").slice(0, 16);
	const domain = "gui/" + process.getuid!();
	const agents = join(homedir(), "Library", "LaunchAgents");
	const file = join(agents, label + ".plist");
	const xml = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
	const launch = (...args: string[]) => spawnSync("launchctl", args).status === 0;
	if (existsSync(file) && launch("print", domain + "/" + label)) return;
	mkdirSync(agents, { recursive: true });
	writeFileSync(
		file,
		`<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>Label</key><string>${label}</string>
<key>WorkingDirectory</key><string>${xml(home)}</string>
<key>ProgramArguments</key><array><string>${xml(command)}</string><string>sweep</string></array>
<key>EnvironmentVariables</key><dict><key>PATH</key><string>${xml(process.env.PATH ?? "")}</string></dict>
<key>StartInterval</key><integer>60</integer>
<key>RunAtLoad</key><true/>
</dict></plist>\n`,
		{ mode: 0o600 },
	);
	if (!launch("bootstrap", domain, file) && !launch("print", domain + "/" + label))
		fail("Could not schedule automatic QA expiry.");
}
