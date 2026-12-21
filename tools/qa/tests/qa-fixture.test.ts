import "../../../tests/support/check-local.mts";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
import {
	MAIL_KEYS,
	runSeed,
	source,
	startQuietDatabase,
	stopQuietDatabase,
	tsxRun,
	type QuietDatabase,
} from "./fixtures.ts";

const GAPS = [
	"GST-04",
	"GST-09",
	"PIP-07",
	"PREP-06",
	"LCH-05",
	"TEAM-03",
	"HH-01",
	"HH-05",
	"HH-06",
	"CLN-01",
	"CLN-02",
	"CLN-04",
	"CLN-05",
	"SAF-05",
	"SAF-06",
	"SAF-14",
];
const PLANT = "5b6d1f0e-0000-4000-8000-000000000001";
const JOHNSON_CALL = "5b6d1f0e-0000-4000-8000-000000008f01";
const VISION_2 = "5b6d1f0e-0000-4000-8000-000000000a28";

const started: QuietDatabase[] = [];
after(() => started.forEach(stopQuietDatabase));

type Probe = { cases: string[]; failures: string[]; strays: number; landings: Record<string, any> | null };
let shared: ReturnType<typeof seedTwice> | undefined;
async function seedTwice() {
	const db = startQuietDatabase(source, "qa-fixture");
	started.push(db);
	const pg = createRequire(join(source, "packages/db/package.json"))("pg");
	const query = async (text: string) => {
		const client = new pg.Client({ connectionString: db.adminUrl });
		await client.connect();
		try {
			return (await client.query(text)).rows as Record<string, unknown>[];
		} finally {
			await client.end();
		}
	};
	const env = { DATABASE_URL: db.adminUrl, QA_ROLE_PASSWORD: "qa-role-password-0123", ...MAIL_KEYS };
	const seed = () => {
		const r = runSeed(env);
		assert.equal(r.status, 0, r.stderr);
		return r.stdout.trim();
	};
	const perChurch = () =>
		query(`SELECT p.name,
				(SELECT count(*)::int FROM person WHERE plant_id=p.id) AS people,
				(SELECT count(*)::int FROM household WHERE plant_id=p.id) AS households,
				(SELECT count(*)::int FROM seat WHERE plant_id=p.id) AS seats,
				(SELECT count(*)::int FROM team WHERE plant_id=p.id) AS teams,
				(SELECT count(*)::int FROM task WHERE plant_id=p.id) AS tasks
			FROM plant p ORDER BY p.name, p.id`);
	const first = seed();
	const churches = await perChurch();
	const logins = await query("SELECT count(*)::int AS n FROM auth_user");
	const second = seed();
	const probe = (...args: string[]) => {
		const r = tsxRun(["tools/qa/tests/fixtures/qa-fixture-probe.ts", ...args], env);
		assert.equal(r.status, 0, r.stderr);
		return JSON.parse(r.stdout) as Probe;
	};
	const johnsons = (state: string) => tsxRun(["tools/qa/fixture.ts", "johnsons", state], env);
	const local = (state: string) =>
		tsxRun(["tools/qa/fixture.ts", "local-johnsons", state], { ...env, EVF_LOCAL_QA_ID: "qa-test-write" });
	const flag = (value: string) =>
		tsxRun(["tools/qa/fixture.ts", "local-flag", "owner", "overview-role-subtitle", value], {
			...env,
			EVF_LOCAL_QA_ID: "qa-test-write",
		});
	return { flag, local, query, first, second, churches, logins, after: await perChurch(), probe, johnsons };
}
const seeded = () => (shared ??= seedTwice());

test("INV-qa-fixture: the QA seed holds the golden fixture churches, and a second run adds no church, person or login", async () => {
	const { first, second, churches, after: again, logins, query } = await seeded();
	assert.ok(first.includes("fixture church Hope Fellowship (QA), New Hope (QA), Grace Point (QA)"), first);
	assert.ok(first.includes("Redeemer Church (QA) overseen by Hill Country Church (Hope QA)"), first);
	assert.equal(second, "QA seed: the branch is already complete.");
	assert.deepEqual(again, churches);
	assert.deepEqual(await query("SELECT count(*)::int AS n FROM auth_user"), logins);
	const names = churches.map((c) => c.name);
	for (const name of [
		"Hope Fellowship (QA)",
		"New Hope (QA)",
		"Harvest Point (QA)",
		"Riverside (QA)",
		"Redeemer Church (QA)",
	])
		assert.equal(names.filter((n) => n === name).length, 1, name);
	assert.deepEqual(
		await query(
			"SELECT count(*)::int AS n FROM person WHERE email IS NOT NULL AND email NOT LIKE 'delivered+%@resend.dev'",
		),
		[{ n: 0 }],
	);
});

test("INV-qa-fixture: every gap case's Given is in the seed, and no fixture person is in another church", async () => {
	const { probe } = await seeded();
	const seen = probe();
	assert.deepEqual(seen.cases, GAPS);
	assert.deepEqual(seen.failures, []);
	assert.equal(seen.strays, 0);
});

test("INV-qa-fixture: a missing fixture record fails its gap case by id", async () => {
	const { probe, query } = await seeded();
	await query(
		`UPDATE person SET state='retired', retired_at=clock_timestamp() WHERE plant_id='${PLANT}' AND display_name='Sam Patel'`,
	);
	try {
		assert.deepEqual(probe().failures, ["PIP-07: Sam Patel is not one live core-group person"]);
	} finally {
		await query(
			`UPDATE person SET state='live', retired_at=NULL WHERE plant_id='${PLANT}' AND display_name='Sam Patel'`,
		);
	}
	assert.deepEqual(probe().failures, []);
});

test("INV-qa-fixture: PREP-06 fails when Vision Meeting #2 is not a held, past, unfinalized meeting with an attended person", async () => {
	const { probe, query } = await seeded();
	const [held] = await query(`SELECT local_date::text AS day FROM meeting WHERE id='${VISION_2}'`);
	const breaks: [string, string, RegExp][] = [
		[
			"local_date=current_date+7",
			`local_date='${held!.day}'`,
			/^PREP-06: Vision Meeting #2 is dated \S+, not before today$/,
		],
		["finalized_at=clock_timestamp()", "finalized_at=NULL", /^PREP-06: Vision Meeting #2's attendance is finalized/],
	];
	for (const [broken, restored, failure] of breaks) {
		await query(`UPDATE meeting SET ${broken} WHERE id='${VISION_2}'`);
		try {
			const { failures } = probe();
			assert.equal(failures.length, 1, failures.join("; "));
			assert.match(failures[0]!, failure);
		} finally {
			await query(`UPDATE meeting SET ${restored} WHERE id='${VISION_2}'`);
		}
	}
	await query(`UPDATE participation SET presence='absent' WHERE meeting_id='${VISION_2}' AND presence='attended'`);
	try {
		assert.deepEqual(probe().failures, ["PREP-06: nobody is marked attended at Vision Meeting #2"]);
	} finally {
		await query(`UPDATE participation SET presence='attended' WHERE meeting_id='${VISION_2}' AND rsvp='confirmed'
			AND person_id=(SELECT id FROM person WHERE plant_id='${PLANT}' AND display_name='Casey Morgan')`);
	}
	assert.deepEqual(probe().failures, []);
});

test("INV-qa-fixture: LCH-05 fails when Hope Fellowship (QA) has no recorded launch-team goal of 12, and the seed records it once", async () => {
	const { probe, query } = await seeded();
	const goalSet = () =>
		query(`SELECT metadata->>'event' AS event, kind, after_value FROM audit_event WHERE tenant_id='${PLANT}'
			AND action='launch.changed' AND metadata->>'event' LIKE 'team_goal%'`);
	assert.deepEqual(await goalSet(), [{ event: "team_goal_set", kind: "create", after_value: { teamGoal: 12 } }]);
	for (const [broken, failure] of [
		["NULL", "LCH-05: Hope Fellowship (QA) has no recorded launch-team goal"],
		["30", "LCH-05: the launch-team goal is 30, not 12"],
	] as const) {
		await query(`UPDATE launch SET team_goal=${broken} WHERE plant_id='${PLANT}'`);
		try {
			assert.deepEqual(probe().failures, [failure]);
		} finally {
			await query(`UPDATE launch SET team_goal=12 WHERE plant_id='${PLANT}'`);
		}
	}
	assert.deepEqual(probe().failures, []);
});

test("INV-qa-fixture: the fixture's Owner, Admin, Member, empty-church Owner and oversight logins sign in to their own church", async () => {
	const { probe } = await seeded();
	const seen = probe("--sign-in").landings!;
	const church = (who: string) => seen[who].seats.map((s: { church: string; role: string }) => `${s.church} ${s.role}`);
	for (const who of ["owner", "admin", "member", "empty", "org"]) {
		assert.equal(seen[who].status, 200, who);
		assert.equal(seen[who].signedIn, true, who);
	}
	assert.deepEqual(church("owner"), ["Hope Fellowship (QA) owner"]);
	assert.deepEqual(church("admin"), ["Hope Fellowship (QA) admin"]);
	assert.deepEqual(church("member"), ["Hope Fellowship (QA) member"]);
	assert.deepEqual(church("empty"), ["New Hope (QA) owner"]);
	assert.deepEqual(church("org"), ["Hill Country Church (Hope QA) owner"]);
});

test("INV-qa-fixture: the Johnson switch removes and restores Ana Rivera's recorded call", async () => {
	const { johnsons, local, query, probe } = await seeded();
	const call = () =>
		query(`SELECT outcome, occurred_at::date::text AS day FROM contact_outcome WHERE id='${JOHNSON_CALL}'`);
	const recorded = await call();
	assert.equal(recorded.length, 1);
	await query(
		"INSERT INTO qa_drive_heartbeat (heard_at) VALUES (now() - interval '3 minutes') ON CONFLICT (id) DO UPDATE SET heard_at=excluded.heard_at",
	);
	assert.notEqual(local("none").status, 0);
	assert.deepEqual(await call(), recorded);
	await query("UPDATE qa_drive_heartbeat SET heard_at=now()");
	const none = local("none");
	assert.equal(none.status, 0, none.stderr);
	assert.deepEqual(await call(), []);
	assert.deepEqual(probe().failures, ["GST-04: no recorded call with Beth Johnson that has a date"]);
	const back = johnsons("contacted");
	assert.equal(back.status, 0, back.stderr);
	assert.deepEqual(await call(), recorded);
	assert.deepEqual(probe().failures, []);
	assert.equal(johnsons("maybe").status, 2);
});

test("INV-qa-fixture: account flags require a live campaign heartbeat and clear back to default", async () => {
	const { flag, query } = await seeded();
	const overrides = () =>
		query("SELECT value FROM feature_flag WHERE name='overview-role-subtitle' AND value IS NOT NULL");
	await query(
		"INSERT INTO qa_drive_heartbeat (heard_at) VALUES (now() - interval '3 minutes') ON CONFLICT (id) DO UPDATE SET heard_at=excluded.heard_at",
	);
	assert.notEqual(flag("on").status, 0);
	assert.deepEqual(await overrides(), []);
	await query("UPDATE qa_drive_heartbeat SET heard_at=now()");
	for (const value of ["on", "off", "clear"]) {
		const result = flag(value);
		assert.equal(result.status, 0, result.stderr);
		assert.deepEqual(await overrides(), value === "clear" ? [] : [{ value: value === "on" }]);
	}
});
