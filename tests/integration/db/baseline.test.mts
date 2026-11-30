import { testDatabase } from "../../support/test-database.mts";
import { seeds } from "../../support/fixture.mts";
import { sql as querySql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import test, { before, after, mock } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { copyFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { generateDrizzleJson, generateMigration } from "../../../packages/db/node_modules/drizzle-kit/api.mjs";
import { verifySchemaDrift, verifySnapshotBaseline } from "../../../packages/db/src/schema/drift.ts";
import * as declarations from "../../../packages/db/src/schema/tables.ts";
import { pgTable, integer, text } from "../../../packages/db/src/columns.ts";
import { assertCurrentCatalog } from "../../../packages/db/src/schema/catalog.ts";
import {
	migrate,
	adoptMigrationHistory,
	migrationArtifact,
	backfill,
	type Backfill,
} from "../../../packages/db/src/schema/migrate.ts";
import { pdf } from "../platform/fixtures.mjs";
import { commitmentValidator, validateCommitment } from "../../../packages/db/src/schema/validate-file.ts";
import { auth_user, auth_account, auth_session, auth_verification } from "../../../packages/db/src/schema/tables.ts";
import { authStorage } from "../../../packages/db/src/schema/auth-storage.ts";
import { canonicalTimeZone } from "../../../packages/db/src/schema/time.ts";
import {
	putPrivateObject,
	readAuthorizedObject,
	createAuthorizedDownload,
	deleteUnreferencedObject,
	privateStorageFrom,
	S3Client,
	toUploadKey,
	type PrivateStorage,
	type ResourceAuthorizer,
} from "../../../packages/db/src/schema/storage.ts";
import type { Database } from "../../support/test-database.mts";
const require = createRequire(new URL("../../../packages/db/package.json", import.meta.url));

const appRequire = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const database = await testDatabase({
	prefix: "wp004_test",
	roles: { runtime: ["runtime"], auth: ["auth"] },
	migrate: false,
	max: 3,
});
const { admin, schema } = database;
const { runtime, auth: authDb } = database.pools;
const p = randomUUID(),
	q = randomUUID(),
	a = randomUUID(),
	b = randomUUID();
const hash = "a".repeat(64);
const firstRow = <Row,>(result: { rows: Row[] }) => {
	const [row] = result.rows;
	if (!row) throw Error("the query returned no row");
	return row;
};
const textOf = (value: unknown) => {
	assert.ok(typeof value === "string", `expected text, got ${JSON.stringify(value)}`);
	return value;
};
const pgCode = (error: unknown) =>
	error instanceof Error && error.cause instanceof Error && "code" in error.cause ? error.cause.code : undefined;
type Sent = { constructor: { name: string }; input: { Key?: string; Body?: Uint8Array } };
class FakeClient extends S3Client {
	answer: (command: Sent) => Promise<unknown>;
	constructor(answer: (command: Sent) => Promise<unknown>) {
		super({
			region: "auto",
			endpoint: "https://storage.example.test",
			forcePathStyle: true,
			credentials: { accessKeyId: "synthetic", secretAccessKey: "synthetic-only" },
		});
		this.answer = answer;
	}
	override send(command: Sent) {
		return this.answer(command);
	}
}
const storageOf = (bucket: string, answer: (command: Sent) => Promise<unknown>): PrivateStorage => ({
	bucket,
	client: new FakeClient(answer),
});
async function rejected(sql: string, params: readonly unknown[] = [], code = "23514", db: Database = admin) {
	await assert.rejects(db.execute(statement(sql, params)), (e) => pgCode(e) === code);
}
async function account(id: string) {
	await seeds(admin).actor(null, "owner", { id, account: { registration_kind: "planter" } });
}
async function plant(id: string) {
	await seeds(admin).plant({ id, name: "Synthetic Plant" });
}
async function person(owner: string, id = randomUUID()) {
	await admin.execute(
		querySql`INSERT INTO person(id,tenant_id,plant_id,display_name,created_at,stage,adult_classification,state,commitment_state,pipeline_position,source) VALUES(${querySql.param(id)},${querySql.param(owner)},${querySql.param(owner)},'Synthetic Person',now(),'prospect','adult','live','unknown',0,'other')`,
	);
	return id;
}
async function doc(owner: string, id = randomUUID()) {
	await admin.execute(
		querySql`INSERT INTO document(id,tenant_id,kind,title) VALUES(${querySql.param(id)},${querySql.param(owner)},'native','Synthetic')`,
	);
	return id;
}
const authorizer: ResourceAuthorizer = async (tx, file) => {
	const r = await tx.execute(
		querySql`SELECT 1 FROM seat WHERE account_id=${querySql.param(a)} AND plant_id=${querySql.param(file.tenant_id)} AND ended_at IS NULL AND role IN ('owner','admin') FOR SHARE`,
	);
	return r.rowCount === 1 ? { kind: "account", actorId: a } : null;
};
before(async () => {
	assert.deepEqual(
		await migrate(admin, schema),
		(await migrationArtifact()).map((m) => m.name),
	);
	assert.deepEqual(await migrate(admin, schema), []);
	await account(a);
	await account(b);
	await plant(p);
	await plant(q);
	await admin.execute(
		querySql`INSERT INTO seat(account_id,plant_id,role,accepted_at) VALUES(${querySql.param(a)},${querySql.param(p)},'owner',now())`,
	);
});
after(database.close);

test("BUG-96eb2fd80: a valid PDF passes when the parse worker starts late; a parse past its limit still fails", async () => {
	const parser = pathToFileURL(require.resolve("pdfjs-dist/legacy/build/pdf.mjs")).href;
	const gate = "bug176-" + randomUUID();
	const slowStart = `const c = new BroadcastChannel(${JSON.stringify(gate)}); c.postMessage("loading");
await new Promise((r) => (c.onmessage = (e) => e.data === "go" && (c.close(), r())));
export * from ${JSON.stringify(parser)};`;
	const channel = new BroadcastChannel(gate);
	channel.onmessage = (e) => {
		if (e.data !== "loading") return;
		mock.timers.tick(3500);
		channel.postMessage("go");
	};
	mock.timers.enable({ apis: ["setTimeout"] });
	try {
		await commitmentValidator("data:text/javascript," + encodeURIComponent(slowStart)).validate(
			pdf(),
			"application/pdf",
		);
	} finally {
		mock.timers.reset();
		channel.close();
	}
	const endless = `export const getDocument = () => ({ promise: new Promise(() => {}), destroy: async () => {} });`;
	await assert.rejects(
		commitmentValidator("data:text/javascript," + encodeURIComponent(endless), 200).validate(pdf(), "application/pdf"),
		/invalid_file/,
	);
	await validateCommitment(pdf(), "application/pdf");
});

test("INV-storage: only a Vercel production deployment may use the production bucket", () => {
	const keys = {
		AWS_ACCESS_KEY_ID: "synthetic",
		AWS_SECRET_ACCESS_KEY: "synthetic",
		AWS_ENDPOINT_URL_S3: "https://storage.example.test",
	};
	const bucket = (env: Record<string, string | undefined>) => privateStorageFrom({ ...keys, ...env })?.bucket ?? null;
	for (const env of [{}, { NODE_ENV: "production" }, { VERCEL_ENV: "preview" }])
		assert.throws(() => bucket({ ...env, AWS_BUCKET_NAME: "everyfield" }), /production only/);
	assert.throws(
		() => privateStorageFrom({ AWS_BUCKET_NAME: "everyfield", AWS_ENDPOINT_URL_S3: "" }),
		/production only/,
	);
	assert.equal(bucket({ AWS_BUCKET_NAME: "everyfield", VERCEL_ENV: "production" }), "everyfield");
	assert.equal(bucket({ AWS_BUCKET_NAME: "everyfield-dev" }), "everyfield-dev");
	assert.equal(bucket({}), null);
});

test("BUG-PR112: a Kit column-drop migration passes the drift gate on fresh and upgraded databases", async () => {
	const directory = await mkdtemp(tmpdir() + "/evf-drop-column-");
	const migrations = pathToFileURL(directory + "/");
	const fresh = "drop_fresh_" + randomUUID().replaceAll("-", "");
	const upgraded = "drop_upgrade_" + randomUUID().replaceAll("-", "");
	const before = {
		...declarations,
		drop_probe: pgTable("drop_probe", {
			id: integer("id").notNull(),
			obsolete: text("obsolete"),
			kept: text("kept"),
		}),
	};
	const after = {
		...declarations,
		drop_probe: pgTable("drop_probe", { id: integer("id").notNull(), kept: text("kept") }),
	};
	try {
		const frozen = (await migrationArtifact()).map(({ name }) => name);
		const createName = "99990101000000_drop_probe.sql";
		const dropName = "99990101000001_drop_column.sql";
		for (const name of frozen)
			await copyFile(new URL("../../../packages/db/migrations/" + name, import.meta.url), new URL(name, migrations));
		const create = await generateMigration(generateDrizzleJson(declarations), generateDrizzleJson(before));
		const drop = await generateMigration(generateDrizzleJson(before), generateDrizzleJson(after));
		assert.deepEqual(drop, ['ALTER TABLE "drop_probe" DROP COLUMN "obsolete";']);
		await writeFile(new URL(createName, migrations), create.join(";\n"));
		await database.createSchema(upgraded);
		assert.deepEqual(await migrate(admin, upgraded, migrations), [...frozen, createName]);
		await admin.execute(
			querySql`INSERT INTO ${querySql.identifier(upgraded)}.drop_probe VALUES (1, 'remove', 'preserve')`,
		);
		await writeFile(new URL(dropName, migrations), drop.join(";\n"));
		assert.deepEqual(await migrate(admin, upgraded, migrations), [dropName]);
		await database.createSchema(fresh);
		assert.deepEqual(await migrate(admin, fresh, migrations), [...frozen, createName, dropName]);
		const retained = await admin.execute(querySql`SELECT * FROM ${querySql.identifier(upgraded)}.drop_probe`);
		assert.deepEqual(retained.rows, [{ id: 1, kept: "preserve" }]);
		for (const name of [fresh, upgraded]) {
			const live = await admin.execute(
				querySql`SELECT a.attname AS name, a.attnum AS position FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname=${name} AND c.relname='drop_probe' AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attnum`,
			);
			assert.deepEqual(live.rows, [
				{ name: "id", position: 1 },
				{ name: "kept", position: 3 },
			]);
			await verifySchemaDrift(admin, name, after);
		}
		await assert.rejects(
			verifySchemaDrift(admin, fresh, {
				...declarations,
				drop_probe: pgTable("drop_probe", { kept: text("kept"), id: integer("id").notNull() }),
			}),
			/Schema drift in columns/,
		);
	} finally {
		for (const name of [fresh, upgraded])
			await admin.execute(querySql`DROP SCHEMA IF EXISTS ${querySql.identifier(name)} CASCADE`);
		await rm(directory, { recursive: true, force: true });
	}
});

test("INV-schema: full ordered migrations match the current catalog and reject actual schema drift", async () => {
	const catalog = JSON.parse(readFileSync(new URL("../../../docs/schema/target.json", import.meta.url), "utf8"));
	await assertCurrentCatalog(admin, schema, catalog);
	await verifySnapshotBaseline();
	await verifySchemaDrift(admin, schema);
	const drift_probe = pgTable("drift_probe", { id: integer("id").notNull() });
	await assert.rejects(verifySchemaDrift(admin, schema, { ...declarations, drift_probe }), /Schema drift in columns/);
	await admin.execute(querySql`ALTER TABLE schema_migration ADD CONSTRAINT drift_check CHECK(length(name)>0)`);
	try {
		await assert.rejects(verifySchemaDrift(admin, schema), /Schema drift in constraints/);
	} finally {
		await admin.execute(querySql`ALTER TABLE schema_migration DROP CONSTRAINT drift_check`);
	}

	await admin.execute(querySql`ALTER TABLE affiliation RENAME COLUMN consent_revision TO consent_revision_drift`);
	await assert.rejects(assertCurrentCatalog(admin, schema, catalog), /Migrated columns\/types\/nullability differ/);
	await admin.execute(querySql`ALTER TABLE affiliation RENAME COLUMN consent_revision_drift TO consent_revision`);
	await admin.execute(querySql`ALTER TABLE affiliation ALTER COLUMN consent_revision DROP NOT NULL`);
	await assert.rejects(assertCurrentCatalog(admin, schema, catalog), /Migrated columns\/types\/nullability differ/);
	await admin.execute(querySql`ALTER TABLE affiliation ALTER COLUMN consent_revision SET NOT NULL`);
	await assertCurrentCatalog(admin, schema, catalog);

	const ledger = await admin.execute(querySql`SELECT name FROM schema_migration ORDER BY name`);
	assert.deepEqual(
		ledger.rows,
		(await migrationArtifact()).map((m) => ({ name: m.name })),
	);
	assert.equal(firstRow(await admin.execute(querySql`SELECT count(*)::int AS n FROM early_access_request`)).n, 0);
});
test("INV-migration: two branches' migrations apply by name in either merge order; an edited applied one fails", async () => {
	const directory = await mkdtemp(tmpdir() + "/evf-merge-order-");
	const migrations = pathToFileURL(directory + "/");
	const main = (await migrationArtifact()).map(({ name }) => name);
	for (const name of main)
		await copyFile(new URL("../../../packages/db/migrations/" + name, import.meta.url), new URL(name, migrations));
	const a = { name: "20261022150000_branch_a.sql", sql: "CREATE TABLE branch_a_probe(id integer NOT NULL)" };
	const b = { name: "20261022160000_branch_b.sql", sql: "CREATE TABLE branch_b_probe(id integer NOT NULL)" };
	const schemas: string[] = [];
	const schema = async () => {
		const name = "merge_order_" + randomUUID().replaceAll("-", "");
		schemas.push(name);
		await database.createSchema(name);
		return name;
	};
	const tables = async (name: string) =>
		firstRow(
			await admin.execute(
				querySql`SELECT to_regclass(${name + ".branch_a_probe"}) IS NOT NULL AS a, to_regclass(${name + ".branch_b_probe"}) IS NOT NULL AS b`,
			),
		);
	try {
		const orders: Array<[typeof a, typeof b]> = [
			[a, b],
			[b, a],
		];
		for (const [first, second] of orders) {
			const upgraded = await schema();
			await writeFile(new URL(first.name, migrations), first.sql);
			assert.deepEqual(await migrate(admin, upgraded, migrations), [...main, first.name].sort());
			await writeFile(new URL(second.name, migrations), second.sql);
			assert.deepEqual(await migrate(admin, upgraded, migrations), [second.name]);
			assert.deepEqual(await migrate(admin, upgraded, migrations), []);
			assert.deepEqual(await tables(upgraded), { a: true, b: true });
			for (const file of [a, b]) await rm(new URL(file.name, migrations));
		}
		for (const file of [a, b]) await writeFile(new URL(file.name, migrations), file.sql);
		const fresh = await schema();
		assert.deepEqual(await migrate(admin, fresh, migrations), [...main, a.name, b.name].sort());
		await writeFile(new URL(a.name, migrations), a.sql + ";\nSELECT 1");
		await assert.rejects(migrate(admin, fresh, migrations), /migration_checksum_conflict/);
	} finally {
		for (const name of schemas)
			await admin.execute(querySql`DROP SCHEMA IF EXISTS ${querySql.identifier(name)} CASCADE`);
		await rm(directory, { recursive: true, force: true });
	}
});
test("INV-migration: preserves applied 0001 bytes and ledger; retries and failed batches roll back", async () => {
	const other = "wp004_test_" + randomUUID().replaceAll("-", "");
	await database.createSchema(other);
	const pool = database.connect("admin", { schema: other, max: 2 });
	try {
		await pool.execute(
			querySql.raw(
				readFileSync(new URL("../../../packages/db/migrations/0001_early_access.sql", import.meta.url), "utf8"),
			),
		);
		await pool.execute(
			querySql`CREATE TABLE schema_migration(name text PRIMARY KEY,applied_at timestamptz NOT NULL DEFAULT now());INSERT INTO schema_migration VALUES('0001_early_access.sql','2026-10-01Z')`,
		);
		await pool.execute(
			querySql`INSERT INTO early_access_request(kind,email,data,mail_payload) VALUES('planter','preserved@example.test','{}','{}')`,
		);
		await assert.rejects(migrate(pool, other), /migration_provenance_unverified/);
		const approved = Object.fromEntries(
			(await migrationArtifact()).filter((r) => r.name === "0001_early_access.sql").map((r) => [r.name, r.sha256]),
		);
		assert.deepEqual(await adoptMigrationHistory(pool, other, approved), [
			{ name: "0001_early_access.sql", provenance: "adopted" },
		]);
		await pool.execute(querySql`CREATE TABLE file_object(id uuid)`);
		await assert.rejects(migrate(pool, other), (e) => pgCode(e) === "42P07");
		assert.deepEqual((await pool.execute(querySql`SELECT name FROM schema_migration`)).rows, [
			{ name: "0001_early_access.sql" },
		]);
		assert.equal(firstRow(await pool.execute(querySql`SELECT to_regclass('tenant') AS t`)).t, null);
		await pool.execute(querySql`DROP TABLE file_object`);
		assert.deepEqual(
			await migrate(pool, other),
			(await migrationArtifact()).filter((m) => m.name !== "0001_early_access.sql").map((m) => m.name),
		);
		assert.equal(
			firstRow(await pool.execute(querySql`SELECT email FROM early_access_request`)).email,
			"preserved@example.test",
		);
		const appliedAt = firstRow(
			await pool.execute(
				querySql`SELECT applied_at FROM schema_migration WHERE name=${querySql.param("0001_early_access.sql")}`,
			),
		).applied_at;
		assert.equal(new Date(textOf(appliedAt)).toISOString(), "2026-10-01T00:00:00.000Z");
		assert.deepEqual(await Promise.all([migrate(pool, other), migrate(pool, other)]), [[], []]);
	} finally {
		await admin.execute(querySql.raw(`DROP SCHEMA ${other} CASCADE`));
	}
});
test("INV-backfill (C102): db:migrate's backfills run once each; a failure records nothing and the next run completes", async () => {
	await admin.execute(querySql`CREATE TABLE backfill_probe(name text, n integer)`);
	const runs: string[] = [];
	let failAfterFirstBatch = true;
	const step = (name: string): Backfill => ({
		name,
		async run(tx) {
			runs.push(name);
			await tx.execute(querySql`INSERT INTO backfill_probe VALUES(${name},1)`);
			if (name === "probe_one" && failAfterFirstBatch) {
				failAfterFirstBatch = false;
				throw Error("probe failure");
			}
			await tx.execute(querySql`INSERT INTO backfill_probe VALUES(${name},2)`);
			return 2;
		},
	});
	const names = async () =>
		(await admin.execute(querySql`SELECT name,changed FROM schema_backfill ORDER BY name`)).rows.map((r) => [
			r.name,
			r.changed,
		]);
	const probe = async () => firstRow(await admin.execute(querySql`SELECT count(*)::int n FROM backfill_probe`)).n;
	try {
		await assert.rejects(backfill(admin, [step("probe_one"), step("probe_two")], schema), /probe failure/);
		assert.deepEqual([await names(), await probe(), runs], [[], 0, ["probe_one"]]);
		assert.deepEqual(await backfill(admin, [step("probe_one"), step("probe_two")], schema), [
			{ name: "probe_one", changed: 2 },
			{ name: "probe_two", changed: 2 },
		]);
		assert.deepEqual(await backfill(admin, [step("probe_one"), step("probe_two"), step("probe_three")], schema), [
			{ name: "probe_three", changed: 2 },
		]);
		assert.deepEqual(await backfill(admin, [step("probe_one"), step("probe_two"), step("probe_three")], schema), []);
		assert.deepEqual(
			[await names(), await probe(), runs],
			[
				[
					["probe_one", 2],
					["probe_three", 2],
					["probe_two", 2],
				],
				6,
				["probe_one", "probe_one", "probe_two", "probe_three"],
			],
		);
	} finally {
		await admin.execute(querySql`DROP TABLE backfill_probe`);
		await admin.execute(querySql`DELETE FROM schema_backfill WHERE name LIKE 'probe_%'`);
	}
});
test("AC:TEN-001 INV-subtype: real same-owner FKs, root kinds and record bindings reject forged identities", async () => {
	const x = await person(p);
	assert.deepEqual(
		(await admin.execute(querySql`SELECT kind,tenant_id FROM record WHERE id=${querySql.param(x)}`)).rows,
		[{ kind: "person", tenant_id: p }],
	);
	await rejected(
		"INSERT INTO person_note(tenant_id,plant_id,person_id,author_id,body,occurred_at,recorded_at) VALUES($1,$1,$2,$3,'foreign',now(),now())",
		[q, x, a],
		"23503",
	);
	await admin.execute(
		querySql`INSERT INTO person_note(tenant_id,plant_id,person_id,author_id,body,occurred_at,recorded_at) VALUES(${querySql.param(p)},${querySql.param(p)},${querySql.param(x)},${querySql.param(a)},'same',now(),now())`,
	);
	await rejected("UPDATE person SET tenant_id=$1,plant_id=$1 WHERE id=$2", [q, x], "23503");
	await rejected("INSERT INTO document(id,tenant_id,kind,title) VALUES($1,$2,'native','forged subtype')", [x, p]);
	const before = firstRow(await admin.execute(querySql`SELECT count(*)::int n FROM tenant`)).n;
	const credential = firstRow(
		await admin.execute(querySql`SELECT auth_user_id FROM account WHERE id=${querySql.param(a)}`),
	).auth_user_id;
	const duplicate = randomUUID();
	await admin.execute(
		querySql`INSERT INTO account(id,auth_user_id,registration_state,registration_kind) VALUES(${querySql.param(duplicate)},${querySql.param(credential)},'active','planter') ON CONFLICT(auth_user_id) DO NOTHING`,
	);
	assert.equal(firstRow(await admin.execute(querySql`SELECT count(*)::int n FROM tenant`)).n, before);
	assert.equal(
		firstRow(await admin.execute(querySql`SELECT count(*)::int n FROM record WHERE id=${querySql.param(duplicate)}`)).n,
		0,
	);
	const wrong = randomUUID();
	await admin.execute(querySql`INSERT INTO tenant(id,kind) VALUES(${querySql.param(wrong)},'organization')`);
	await rejected(
		"INSERT INTO plant(id,name,timezone,warning_days,alert_days,digest_weekday,digest_hour,phase,material_revision) VALUES($1,'Wrong','UTC',7,14,1,8,1,1)",
		[wrong],
	);
	await rejected("INSERT INTO tenant(id,kind) VALUES($1,'global')", [randomUUID()]);
	await admin.execute(querySql`DELETE FROM person_note WHERE person_id=${querySql.param(x)}`);
	await admin.execute(querySql`DELETE FROM person WHERE id=${querySql.param(x)}`);
	assert.deepEqual(
		(await admin.execute(querySql`SELECT kind,tenant_id FROM record WHERE id=${querySql.param(x)}`)).rows,
		[{ kind: "person", tenant_id: p }],
	);
});
test("INV-seat: simultaneous acceptance permits only one active tenant seat", async () => {
	const c = randomUUID();
	await account(c);
	const results = await Promise.allSettled(
		[p, q].map((owner) =>
			admin.execute(
				querySql`INSERT INTO seat(account_id,plant_id,role,accepted_at) VALUES(${querySql.param(c)},${querySql.param(owner)},'member',now())`,
			),
		),
	);
	assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
	assert.equal(results.filter((r) => r.status === "rejected" && pgCode(r.reason) === "23505").length, 1);
	assert.equal(
		firstRow(
			await admin.execute(
				querySql`SELECT count(*)::int n FROM seat WHERE account_id=${querySql.param(c)} AND ended_at IS NULL`,
			),
		).n,
		1,
	);
});
test("INV-document: private and plant bodies preserve exact immutable owner and selected revision", async () => {
	const d = await doc(a),
		d2 = await doc(a),
		rev = randomUUID();
	await admin.execute(
		querySql`INSERT INTO document_revision(id,tenant_id,document_id,version_number,body,content_hash,recorded_at) VALUES(${querySql.param(rev)},${querySql.param(a)},${querySql.param(d)},1,'private body',${querySql.param(hash)},now())`,
	);
	await admin.execute(
		querySql`UPDATE document SET current_revision_id=${querySql.param(rev)} WHERE id=${querySql.param(d)}`,
	);
	await rejected("UPDATE document SET current_revision_id=$1 WHERE id=$2", [rev, d2]);
	await rejected("UPDATE document SET tenant_id=$1 WHERE id=$2", [p, d], "23503");
	await rejected(
		"INSERT INTO document_revision(tenant_id,document_id,version_number,body,content_hash,recorded_at) VALUES($1,$2,2,'foreign',$3,now())",
		[p, d, hash],
		"23503",
	);
	assert.equal(
		firstRow(await admin.execute(querySql`SELECT body FROM document_revision WHERE id=${querySql.param(rev)}`)).body,
		"private body",
	);
});
test("AC:TEN-009 INV-runtime: real login cannot own schema, change audit history or run migrations", async () => {
	const identity = firstRow(await runtime.execute(querySql`SELECT current_user`));
	assert.equal(identity.current_user, database.logins.runtime.name);
	assert.deepEqual(
		firstRow(
			await runtime.execute(
				querySql`SELECT rolsuper,rolcreaterole,rolcreatedb,rolbypassrls FROM pg_roles WHERE rolname=current_user`,
			),
		),
		{ rolsuper: false, rolcreaterole: false, rolcreatedb: false, rolbypassrls: false },
	);
	for (const statement of [
		"CREATE TABLE forbidden(id int)",
		"UPDATE audit_event SET kind='edit'",
		"DELETE FROM audit_event",
		"SELECT * FROM schema_migration",
		"SELECT * FROM auth_user",
		"INSERT INTO record(id,kind,tenant_id) VALUES(gen_random_uuid(),'person','" + p + "')",
	])
		await rejected(statement, [], "42501", runtime);
	const x = await doc(p);
	await runtime.execute(
		querySql`INSERT INTO audit_event(tenant_id,subject_id,kind,occurred_at,recorded_at,system_cause,event_key,action) VALUES(${querySql.param(p)},${querySql.param(x)},'create',now(),now(),'synthetic','first','documents.saved')`,
	);
	assert.equal(
		firstRow(
			await runtime.execute(querySql`SELECT count(*)::int n FROM audit_event WHERE subject_id=${querySql.param(x)}`),
		).n,
		1,
	);
});
test("AC:AUDIT-001 AC:AUDIT-002 INV-transaction: audit failure rolls back domain mutation and receipt, replay adds no duplicate event", async () => {
	const x = await doc(p);
	await assert.rejects(
		runtime.transaction(async (tx) => {
			await tx.execute(querySql`UPDATE document SET title='changed',revision=revision+1 WHERE id=${querySql.param(x)}`);
			await tx.execute(
				querySql`INSERT INTO audit_event(id,tenant_id,actor_id,action,kind,subject_type,subject_id,occurred_at,recorded_at,request_key,metadata) VALUES(gen_random_uuid(),${querySql.param(p)},${querySql.param(a)},'documents.saved','edit','command',${querySql.param(p)},now(),now(),'rollback-receipt',jsonb_build_object('outcome',NULL))`,
			);
			await tx.execute(
				querySql`INSERT INTO audit_event(tenant_id,subject_id,kind,occurred_at,recorded_at,system_cause,event_key,action) VALUES(${querySql.param(p)},${querySql.param(x)},'edit',now(),now(),'synthetic','bad','people.getPerson')`,
			);
		}),
		(e) => pgCode(e) === "23514",
	);
	assert.equal(
		firstRow(await admin.execute(querySql`SELECT title FROM document WHERE id=${querySql.param(x)}`)).title,
		"Synthetic",
	);
	assert.equal(
		firstRow(
			await admin.execute(querySql`SELECT count(*)::int n FROM audit_event WHERE request_key='rollback-receipt'`),
		).n,
		0,
	);
	const sql =
		"INSERT INTO audit_event(tenant_id,subject_id,kind,occurred_at,recorded_at,system_cause,event_key,action) VALUES($1,$2,'create',now(),now(),'synthetic','replay','documents.saved') ON CONFLICT(subject_id,event_key) DO NOTHING";
	await runtime.execute(statement(sql, [p, x]));
	await runtime.execute(statement(sql, [p, x]));
	assert.equal(
		firstRow(
			await admin.execute(querySql`SELECT count(*)::int n FROM audit_event WHERE subject_id=${querySql.param(x)}`),
		).n,
		1,
	);
});
test("AC:AUDIT-003 INV-audit: exact UTF-8 limit for audit changed fields", async () => {
	const x = await doc(p);
	const sql =
		"INSERT INTO audit_event(tenant_id,subject_id,kind,occurred_at,recorded_at,system_cause,event_key,action,metadata) VALUES($1,$2,'edit',now(),now(),'synthetic',$3,'documents.saved',jsonb_build_object('diff',$4::jsonb))";
	const size = (n: number) => JSON.stringify({ x: "a".repeat(n - 9) });
	await runtime.execute(statement(sql, [p, x, "boundary", size(2048)]));
	assert.equal(
		firstRow(
			await admin.execute(
				querySql`SELECT octet_length(convert_to((metadata->'diff')::text,'UTF8')) n FROM audit_event WHERE subject_id=${querySql.param(x)}`,
			),
		).n,
		2048,
	);
	await rejected(sql, [p, x, "oversized", size(2049)]);
});
test("INV-calendar-revision: canonical named zones and full int64 precision in real PostgreSQL", async () => {
	await admin.execute(
		querySql`UPDATE plant SET timezone=${querySql.param(canonicalTimeZone("US/Eastern"))},revision=${querySql.param("9223372036854775807")} WHERE id=${querySql.param(p)}`,
	);
	assert.deepEqual(
		firstRow(await admin.execute(querySql`SELECT timezone,revision FROM plant WHERE id=${querySql.param(p)}`)),
		{
			timezone: "America/New_York",
			revision: "9223372036854775807",
		},
	);
	await rejected("UPDATE plant SET timezone='US/Eastern' WHERE id=$1", [p]);
	await rejected("UPDATE plant SET revision=revision+1 WHERE id=$1", [p], "22003");
	await admin.execute(querySql`UPDATE plant SET revision=1 WHERE id=${querySql.param(p)}`);
});
test("INV-storage: a malformed upload key is refused before any statement or provider call", async () => {
	let providerCalls = 0;
	const untouched = storageOf("synthetic-only", async () => {
		providerCalls += 1;
		throw new Error("offline");
	});
	const refusing = async () => assert.fail("the authorizer ran");
	const files = async () => firstRow(await admin.execute(querySql`SELECT count(*)::int n FROM file_object`)).n;
	const before = await files();
	for (const uploadKey of [
		"",
		" ",
		"../other",
		"a/../b",
		"/root",
		"a//b",
		"a/",
		"./a",
		"a b",
		"a\nb",
		"a\\b",
		"a?b",
		"x".repeat(201),
	])
		await assert.rejects(
			putPrivateObject(runtime, untouched, refusing, {
				tenantId: p,
				purpose: "commitment",
				mediaType: "application/pdf",
				bytes: Buffer.from(pdf()),
				uploadKey: toUploadKey(uploadKey),
			}),
			/invalid_upload_key/,
			JSON.stringify(uploadKey),
		);
	assert.deepEqual({ files: await files(), providerCalls }, { files: before, providerCalls: 0 });
	for (const uploadKey of [
		randomUUID(),
		`brand-asset/logo/png/120/${randomUUID()}`,
		`generated:${randomUUID()}:make-docx`,
		`evry:${randomUUID()}:3`,
	])
		await assert.rejects(
			putPrivateObject(runtime, untouched, refusing, {
				tenantId: p,
				purpose: "commitment",
				mediaType: "application/pdf",
				bytes: Buffer.from(pdf()),
				uploadKey: toUploadKey(uploadKey),
			}),
			/unavailable/,
		);
	assert.equal(providerCalls, 4);
});

test("INV-storage: server-owned key, current authorization, five-minute signing and fenced cleanup", async () => {
	const bytes = Buffer.from(pdf());
	const saved = new Map<string | undefined, Buffer>();
	const answer = async (command: Sent) => {
		const i = command.input;
		if (command.constructor.name === "GetBucketAclCommand")
			return {
				Grants: [{ Permission: "FULL_CONTROL", Grantee: { Type: "CanonicalUser", ID: "synthetic-owner" } }],
			};
		if (command.constructor.name === "PutObjectCommand") {
			if (saved.has(i.Key)) {
				const error = new Error("already present");
				error.name = "PreconditionFailed";
				throw error;
			}
			saved.set(i.Key, Buffer.from(i.Body ?? []));
			return {};
		}
		if (command.constructor.name === "GetObjectCommand") {
			const body = saved.get(i.Key);
			if (!body) throw Error("no stored object at " + i.Key);
			return { ContentLength: body.length, Body: { transformToByteArray: async () => body } };
		}
		if (command.constructor.name === "DeleteObjectCommand") {
			saved.delete(i.Key);
			return {};
		}
		throw Error("unexpected");
	};
	const fake = storageOf("synthetic-only", answer);
	const publicBucket = storageOf("public-fixture", async () => ({
		Grants: [{ Grantee: { URI: "http://acs.amazonaws.com/groups/global/AllUsers" }, Permission: "READ" }],
	}));
	await assert.rejects(
		putPrivateObject(runtime, publicBucket, authorizer, {
			tenantId: p,
			purpose: "commitment",
			mediaType: "application/pdf",
			bytes,
			uploadKey: toUploadKey(randomUUID()),
		}),
		/private_bucket_required/,
	);
	const uploaded = await putPrivateObject(runtime, fake, authorizer, {
		tenantId: p,
		purpose: "commitment",
		mediaType: "application/pdf",
		bytes,
		uploadKey: toUploadKey(randomUUID()),
	});
	const recordCount = firstRow(
		await admin.execute(querySql`SELECT count(*)::int n FROM record WHERE kind='file_object'`),
	).n;
	const uploadKey = textOf(
		firstRow(await admin.execute(querySql`SELECT upload_key FROM file_object WHERE id=${querySql.param(uploaded.id)}`))
			.upload_key,
	);
	assert.deepEqual(
		await putPrivateObject(runtime, fake, authorizer, {
			tenantId: p,
			purpose: "commitment",
			mediaType: "application/pdf",
			bytes,
			uploadKey: toUploadKey(uploadKey),
		}),
		uploaded,
	);
	assert.equal(
		firstRow(await admin.execute(querySql`SELECT count(*)::int n FROM record WHERE kind='file_object'`)).n,
		recordCount,
	);
	assert.equal(
		firstRow(
			await admin.execute(
				querySql`SELECT count(*)::int n FROM audit_event WHERE subject_id=${querySql.param(uploaded.id)} AND action='files.finalized'`,
			),
		).n,
		1,
	);
	assert.deepEqual(Buffer.from(await readAuthorizedObject(runtime, fake, authorizer, uploaded.id)), bytes);
	const stored = firstRow(
		await admin.execute(querySql`SELECT opaque_key,state FROM file_object WHERE id=${querySql.param(uploaded.id)}`),
	);
	assert.equal(stored.state, "ready");
	assert.match(textOf(stored.opaque_key), new RegExp("^private/" + p + "/[a-f0-9-]{36}$"));
	await assert.rejects(
		readAuthorizedObject(runtime, fake, async () => null, uploaded.id),
		/unavailable/,
	);
	const signing = {
		bucket: "private-fixture",
		client: new S3Client({
			region: "auto",
			endpoint: "https://storage.example.test",
			forcePathStyle: true,
			credentials: { accessKeyId: "synthetic", secretAccessKey: "synthetic-only" },
		}),
	};
	const link = await createAuthorizedDownload(runtime, signing, authorizer, uploaded.id, "notes.docx");
	assert.equal(new URL(link.url).searchParams.get("X-Amz-Expires"), "300");
	assert.equal(link.expiresInSeconds, 300);
	const revision = randomUUID(),
		d = await doc(p);
	await admin.execute(
		querySql`INSERT INTO document_revision(id,tenant_id,document_id,version_number,body,content_hash,import_object_id,recorded_at) VALUES(${querySql.param(revision)},${querySql.param(p)},${querySql.param(d)},1,'imported',${querySql.param(hash)},${querySql.param(uploaded.id)},now())`,
	);
	await assert.rejects(deleteUnreferencedObject(runtime, fake, authorizer, uploaded.id), /unavailable/);
	assert.equal(saved.size, 1);
	await admin.execute(querySql`DELETE FROM document_revision WHERE id=${querySql.param(revision)}`);
	assert.deepEqual(await deleteUnreferencedObject(runtime, fake, authorizer, uploaded.id), { status: "inaccessible" });
	assert.equal(saved.size, 0);
	await rejected(
		"INSERT INTO document_revision(tenant_id,document_id,version_number,body,content_hash,import_object_id,recorded_at) VALUES($1,$2,2,'late bind',$3,$4,now())",
		[p, d, hash, uploaded.id],
	);
	const retryInput: Parameters<typeof putPrivateObject>[3] = {
		tenantId: p,
		purpose: "commitment",
		mediaType: "application/pdf",
		bytes,
		uploadKey: toUploadKey(randomUUID()),
	};
	let lost = true;
	const lostResponse = storageOf("synthetic-only", async (command) => {
		const result = await answer(command);
		if (command.constructor.name === "PutObjectCommand" && lost) {
			lost = false;
			throw Error("response lost after accepted PUT");
		}
		return result;
	});
	await assert.rejects(putPrivateObject(runtime, lostResponse, authorizer, retryInput), /unavailable/);
	const pending = firstRow(
		await admin.execute(
			querySql`SELECT id,opaque_key,expires_at FROM file_object WHERE upload_key=${querySql.param(retryInput.uploadKey)}`,
		),
	);
	const recovered = await putPrivateObject(runtime, fake, authorizer, retryInput);
	assert.deepEqual(recovered, { id: pending.id });
	assert.deepEqual(
		firstRow(
			await admin.execute(
				querySql`SELECT id,opaque_key,expires_at FROM file_object WHERE upload_key=${querySql.param(retryInput.uploadKey)}`,
			),
		),
		pending,
	);
	assert.equal(
		firstRow(
			await admin.execute(
				querySql`SELECT count(*)::int n FROM audit_event WHERE subject_id=${querySql.param(recovered.id)} AND action='files.finalized'`,
			),
		).n,
		1,
	);
	await deleteUnreferencedObject(runtime, fake, authorizer, recovered.id);
	const second = await putPrivateObject(runtime, fake, authorizer, {
		tenantId: p,
		purpose: "commitment",
		mediaType: "application/pdf",
		bytes,
		uploadKey: toUploadKey(randomUUID()),
	});
	const failing = storageOf("synthetic-only", async () => {
		throw Error("lost response");
	});
	assert.deepEqual(await deleteUnreferencedObject(runtime, failing, authorizer, second.id), { status: "unknown" });
	assert.equal(
		firstRow(await admin.execute(querySql`SELECT state FROM file_object WHERE id=${querySql.param(second.id)}`)).state,
		"cleanup",
	);
	assert.deepEqual(await deleteUnreferencedObject(runtime, fake, authorizer, second.id), { status: "inaccessible" });
});
test("INV-auth-adapter: pinned Better Auth uses app-owned physical UUID and snake-case fields", async () => {
	const { betterAuth } = await import(appRequire.resolve("better-auth"));
	const { drizzleAdapter } = await import(appRequire.resolve("better-auth/adapters/drizzle"));
	const auth = betterAuth({
		database: drizzleAdapter(authDb, {
			provider: "pg",
			schema: { auth_user, auth_account, auth_session, auth_verification },
			transaction: true,
		}),
		baseURL: "http://localhost",
		secret: randomBytes(32).toString("hex"),
		...authStorage,
		emailAndPassword: { enabled: true },
		advanced: { database: { generateId: () => randomUUID() } },
		logger: { disabled: true },
	});
	const email = randomUUID() + "@example.test";
	const result = await auth.api.signUpEmail({
		body: { email, name: "Synthetic Auth", password: "Synthetic-Baseline-123!" },
	});
	assert.equal(result.user.email, email);
	assert.match(result.user.id, /^[a-f0-9-]{36}$/);
	const signed = await auth.api.signInEmail({ body: { email, password: "Synthetic-Baseline-123!" } });
	assert.equal(signed.user.id, result.user.id);
	assert.equal(
		firstRow(
			await admin.execute(
				querySql`SELECT count(*)::int n FROM auth_account WHERE user_id=${querySql.param(result.user.id)}`,
			),
		).n,
		1,
	);
	assert.equal(
		firstRow(
			await admin.execute(
				querySql`SELECT count(*)::int n FROM account WHERE auth_user_id=${querySql.param(result.user.id)}`,
			),
		).n,
		0,
	);
});
test("INV-baseline: Launch links, creation journal and retained purge clocks use typed immutable facts", async () => {
	await admin.execute(querySql`INSERT INTO launch(plant_id,status) VALUES(${querySql.param(p)},'planning')`);
	const operation = async () => {
		const id = randomUUID();
		await admin.execute(
			querySql`INSERT INTO audit_event(id,tenant_id,actor_id,action,kind,subject_type,subject_id,occurred_at,recorded_at,request_key,metadata) VALUES(${querySql.param(id)},${querySql.param(p)},${querySql.param(a)},'plant.created','edit','command',${querySql.param(p)},now(),now(),${querySql.param(id)},jsonb_build_object('outcome',NULL))`,
		);
		return id;
	};
	const first = await operation(),
		second = await operation();
	await admin.execute(
		querySql`INSERT INTO phase_transition(plant_id,kind,to_phase,reason,occurred_at,recorded_at,operation_id) VALUES(${querySql.param(p)},'creation',1,'created',now(),now(),${querySql.param(first)})`,
	);
	await rejected(
		"INSERT INTO phase_transition(plant_id,kind,to_phase,reason,occurred_at,recorded_at,operation_id) VALUES($1,'creation',1,'duplicate',now(),now(),$2)",
		[p, second],
		"23505",
	);
	await rejected(
		"INSERT INTO phase_transition(plant_id,kind,to_phase,reason,occurred_at,recorded_at,operation_id) VALUES($1,'creation',2,'wrong phase',now(),now(),$2)",
		[q, second],
	);
	const witness = randomUUID();
	await admin.execute(
		querySql`INSERT INTO lifecycle_witness(id,kind,opaque_subject_id,plant_id,request_id,request_revision,state,requested_at,cancel_until,live_purged_at,copy_expires_at,witness_checkpoint,cleanup_state) VALUES(${querySql.param(witness)},'plant',${querySql.param(p)},${querySql.param(p)},${querySql.param(randomUUID())},1,'purged','2026-10-01Z','2026-10-31Z','2026-11-01Z','2026-11-08Z',1,'inaccessible')`,
	);
	await rejected("UPDATE lifecycle_witness SET copy_expires_at='2026-11-09Z' WHERE id=$1", [witness]);
	await rejected(
		"UPDATE lifecycle_witness SET live_purged_at='2026-11-02Z',copy_expires_at='2026-11-09Z' WHERE id=$1",
		[witness],
	);
	await admin.execute(querySql`UPDATE lifecycle_witness SET plant_id=NULL WHERE id=${querySql.param(witness)}`);
	assert.deepEqual(
		(await admin.execute(querySql`SELECT tenant_id,kind FROM record WHERE id=${querySql.param(witness)}`)).rows,
		[{ tenant_id: p, kind: "lifecycle_witness" }],
	);
});

function statement(text: string, values: readonly unknown[]) {
	return querySql.join(
		text
			.split(/(\$\d+)/)
			.filter(Boolean)
			.map((part) =>
				/^\$\d+$/.test(part) ? querySql`${querySql.param(values[Number(part.slice(1)) - 1])}` : querySql.raw(part),
			),
		querySql``,
	);
}
