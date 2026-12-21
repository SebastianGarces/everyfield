import "../../support/check-local.mts";
import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { assertDevelopmentDatabase, developmentHosts } from "../../../packages/db/src/development.ts";

const KEYS = [
	"NODE_ENV",
	"CI",
	"EARLY_ACCESS_TEST_DATABASE",
	"EVERYFIELD_DISPOSABLE_DATABASE",
	"DATABASE_URL",
	"DATABASE_URL_UNPOOLED",
] as const;
const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
afterEach(() => {
	for (const k of KEYS)
		if (saved[k] === undefined) delete process.env[k];
		else process.env[k] = saved[k];
});
function env(values: Partial<Record<(typeof KEYS)[number], string>>) {
	for (const k of KEYS) delete process.env[k];
	Object.assign(process.env, values);
}

const [direct, pooled] = [...developmentHosts];
const url = (host: string, path = "/neondb") => `postgresql://user:secret-pw@${host}${path}?sslmode=require`;
const DISPOSABLE = { EVERYFIELD_DISPOSABLE_DATABASE: "1" };
const OLD_PAIR = { CI: "true", EARLY_ACCESS_TEST_DATABASE: "1" };

test("INV-dev-database: the guard accepts the pooled and direct development endpoints", () => {
	env({});
	assert.ok(direct && !direct.includes("-pooler") && pooled?.includes("-pooler"));
	for (const host of [direct!, pooled!]) assert.equal(assertDevelopmentDatabase(url(host)).hostname, host);
	assert.equal(assertDevelopmentDatabase(new URL(url(direct!))).hostname, direct);
});

test("INV-dev-database: the guard accepts a localhost database only with EVERYFIELD_DISPOSABLE_DATABASE=1", () => {
	const hosts = ["localhost", "127.0.0.1"];
	env(DISPOSABLE);
	for (const host of hosts)
		assert.equal(assertDevelopmentDatabase(url(`${host}:5432`, "/everyfield_ci")).hostname, host);
	for (const partial of [
		{},
		...["", "0", "true", "01", " 1"].map((value) => ({ EVERYFIELD_DISPOSABLE_DATABASE: value })),
		{ CI: "true" },
		{ EARLY_ACCESS_TEST_DATABASE: "1" },
		OLD_PAIR,
	]) {
		env(partial);
		for (const host of hosts) assert.throws(() => assertDevelopmentDatabase(url(`${host}:5432`, "/everyfield_ci")));
	}
});

test("INV-dev-database: the guard refuses production, other hosts and bad URLs without echoing them", () => {
	env(DISPOSABLE);
	for (const raw of [
		url("ep-gentle-dust-b8tvq4ha.c-14.us-east-1.aws.neon.tech"),
		url("ep-gentle-dust-b8tvq4ha-pooler.c-14.us-east-1.aws.neon.tech"),
		url("db.example.org"),
		url(`${direct}.example.org`),
		"not a url",
		"",
		undefined,
	])
		assert.throws(
			() => assertDevelopmentDatabase(raw),
			(e: Error) => !e.message.includes("secret-pw") && !e.message.includes("example") && !e.message.includes("ep-"),
		);
});

test("INV-dev-database: the guard refuses every host under NODE_ENV=production", () => {
	env({ ...DISPOSABLE, NODE_ENV: "production" });
	for (const host of [direct!, pooled!, "localhost"]) assert.throws(() => assertDevelopmentDatabase(url(host)));
});

test("INV-dev-database: the tests/ui seeds' guard takes CI's everyfield_ci only with the disposable flag", async () => {
	const { testDatabaseUrl } = await import("../../support/test-database.mts");
	const at = (value: string) => {
		process.env.DATABASE_URL = value;
		return () => testDatabaseUrl();
	};
	env(DISPOSABLE);
	for (const host of ["localhost:5432", "127.0.0.1:5432"])
		assert.equal(at(`postgres://ci:ci@${host}/everyfield_ci`)().pathname, "/everyfield_ci");
	assert.throws(at(url(direct!)), /DATABASE_URL/);
	assert.throws(at("postgres://ci:ci@localhost:5432/other_db"));
	assert.throws(at("postgres://ci:ci@db.example.org:5432/everyfield_ci"));
	env({});
	assert.throws(at("postgres://ci:ci@localhost:5432/everyfield_ci"));
	env({ ...DISPOSABLE, NODE_ENV: "production" });
	assert.throws(at("postgres://ci:ci@localhost:5432/everyfield_ci"));
});

test("INV-dev-database: the development reset refuses a disposable localhost database, which the guard accepts", () => {
	for (const host of ["localhost", "127.0.0.1"]) {
		const raw = `postgresql://made-up-user:made-up-secret@${host}:1/made_up_database`;
		const run = spawnSync(
			process.execPath,
			[
				"--conditions=react-server",
				fileURLToPath(new URL("../../../packages/db/scripts/reset-dev.ts", import.meta.url)),
			],
			{ env: { PATH: process.env.PATH, ...DISPOSABLE, DATABASE_URL: raw }, encoding: "utf8", timeout: 60_000 },
		);
		const printed = run.stdout + run.stderr;
		assert.equal(run.status, 1, printed);
		assert.match(run.stderr, /^Reset refused\./);
		assert.doesNotMatch(printed, /Development reset failed/);
		for (const part of ["made-up-user", "made-up-secret", "made_up_database", host])
			assert.equal(printed.includes(part), false, part);
	}
});

const settings = ["DATABASE_URL", "DATABASE_URL_UNPOOLED", "IDENTITY_DATABASE_URL", "IDENTITY_AUTH_DATABASE_URL"];
const local = "postgres://127.0.0.1/everyfield_ci";
const fixture = { ...DISPOSABLE, ...Object.fromEntries(settings.map((key) => [key, local])) };

test("INV-test-database: a remote setting cannot hide behind a local one or redirect a local connection", async () => {
	const { disposableUrl } = await import("../../support/test-settings.mts");
	assert.equal(disposableUrl(fixture).hostname, "127.0.0.1");
	for (const key of settings)
		for (const value of [url(direct!), "postgres://remote.example/db", local + "?host=remote.example", "invalid"])
			assert.throws(
				() => disposableUrl({ ...fixture, [key]: value }),
				(error: Error) => error.message.includes(key) && !/secret-pw|example|ep-|invalid/.test(error.message),
			);
});

test("INV-test-database: direct Node tests refuse remote settings before fixtures or socket connections", () => {
	const spy = `import { Socket } from "node:net";
		Socket.prototype.connect = () => {
			console.error("socket attempted");
			process.exit(77);
		};`;
	for (const [file, flags] of [
		["tests/workflow/evry-evals-coverage.test.mjs", []],
		["tests/integration/identity/mail-settings-refused.test.mts", ["--conditions=react-server"]],
	] as const) {
		for (const key of settings) {
			const run = spawnSync(
				process.execPath,
				["--import", "data:text/javascript," + encodeURIComponent(spy), ...flags, "--test", file],
				{
					cwd: new URL("../../../", import.meta.url),
					env: { PATH: process.env.PATH, ...fixture, [key]: url("remote.invalid") },
					encoding: "utf8",
				},
			);
			const printed = run.stdout + run.stderr;
			assert.equal(run.status, 1, file);
			assert.ok(printed.includes(`Refused ${key}.`), file);
			assert.doesNotMatch(printed, /socket attempted|remote\.invalid|secret-pw/);
		}
	}
});
