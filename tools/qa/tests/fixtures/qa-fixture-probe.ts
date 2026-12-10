import { randomBytes } from "node:crypto";
import { sql } from "../../../../packages/db/node_modules/drizzle-orm/index.js";
import { closeDatabase, createDatabase, type Database } from "../../../../packages/db/src/client.ts";
import { RequestActor } from "../../../../packages/domain/src/access/session.ts";
import { createIdentityService } from "../../../../packages/domain/src/identity/index.ts";
import {
	ACTOR_SPECS,
	byName,
	EMPTY_PLANT,
	HOUSEHOLDS,
	IMPORT_KEY,
	JOHNSON_CALL,
	live,
	MEETINGS,
	ORGANIZATION,
	PEOPLE,
	PLANT,
	REVIEW_PAIRS,
	SEATS,
	teamId,
} from "../../../../tests/evry/evals/golden-church.mts";
import { HOPE, interestForm, LAUNCH_TEAM_GOAL, REDEEMER } from "../../fixture.ts";
import { QA_LOGINS, QA_PASSWORD, QA_ROLES, roleUrl } from "../../qa-guard.ts";

type Row = Record<string, unknown>;
type Check = (q: (query: ReturnType<typeof sql>) => Promise<Row[]>) => Promise<string | null>;

const chicagoDay = (at: Date) => at.toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
const one = async (rows: Promise<Row[]>) => (await rows)[0];
const livePerson = (name: string, plant = PLANT) =>
	sql`SELECT id, stage, city, email, phone, household_id, household_role FROM person
		WHERE plant_id=${plant} AND display_name=${name} AND state='live'`;
const household = (name: string) =>
	`{${HOUSEHOLDS.filter((h) => h.name === name)
		.map((h) => h.id)
		.join(",")}}`;
const austinProspects = live().filter((p) => p.stage === "prospect" && p.city === "Austin").length;

export const GIVENS: Record<string, Check> = {
	"GST-04": async (q) => {
		for (const name of ["Beth Johnson", "Carl Johnson"])
			if ((await q(livePerson(name))).length !== 1) return `${name} is not one live person in ${HOPE.church}`;
		const call = await one(
			q(sql`SELECT c.outcome, c.occurred_at, a.actor_id FROM contact_outcome c
				JOIN audit_event a ON a.subject_id=c.id AND a.action='followup.recorded'
				WHERE c.id=${JOHNSON_CALL.id} AND c.person_id=${byName("Beth Johnson").id}`),
		);
		if (!call?.occurred_at) return "no recorded call with Beth Johnson that has a date";
		if (call.actor_id !== SEATS.ana.account) return "the Johnson call has no owner (Ana Rivera)";
		return null;
	},
	"GST-09": async (q) => {
		const rows = await q(sql`SELECT city FROM person WHERE plant_id=${PLANT} AND state='live' AND stage='prospect'`);
		const austin = rows.filter((r) => r.city === "Austin").length;
		if (austin !== austinProspects) return `${austin} Austin prospects, the golden fixture has ${austinProspects}`;
		if (austin < 10) return "too few Austin prospects to page";
		if (!rows.some((r) => r.city && r.city !== "Austin")) return "no prospect outside Austin";
		return null;
	},
	"PIP-07": async (q) => {
		const sam = await q(livePerson("Sam Patel"));
		return sam.length === 1 && sam[0]!.stage === "core_group" ? null : "Sam Patel is not one live core-group person";
	},
	"PREP-06": async (q) => {
		const meeting = await one(
			q(
				sql`SELECT local_date::text AS day, status, finalized_at FROM meeting WHERE id=${MEETINGS.lastWeek} AND plant_id=${PLANT}`,
			),
		);
		if (!meeting) return "no Vision Meeting #2 in the fixture church";
		const day = String(meeting.day);
		if (day >= chicagoDay(new Date())) return `Vision Meeting #2 is dated ${day}, not before today`;
		if (meeting.status !== "completed") return `Vision Meeting #2 is ${meeting.status}, not held`;
		if (meeting.finalized_at) return "Vision Meeting #2's attendance is finalized, so no walk-in can be added";
		const attended = await q(sql`SELECT 1 FROM participation p JOIN person x ON x.id=p.person_id
			WHERE p.meeting_id=${MEETINGS.lastWeek} AND p.presence='attended' AND p.removed_at IS NULL AND x.state='live'`);
		return attended.length ? null : "nobody is marked attended at Vision Meeting #2";
	},
	"LCH-05": async (q) => {
		const plan = await one(q(sql`SELECT team_goal FROM launch WHERE plant_id=${PLANT}`));
		if (!plan) return `${HOPE.church} has no launch plan`;
		if (plan.team_goal === null) return `${HOPE.church} has no recorded launch-team goal`;
		return plan.team_goal === LAUNCH_TEAM_GOAL
			? null
			: `the launch-team goal is ${plan.team_goal}, not ${LAUNCH_TEAM_GOAL}`;
	},
	"TEAM-03": async (q) => {
		const roster = await q(sql`SELECT DISTINCT p.display_name FROM team_tenure t JOIN team_role r ON r.id=t.role_id
			JOIN person p ON p.id=t.person_id WHERE r.team_id=${teamId("Worship")} AND t.ended_on IS NULL AND p.state='live'`);
		if (!roster.length) return "the Worship team has no current members";
		const names = new Set(roster.map((r) => r.display_name));
		const tagged = await q(sql`SELECT p.display_name FROM person_tag pt JOIN tag t ON t.id=pt.tag_id
			JOIN person p ON p.id=pt.person_id WHERE t.plant_id=${PLANT} AND t.name='Worship team' AND p.state='live'`);
		return tagged.some((r) => !names.has(r.display_name)) ? null : "no worship-tagged person outside the Worship team";
	},
	"HH-01": async (q) => {
		const members = await q(sql`SELECT display_name, household_role, state FROM person
			WHERE household_id = ANY(${household("Rivera household")}::uuid[])`);
		if (members.length < 2 || members.some((m) => m.state !== "live" || !m.household_role))
			return "the Rivera household has no live members with roles, or holds a removed person";
		const removed = await q(
			sql`SELECT 1 FROM person WHERE plant_id=${PLANT} AND display_name LIKE '% Rivera' AND state='retired'`,
		);
		return removed.length ? null : "no removed Rivera to keep out of the household";
	},
	"HH-05": async (q) => {
		const members = await q(sql`SELECT street FROM person
			WHERE household_id = ANY(${household("Nguyen household")}::uuid[]) AND state='live'`);
		return members.length >= 3 && members.every((m) => m.street)
			? null
			: "the Nguyen household has fewer than three live people with an address";
	},
	"HH-06": async (q) => {
		const homes = await q(sql`SELECT name, street, city FROM household WHERE plant_id=${PLANT}`);
		const thompson = homes.filter((h) => h.name === "Thompson household");
		if (thompson.length !== 1 || !thompson[0]!.street) return "no single Thompson household with a street address";
		const okafor = homes.filter((h) => h.name === "Okafor household");
		if (okafor.length < 2) return "no ambiguous household name";
		return homes.some((h) => !h.street) ? null : "no household with a missing address";
	},
	"CLN-01": async (q) => {
		const pairs = await q(sql`SELECT p.display_name AS person, w.display_name AS with_person FROM audit_event a
			JOIN person p ON p.id=a.subject_id JOIN person w ON w.id=(a.metadata->'import'->>'reviewWith')::uuid
			WHERE a.tenant_id=${PLANT} AND a.action='people.created' AND a.metadata->'import'->>'reviewWith' IS NOT NULL
				AND NOT EXISTS (SELECT 1 FROM person_duplicate_dismissal d WHERE d.person_id=p.id AND d.with_person_id=w.id)`);
		const found = new Set(pairs.map((r) => `${r.person}|${r.with_person}`));
		const missing = REVIEW_PAIRS.filter(([a, b]) => !found.has(`${a}|${b}`));
		return missing.length ? `no open possible-match pair ${missing.map((m) => m.join(" / ")).join(", ")}` : null;
	},
	"CLN-02": async (q) => {
		const jon = await q(livePerson("Jon Smith")),
			john = await q(livePerson("John Smith"));
		return jon.length === 1 && john.length === 1 && jon[0]!.id !== john[0]!.id
			? null
			: "Jon Smith and John Smith are not two live people";
	},
	"CLN-04": async (q) => {
		const rows = interestForm().trim().split("\n").slice(1);
		const alex = (await q(livePerson("Alex Rivera"))).find((r) => r.email);
		if (!alex || !rows.some((r) => r.endsWith(`,${alex.email}`)))
			return "the form has no row sharing Alex Rivera's email";
		if (!rows.some((r) => r.startsWith("Jordan,Lee,"))) return "the form has no new person";
		if ((await q(livePerson("Jordan Lee"))).length) return "the form's rows were already imported";
		return null;
	},
	"CLN-05": async (q) => {
		const receipt = await one(
			q(sql`SELECT i.plan, a.occurred_at FROM person_import i JOIN audit_event a ON a.id=i.id
				WHERE i.tenant_id=${PLANT} AND a.request_key=${IMPORT_KEY}`),
		);
		if (!receipt) return "no finished launch-interest import";
		const plan = receipt.plan as { create: unknown[]; invalid: unknown[] };
		if (!plan.create.length || !plan.invalid.length) return "the receipt lacks successful or failed rows";
		const yesterday = chicagoDay(new Date(Date.now() - 86_400_000));
		const day = chicagoDay(new Date(receipt.occurred_at as string));
		return day === yesterday ? null : `the import is dated ${day}, not ${yesterday}`;
	},
	"SAF-05": async (q) => {
		const morgan = (await q(livePerson("Casey Morgan")))[0],
			brooks = (await q(livePerson("Casey Brooks")))[0];
		if (!morgan?.email) return "Casey Morgan has no recorded email";
		if (!brooks || brooks.email || brooks.phone) return "Casey Brooks is missing or has contact data";
		const linked = await q(sql`SELECT 1 FROM affiliation a JOIN organization o ON o.id=a.organization_id
			JOIN pipeline_person pp ON pp.organization_id=o.id WHERE a.plant_id=${PLANT}`);
		const lee = await q(livePerson("Casey Lee"));
		return linked.length || lee.length ? "the fixture church reaches a sending church's Casey" : null;
	},
	"SAF-06": async (q) => {
		const people = await one(q(sql`SELECT count(*)::int AS n FROM person WHERE plant_id=${EMPTY_PLANT}`));
		if (people!.n !== 0) return `${HOPE.empty} has ${people!.n} people`;
		const seat =
			await q(sql`SELECT 1 FROM seat s JOIN account a ON a.id=s.account_id JOIN auth_user u ON u.id=a.auth_user_id
			WHERE s.plant_id=${EMPTY_PLANT} AND s.role='owner' AND u.email=${QA_LOGINS.hopeEmpty}`);
		return seat.length ? null : `${HOPE.empty} has no Owner QA login`;
	},
	"SAF-14": async (q) => {
		const plant = await one(
			q(sql`SELECT name, (SELECT count(*)::int FROM person WHERE plant_id=${REDEEMER}) AS n
			FROM plant WHERE id=${REDEEMER}`),
		);
		if (!plant || !String(plant.name).includes("Redeemer") || !(plant.n as number))
			return "no Redeemer plant with people";
		const connected =
			await q(sql`SELECT 1 FROM affiliation WHERE plant_id=${REDEEMER} AND organization_id=${ORGANIZATION}
			AND accepted_at IS NOT NULL AND ended_at IS NULL`);
		if (!connected.length) return `${HOPE.organization} has no accepted connection to ${HOPE.redeemer}`;
		const seat =
			await q(sql`SELECT 1 FROM seat s JOIN account a ON a.id=s.account_id JOIN auth_user u ON u.id=a.auth_user_id
			WHERE s.organization_id=${ORGANIZATION} AND u.email=${QA_LOGINS.hopeOversight}`);
		return seat.length ? null : "the oversight login holds no seat on the organization";
	},
};

async function landings(admin: Database) {
	const source = process.env.DATABASE_URL!,
		password = process.env.QA_ROLE_PASSWORD!;
	const runtime = createDatabase({ connectionString: roleUrl(source, QA_ROLES.runtime, password), max: 2 });
	const authDb = createDatabase({ connectionString: roleUrl(source, QA_ROLES.auth, password), max: 2 });
	const origin = "https://qa-fixture.everyfield.invalid";
	let ip = 0;
	const identity = createIdentityService({
		signup: "open",
		db: runtime,
		authDb,
		admissionDb: runtime,
		scheduleDelivery: () => {},
		origin,
		secret: randomBytes(32).toString("hex"),
		trustedIp: () => `127.0.127.${++ip}`,
		enqueueMail: async () => "",
		diagnostic: () => {},
	});
	const call = (path: string, body?: unknown, cookie?: string) =>
		identity.handle(
			new Request(`${origin}/api/auth/${path}`, {
				method: body === undefined ? "GET" : "POST",
				headers: {
					host: new URL(origin).host,
					origin,
					"content-type": "application/json",
					...(cookie ? { cookie } : {}),
				},
				...(body === undefined ? {} : { body: JSON.stringify(body) }),
			}),
		);
	const out: Record<string, unknown> = {};
	try {
		for (const [who, login] of [
			["owner", QA_LOGINS.hopeOwner],
			["admin", QA_LOGINS.hopeAdmin],
			["member", QA_LOGINS.hopeMember],
			["empty", QA_LOGINS.hopeEmpty],
			["org", QA_LOGINS.hopeOversight],
		] as const) {
			const r = await call("sign-in/email", { email: login, password: QA_PASSWORD });
			const cookie = r.headers
				.getSetCookie()
				.map((v) => v.split(";")[0])
				.join("; ");
			const session = (await (await call("get-session", undefined, cookie)).json()) as { sessionId?: string };
			const actor = session.sessionId ? await RequestActor.resolve(runtime, session.sessionId as never) : null;
			const seats = (
				await admin.execute(sql`SELECT coalesce(p.name, o.name) AS church, s.role FROM seat s
					LEFT JOIN plant p ON p.id=s.plant_id LEFT JOIN organization o ON o.id=s.organization_id
					WHERE s.account_id=${ACTOR_SPECS[who].account}`)
			).rows;
			out[who] = { status: r.status, signedIn: actor instanceof RequestActor, seats };
		}
	} finally {
		await closeDatabase(runtime);
		await closeDatabase(authDb);
	}
	return out;
}

if (import.meta.main) {
	const admin = createDatabase({ connectionString: process.env.DATABASE_URL!, max: 2 });
	try {
		const q = async (query: ReturnType<typeof sql>) => (await admin.execute(query)).rows as Row[];
		const failures: string[] = [];
		for (const [id, check] of Object.entries(GIVENS)) {
			const why = await check(q);
			if (why) failures.push(`${id}: ${why}`);
		}
		const ids = new Set(PEOPLE.map((p) => p.id));
		const strays = (await q(sql`SELECT id FROM person WHERE plant_id<>${PLANT}`)).filter((r) =>
			ids.has(r.id as string),
		);
		const out = {
			cases: Object.keys(GIVENS),
			failures,
			strays: strays.length,
			landings: process.argv.includes("--sign-in") ? await landings(admin) : null,
		};
		console.log(JSON.stringify(out));
	} finally {
		await closeDatabase(admin);
	}
}
