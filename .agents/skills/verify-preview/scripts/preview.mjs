#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { wrapSetupCommands } from "../../../../scripts/setup-step.mjs";
import { composePreviewEnv } from "./preview-env.mjs";
import { ensurePreviewSlot } from "./preview-slots.mjs";

import { parseEnv } from "node:util";
import { assertLocalSettings, disposableUrl } from "../../../../tests/support/test-settings.mts";

assertLocalSettings();
const project = resolve(process.argv[2] ?? ".");
const seedFile = join(project, "apps/web/.env.local");
const seed = existsSync(seedFile) ? parseEnv(readFileSync(seedFile, "utf8")) : {};
assertLocalSettings(seed);
const source = disposableUrl();
const env = { ...seed, DATABASE_URL: source.href, DATABASE_URL_UNPOOLED: source.href };
const common = execFileSync("git", ["-C", project, "rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim();
const mode = "production";

const nvm = join(homedir(), ".nvm/versions/node");
const node24 = Number(process.versions.node.split(".")[0]) >= 24 ? process.execPath
  : existsSync(nvm) && readdirSync(nvm).filter((v) => /^v2[4-9]\./.test(v)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((v) => join(nvm, v, "bin/node")).pop();
if (!node24) throw new Error("Node 24+ is required for portless previews.");
const next = [node24, "apps/web/node_modules/next/dist/bin/next"];
const base = {
  install: ["corepack", "pnpm", "install", "--frozen-lockfile"],
  dev: [...next, "dev", "apps/web", "--hostname", "127.0.0.1"],
  build: [...next, "build", "apps/web"],
  start: [...next, "start", "apps/web", "--hostname", "127.0.0.1"],
  timeoutSeconds: 300,
};
const timed = wrapSetupCommands(base, { source: "verify-preview", records: process.env.EVF_SETUP_STEPS_DIR ?? join(common, "evf-setup-steps"), node: node24 });
const composed = { ...timed, env: composePreviewEnv(env, { NEXT_TELEMETRY_DISABLED: "1", CI: "true", PATH: `${dirname(node24)}:${process.env.PATH}` }) };
mkdirSync(join(common, "evf-evidence"), { recursive: true });
const config = join(common, "evf-evidence", `verify-preview-${basename(project)}.json`);
writeFileSync(config, JSON.stringify(composed, null, 2), { mode: 0o600 });
chmodSync(config, 0o600);

await ensurePreviewSlot({ project });
const up = JSON.parse(execFileSync("portless", ["preview", "up", "--project", project, "--mode", mode, "--config", config, "--json"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], env: { ...process.env, PATH: `${dirname(node24)}:${process.env.PATH}` } }));
execFileSync("portless", ["preview", "renew", up.id, "--ttl", "7200"], { stdio: "ignore" });
console.log(JSON.stringify({ id: up.id, url: up.url, head: up.head, mode: up.mode, state: up.state, project }, null, 2));
