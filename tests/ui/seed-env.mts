import { assertLocalSettings } from "../support/test-settings.mts";
import { parseEnv } from "node:util";
import { createDatabase, closeDatabase, type Database } from "../../packages/db/src/client.ts";
import {
	createLoginRole,
	createSchema,
	dropRole,
	dropSchema,
	loginUrl,
	searchPath,
	testDatabaseUrl,
} from "../support/test-database.mts";
import { migrate } from "../../packages/db/src/schema/migrate.ts";
import { randomBytes, randomUUID } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fixturePath } from "./setup.mjs";

const ENV_FILE = fileURLToPath(new URL("../../apps/web/.env.local", import.meta.url));
export const SEEDS = [
	"people",
	"invitation",
	"meetings",
	"evry",
	"golden",
	"oversight",
	"pipeline",
	"launch-evry",
	"teams",
] as const;
export type SeedName = (typeof SEEDS)[number];
const SCHEMA = /^ui_[a-f0-9]{16}$/;
const ROLE = /^ui_[a-f0-9]{12}(_auth)?$/;

type Saved = {
	schema: string;
	role: string;
	authRole: string;
	password: string;
	origin: string;
	secret: string;
	mailKey: string;
	addressKey: string;
};

export type SeedEnvironment = Omit<Saved, "mailKey" | "addressKey"> & {
	mailKey: Buffer;
	addressKey: Buffer;
	fresh: boolean;
	admin: Database;
	runtime: Database;
	authDb: Database;
	loopback(name: SeedName, n: number): string;
	configureServerActions(): void;
	close(): Promise<void>;
};

function devStorage(): string[] {
	const names = ["AWS_BUCKET_NAME", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_ENDPOINT_URL_S3", "AWS_REGION"];
	const bucket = process.env.AWS_BUCKET_NAME;
	if (!bucket || bucket === "everyfield" || names.slice(0, 4).some((name) => !process.env[name])) return [];
	return names.filter((name) => process.env[name]).map((name) => `${name}=${process.env[name]}`);
}

export function configurePeopleBucket(port: number) {
	if (devStorage().length) return null;
	appendFileSync(
		ENV_FILE,
		[
			"AWS_BUCKET_NAME=people-ui",
			"AWS_ACCESS_KEY_ID=synthetic",
			"AWS_SECRET_ACCESS_KEY=synthetic",
			"AWS_REGION=auto",
			`AWS_ENDPOINT_URL_S3=http://127.0.0.1:${port}`,
			"",
		].join("\n"),
	);
	return port;
}

function readSaved(): Saved | null {
	if (!existsSync(ENV_FILE)) return null;
	const vars = Object.fromEntries(
		readFileSync(ENV_FILE, "utf8")
			.split("\n")
			.filter((line) => line.includes("="))
			.map((line) => line.split(/=(.*)/s).slice(0, 2) as [string, string]),
	);
	assertLocalSettings(vars);
	const schema = /search_path=([^,]+)/.exec(
		new URL(vars.IDENTITY_DATABASE_URL ?? "about:blank").searchParams.get("options") ?? "",
	)?.[1];
	if (!schema || !SCHEMA.test(schema) || !vars.IDENTITY_SECRET)
		throw Error(`${ENV_FILE} is not a tests/ui seed environment. Move it aside before seeding.`);
	const runtime = new URL(vars.IDENTITY_DATABASE_URL!);
	return {
		schema,
		role: runtime.username,
		authRole: new URL(vars.IDENTITY_AUTH_DATABASE_URL!).username,
		password: runtime.password,
		origin: vars.IDENTITY_ORIGIN!,
		secret: vars.IDENTITY_SECRET,
		mailKey: vars.IDENTITY_MAIL_KEY!,
		addressKey: vars.IDENTITY_ADDRESS_KEY!,
	};
}

export async function openSeedEnvironment(origin: string): Promise<SeedEnvironment> {
	if (!/^https?:\/\/[a-z0-9.-]+\.localhost(:\d+)?$/.test(origin)) throw Error("Give the local preview URL");
	const source = testDatabaseUrl();
	const saved = readSaved();
	if (saved && saved.origin !== origin)
		throw Error(`${ENV_FILE} seeds ${saved.origin}. Run a seed's down first, or seed that preview.`);
	const role = "ui_" + randomBytes(6).toString("hex");
	const env: Saved = saved ?? {
		schema: "ui_" + randomUUID().replaceAll("-", "").slice(0, 16),
		role,
		authRole: role + "_auth",
		password: randomBytes(24).toString("hex"),
		origin,
		secret: randomBytes(32).toString("hex"),
		mailKey: randomBytes(32).toString("hex"),
		addressKey: randomBytes(32).toString("hex"),
	};
	const url = (name: string) => loginUrl(source, name, env.password, env.schema).href;
	const settings = [
		`IDENTITY_DATABASE_URL=${url(env.role)}`,
		`IDENTITY_AUTH_DATABASE_URL=${url(env.authRole)}`,
		`IDENTITY_ORIGIN=${origin}`,
		`IDENTITY_SECRET=${env.secret}`,
		`IDENTITY_MAIL_KEY=${env.mailKey}`,
		`IDENTITY_ADDRESS_KEY=${env.addressKey}`,
		`IDENTITY_MAIL_FROM=security@example.test`,
		"EVRY_SCRIPTED_MODEL=1",
		"VERCEL=1",
		...devStorage(),
		"",
	];
	if (!saved) {
		writeFileSync(ENV_FILE, settings.join("\n"), { mode: 0o600 });
	}
	const admin = createDatabase({ connectionString: source.href, max: 4, options: searchPath(env.schema) });
	if (!saved) {
		await createSchema(admin, env.schema);
		await migrate(admin, env.schema);
		await createLoginRole(admin, env.role, env.password, ["runtime"]);
		await createLoginRole(admin, env.authRole, env.password, ["auth"]);
	}
	const runtime = createDatabase({ connectionString: url(env.role), max: 4 });
	const authDb = createDatabase({ connectionString: url(env.authRole), max: 4 });
	return {
		...env,
		mailKey: Buffer.from(env.mailKey, "hex"),
		addressKey: Buffer.from(env.addressKey, "hex"),
		fresh: !saved,
		admin,
		runtime,
		authDb,
		loopback: (name, n) => `127.0.${SEEDS.indexOf(name) + 1}.${n}`,
		configureServerActions() {
			Object.assign(process.env, parseEnv(settings.join("\n")));
		},
		async close() {
			await closeDatabase(runtime);
			await closeDatabase(authDb);
			await closeDatabase(admin);
		},
	};
}

export function writeFixture(name: SeedName, schema: string, data: Record<string, unknown>): string {
	const path = fixturePath(name);
	writeFileSync(path, JSON.stringify({ schema, ...data }, null, "\t"), { mode: 0o600 });
	return path;
}

const fixtureSchema = (name: SeedName): string | null =>
	existsSync(fixturePath(name))
		? ((JSON.parse(readFileSync(fixturePath(name), "utf8")) as { schema?: string }).schema ?? null)
		: null;

export async function dropSeed(name: SeedName): Promise<{ dropped: string | null; kept: string[] }> {
	rmSync(fixturePath(name), { force: true });
	const saved = readSaved();
	if (!saved) return { dropped: null, kept: [] };
	const kept = SEEDS.filter((other) => other !== name && fixtureSchema(other) === saved.schema);
	if (kept.length) return { dropped: null, kept };
	const admin = createDatabase({ connectionString: testDatabaseUrl().href, max: 1 });
	try {
		await dropSchema(admin, saved.schema);
		for (const r of [saved.role, saved.authRole]) if (ROLE.test(r)) await dropRole(admin, r);
	} finally {
		await closeDatabase(admin);
	}
	rmSync(ENV_FILE, { force: true });
	return { dropped: saved.schema, kept: [] };
}
