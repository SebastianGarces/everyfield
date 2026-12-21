import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { sql } from "../../packages/db/node_modules/drizzle-orm/index.js";
import { closeDatabase, createDatabase, type Database } from "../../packages/db/src/client.ts";
import { hashPassword } from "../../packages/domain/node_modules/better-auth/dist/crypto/index.mjs";
import {
	ACTOR_SPECS,
	byName,
	EMPTY_PLANT,
	GRACE_AUSTIN,
	INVITATION,
	JOHNSON_STATES,
	NETWORK,
	NOW,
	ORGANIZATION,
	OTHER_PLANT,
	PLANT,
	SEATS,
	seedGolden,
	setJohnsonCall,
	taskId,
	TASKS,
	type JohnsonState,
} from "../../tests/evry/evals/golden-church.mts";
import { refuseWhileStopped } from "./stop.ts";
import { databaseRefusal, QA_LOGINS, QA_PASSWORD } from "./qa-guard.ts";

export const HOPE = {
	church: "Hope Fellowship (QA)",
	empty: "New Hope (QA)",
	other: "Grace Point (QA)",
	redeemer: "Redeemer Church (QA)",
	organization: "Hill Country Church (Hope QA)",
	network: "Hill Country Network (Hope QA)",
	graceAustin: "Grace Austin (Hope QA)",
} as const;
export const LAUNCH_TEAM_GOAL = 12;
export const REDEEMER = "5b6d1f0e-0000-4000-8001-000000000001";
const REDEEMER_PEOPLE = [
	["Redeemer Person 1", "core_group"],
	["Redeemer Person 2", "attendee"],
	["Redeemer Person 3", "prospect"],
] as const;

const LOGINS = {
	owner: QA_LOGINS.hopeOwner,
	admin: QA_LOGINS.hopeAdmin,
	member: QA_LOGINS.hopeMember,
	empty: QA_LOGINS.hopeEmpty,
	org: QA_LOGINS.hopeOversight,
} as const;
const users = [
	...Object.entries(ACTOR_SPECS).map(([who, a]) => [who, a.user] as const),
	...Object.entries(SEATS).map(([who, a]) => [who, a.user] as const),
];
const address = (label: string) => `delivered+qa-hope-${label}@resend.dev`;

function shiftDays() {
	const local = (at: Date) => at.toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
	return Math.round((Date.parse(local(new Date())) - Date.parse(local(NOW))) / 86_400_000);
}

async function rows(db: Pick<Database, "execute">, query: ReturnType<typeof sql>) {
	return (await db.execute(query)).rows as Record<string, unknown>[];
}

async function worshipTemplate(admin: Database): Promise<string> {
	const [found] = await rows(
		admin,
		sql`SELECT v.id FROM reference_version v JOIN reference_item i ON i.id=v.item_id
			WHERE i.kind='ministry_template' AND i.canonical_key='worship' ORDER BY v.version_number DESC LIMIT 1`,
	);
	if (!found) throw Error("fixture: the worship ministry template is not loaded");
	return found.id as string;
}

async function goldenChurch(admin: Database): Promise<boolean> {
	if ((await rows(admin, sql`SELECT 1 FROM plant WHERE id=${PLANT}`)).length) return false;
	const templateVersion = await worshipTemplate(admin);
	await admin.transaction(async (tx) => {
		const run = (q: ReturnType<typeof sql>) => tx.execute(q);
		await seedGolden(tx as never, {
			shiftDays: shiftDays(),
			preview: true,
			shiftHistory: true,
			templateVersion,
		});
		for (const [id, name] of [
			[PLANT, HOPE.church],
			[EMPTY_PLANT, HOPE.empty],
			[OTHER_PLANT, HOPE.other],
		] as const)
			await run(sql`UPDATE plant SET name=${name}, onboarding_completed_at=clock_timestamp() WHERE id=${id}`);
		for (const [id, name] of [
			[ORGANIZATION, HOPE.organization],
			[NETWORK, HOPE.network],
			[GRACE_AUSTIN, HOPE.graceAustin],
		] as const)
			await run(sql`UPDATE organization SET name=${name}, contact_email=NULL WHERE id=${id}`);
		await run(sql`UPDATE invitation SET recipient_email=${address("jordan")} WHERE id=${INVITATION}`);
		await run(sql`UPDATE person SET email=NULL, phone=NULL WHERE id=${byName("Casey Brooks").id}`);
		await run(sql`UPDATE person SET email='delivered+qa-hope-'||split_part(email,'@',1)||'@resend.dev'
			WHERE plant_id IN (${PLANT},${EMPTY_PLANT},${OTHER_PLANT}) AND email IS NOT NULL`);
		for (const [who, user] of users) await run(sql`UPDATE auth_user SET email=${address(who)} WHERE id=${user}`);
		await run(sql`DELETE FROM auth_session WHERE token LIKE 'golden-%'`);
	});
	return true;
}

async function passwords(admin: Database): Promise<string[]> {
	const wrote: string[] = [];
	for (const [who, login] of Object.entries(LOGINS)) {
		const user = ACTOR_SPECS[who as keyof typeof LOGINS].user;
		const known = await rows(admin, sql`SELECT 1 FROM auth_account WHERE user_id=${user} AND provider_id='credential'`);
		if (known.length) continue;
		await admin.execute(sql`INSERT INTO auth_account(user_id,provider_id,provider_account_id,password_hash)
			VALUES(${user},'credential',${user},${await hashPassword(QA_PASSWORD)})`);
		wrote.push(`login ${login}`);
	}
	return wrote;
}

async function redeemer(admin: Database): Promise<boolean> {
	if ((await rows(admin, sql`SELECT 1 FROM plant WHERE id=${REDEEMER}`)).length) return false;
	await admin.transaction(async (tx) => {
		await tx.execute(sql`INSERT INTO plant(id,name,timezone,warning_days,alert_days,digest_weekday,digest_hour,phase,material_revision,
				city,state_province,country,onboarding_completed_at)
			VALUES(${REDEEMER},${HOPE.redeemer},'America/Chicago',7,14,0,16,2,1,'Dallas','TX','US',clock_timestamp())`);
		for (const [n, [name, stage]] of REDEEMER_PEOPLE.entries())
			await tx.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,city,source,created_at,stage,adult_classification,
					commitment_state,pipeline_position,state)
				VALUES(${`5b6d1f0e-0000-4000-8001-0000000001${n}0`},${REDEEMER},${REDEEMER},${name},'Dallas','other',
					clock_timestamp()-interval '30 days',${stage},'unknown','unknown',${n + 1},'live')`);
		await tx.execute(sql`INSERT INTO affiliation(id,plant_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,
				share_ministry_teams,share_wiki,share_activity,shared_findings)
			VALUES('5b6d1f0e-0000-4000-8001-000000000002',${REDEEMER},${ORGANIZATION},clock_timestamp()-interval '30 days',
				true,true,false,false,false,false,false)`);
	});
	return true;
}

export async function seedFixture(admin: Database): Promise<string[]> {
	const done: string[] = [];
	if (await goldenChurch(admin)) done.push(`fixture church ${HOPE.church}`, HOPE.empty, HOPE.other);
	if (await redeemer(admin)) done.push(`${HOPE.redeemer} overseen by ${HOPE.organization}`);
	done.push(...(await passwords(admin)));
	return done;
}

async function switchJohnsons(admin: Database, state: JohnsonState): Promise<string> {
	const [row] = await rows(
		admin,
		sql`SELECT round(extract(epoch FROM due_date::timestamp - ${TASKS.banners.due}::date::timestamp)/86400)::int AS days
			FROM task WHERE id=${taskId("banners")}`,
	);
	if (!row) throw Error(`No ${HOPE.church} on this database; run the QA seed first.`);
	await admin.transaction((tx) => setJohnsonCall((q) => tx.execute(q), state, row.days as number));
	return `Johnson call: ${state}.`;
}

export const interestForm = () => readFileSync(new URL("fixtures/launch-interest-form.csv", import.meta.url), "utf8");

if (import.meta.main) {
	const [action, state, flag, value] = process.argv.slice(2);
	const local = action === "local-johnsons" || action === "local-flag";
	if (action === "local-flag") {
		if (!state || !Object.hasOwn(QA_LOGINS, state) || !flag || flag === "qa-writes" || !value) process.exit(2);
	} else if ((!local && action !== "johnsons") || !(JOHNSON_STATES as readonly string[]).includes(state ?? "")) {
		console.error(`Usage: fixture.ts johnsons ${JOHNSON_STATES.join("|")}`);
		process.exit(2);
	}
	const refusal = databaseRefusal(process.env);
	if (refusal || (local && new URL(process.env.DATABASE_URL!).hostname !== "127.0.0.1")) {
		console.error(`QA fixture refused: ${refusal ?? "Expected loopback Postgres."}`);
		process.exit(2);
	}
	const admin = createDatabase({ connectionString: process.env.DATABASE_URL!, max: 1 });
	try {
		if (local) {
			const { readDriveHeard, readFlags } = await import("../../packages/domain/src/flags/index.ts");
			const id = process.env.EVF_LOCAL_QA_ID;
			if (!id || (await readDriveHeard(admin)).silent || !(await readFlags(admin, null)).value("qa-writes"))
				throw Error("Campaign writes are disabled.");
			refuseWhileStopped(dirname(process.cwd()), id, action);
		}
		if (action === "local-flag") {
			const { runFlag } = await import("../flag/flag.ts");
			const email = QA_LOGINS[state as keyof typeof QA_LOGINS];
			await runFlag(["set", flag!, value!, "--account", email], {
				db: admin,
				target: process.env.EVF_LOCAL_QA_ID!,
				out: console.log,
				err: console.error,
				ci: false,
				evf: () => {
					throw Error("Campaign flags are account-only.");
				},
			});
		} else console.log(await switchJohnsons(admin, state as JohnsonState));
	} finally {
		await closeDatabase(admin);
	}
}
