import { createServer } from "node:net";
import { once } from "node:events";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { createIdentityService } from "../../../packages/domain/src/identity/index.ts";
import { createOnboardingProducer } from "../../../packages/domain/src/onboarding/index.ts";
import { peopleWriter } from "../../../packages/domain/src/people/index.ts";
import { randomUUID } from "node:crypto";
import { configurePeopleBucket, dropSeed, openSeedEnvironment, writeFixture } from "../seed-env.mts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";

const PASSWORD = "People-preview-pass-1";

async function up(origin: string) {
	const env = await openSeedEnvironment(origin);
	const { admin, runtime, authDb, secret } = env;
	let ip = 1;
	const identity = createIdentityService({
		signup: "open",
		db: runtime,
		authDb,
		admissionDb: runtime,
		scheduleDelivery: () => {},
		origin,
		secret,
		trustedIp: () => env.loopback("people", ip),
		enqueueMail: async () => randomUUID(),
		diagnostic: () => {},
	});
	const host = new URL(origin).host;
	const call = async (path: string, body?: unknown, cookie?: string) =>
		identity.handle(
			new Request(`${origin}/api/auth/${path}`, {
				method: body === undefined ? "GET" : "POST",
				headers: { host, origin, "content-type": "application/json", ...(cookie ? { cookie } : {}) },
				...(body === undefined ? {} : { body: JSON.stringify(body) }),
			}),
		);
	const cookieOf = (r: Response) =>
		r.headers
			.getSetCookie()
			.map((v) => v.split(";")[0])
			.join("; ");

	async function account(name: string, email: string, kind = "plant_precreation") {
		ip++;
		const r = await call("register", {
			kind,
			name,
			email,
			password: PASSWORD,
			requestKey: randomUUID(),
		});
		if (!r.ok) throw Error(`register ${email}: ${r.status} ${await r.text()}`);
		await admin.execute(sql`UPDATE auth_user SET email_verified=true WHERE email=${email}`);
		await admin.execute(
			sql`UPDATE account SET registration_state='active' WHERE auth_user_id=(SELECT id FROM auth_user WHERE email=${email})`,
		);
		const signedIn = await call("sign-in/email", { email, password: PASSWORD });
		if (!signedIn.ok) throw Error(`sign in ${email}: ${signedIn.status}`);
		const cookie = cookieOf(signedIn);
		const session = (await (await call("get-session", undefined, cookie)).json()) as {
			status: string;
			accountId: string;
			sessionId: string;
		};
		if (session.status !== "active") throw Error(`session ${email}: ${session.status}`);
		return { cookie, accountId: session.accountId, sessionId: session.sessionId, email };
	}

	const owner = await account("Daniel Reyes", "owner@people-preview.example.test");

	const noop = async () => {};
	const onboarding = createOnboardingProducer({ relationships: noop, enqueue: noop });
	async function createPlant(owner: Awaited<ReturnType<typeof account>>, name: string) {
		const created = await gatedTransaction(runtime, (tx) =>
			onboarding.createPlant(
				tx,
				{
					session: owner.sessionId,
					selected: { kind: "account", id: owner.accountId },
				} as never,
				{
					requestKey: randomUUID(),
					expectedRevision: "1",
					input: { name, locality: { city: "Austin" }, timeZone: "America/Chicago", confirmed: true },
				} as never,
			),
		);
		if (created.status !== "ok") throw Error("createPlant: " + JSON.stringify(created));
		return (created.value as { plant: { kind: "plant"; id: string } }).plant;
	}
	const plant = await createPlant(owner, "Harvest Point");

	const ctx = { session: owner.sessionId, selected: plant } as never;
	const write = <T,>(run: (tx: unknown) => Promise<T>) => gatedTransaction(runtime, (tx) => run(tx));
	const people: Record<string, { id: string; revision: string }> = {};
	const names: [string, string, string | null][] = [
		["Maria Santos", "interviewed", "maria@example.test"],
		["James Okafor", "following_up", "james@example.test"],
		["Ana Lee", "core_group", "ana@example.test"],
		["Tom Baker", "leader", null],
		["Kim Wu", "attendee", null],
		["Rosa Bennett", "launch_team", "rosa@example.test"],
		["Eli Park", "prospect", null],
		["Sara Nunez", "prospect", "sara@example.test"],
		["Leo Pratt", "attendee", null],
		["Mia Hall", "following_up", null],
		["David Kim", "interviewed", null],
	];
	for (let i = 0; names.length < 30; i++) names.push([`Guest ${String(i + 1).padStart(2, "0")}`, "prospect", null]);
	for (const [displayName, stage, email] of names) {
		const r = await write((tx) =>
			peopleWriter.createPerson(tx as never, ctx, {
				requestKey: randomUUID(),
				input: { displayName, stage, email, source: displayName === "Maria Santos" ? "vision_meeting" : "other" },
			} as never),
		);
		if (r.status !== "ok") throw Error(`create ${displayName}: ` + JSON.stringify(r));
		people[displayName] = { id: r.value.person.id, revision: r.value.person.revision };
	}

	const actors: Record<string, string> = { OW: owner.cookie };
	async function actor(code: string, name: string, kind = "plant_precreation") {
		const a = await account(name, code.toLowerCase() + "@people-preview.example.test", kind);
		actors[code] = a.cookie;
		return a;
	}
	const manager = await actor("AD", "Plant Admin");
	const member = await actor("MB", "Plant Member");
	const lead = await actor("ML", "Team Lead");
	await admin.execute(sql`INSERT INTO seat(account_id,plant_id,role,accepted_at) VALUES
(${manager.accountId},${plant.id},'admin',now()),
(${member.accountId},${plant.id},'member',now()),
(${lead.accountId},${plant.id},'member',now())`);
	const leader = randomUUID();
	await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
		commitment_state,pipeline_position,state,created_at,linked_account_id) VALUES(${leader},${plant.id},${plant.id},'Team Lead',
		'other','leader','adult','unknown','100','live',clock_timestamp(),${lead.accountId})`);
	await admin.execute(sql`INSERT INTO team(plant_id,name,state,sort_order,leader_person_id,leader_source)
		VALUES(${plant.id},'Welcome','active',1,${leader},'explicit')`);
	await createPlant(await actor("XT", "Other Owner"), "Other Plant");
	const church = randomUUID();
	const director = randomUUID();
	const churchOwner = await actor("OD", "Church Director");
	const staff = await actor("OM", "Church Staff");
	const residency = await actor("RD", "Residency Director");
	await admin.execute(sql`INSERT INTO organization(id,kind,name,timezone,material_revision)
VALUES(${church},'sending_church','Sending Church','America/Chicago',1)`);
	await admin.execute(sql`INSERT INTO seat(id,account_id,organization_id,role,accepted_at) VALUES
(${randomUUID()},${churchOwner.accountId},${church},'owner',now()),
(${randomUUID()},${staff.accountId},${church},'member',now()),
(${director},${residency.accountId},${church},'member',now())`);
	await admin.execute(sql`INSERT INTO development_program(id,organization_id,kind,name,director_seat_id,revision)
		VALUES(${randomUUID()},${church},'residency','Residency',${director},1)`);
	await admin.execute(sql`INSERT INTO affiliation(plant_id,organization_id,accepted_at,share_people,share_meetings,
		share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
		VALUES(${plant.id},${church},now(),true,false,false,false,false,false,false)`);
	const triager = await actor("TR", "Feedback Triager");
	await admin.execute(
		sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.accountId},'feedback_triage')`,
	);
	const planter = await actor("DS", "Discovery Planter", "discovery");
	const resident = await actor("RS", "Linked Resident", "discovery");
	await admin.execute(
		sql`INSERT INTO discovery(account_id) VALUES(${planter.accountId}),(${resident.accountId}) ON CONFLICT (account_id) DO NOTHING`,
	);
	const link = randomUUID(),
		person = randomUUID(),
		invitation = randomUUID();
	await admin.execute(sql`INSERT INTO affiliation(id,account_id,organization_id,accepted_at,share_people,share_meetings,
		share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
		VALUES(${link},${resident.accountId},${church},now(),false,false,false,false,false,false,false)`);
	await admin.execute(sql`INSERT INTO person(id,tenant_id,organization_id,display_name,source,state,linked_account_id,created_at,revision)
		VALUES(${person},${church},${church},'Linked Resident','other','live',${resident.accountId},now(),1)`);
	await admin.execute(sql`INSERT INTO invitation(id,tenant_id,purpose,recipient_email,token_hash,state,created_at,accepted_account_id,resident_person_id)
		VALUES(${invitation},${church},'residency_link',${resident.email},${randomUUID()},'accepted',now(),${resident.accountId},${person})`);
	await admin.execute(sql`INSERT INTO residency_link(id,organization_id,person_id,account_id,affiliation_id,invitation_id,
		accepted_at,consent_revision,revision) VALUES(${randomUUID()},${church},${person},${resident.accountId},${link},${invitation},now(),1,1)`);
	const probe = createServer().listen(0, "127.0.0.1");
	await once(probe, "listening");
	const address = probe.address();
	probe.close();
	if (!address || typeof address === "string") throw Error("Expected a loopback port");
	const fixture = writeFixture("people", env.schema, {
		origin,
		bucketPort: configurePeopleBucket(address.port),
		actors,
		plant: plant.id,
		owner: { cookie: owner.cookie, accountId: owner.accountId },
		people: Object.fromEntries(Object.entries(people).map(([k, v]) => [k, v.id])),
	});
	await env.close();
	console.log(JSON.stringify({ schema: env.schema, fresh: env.fresh, fixture }));
}

const [action, arg] = process.argv.slice(2);
if (action === "up" && arg) await up(arg.replace(/\/$/, ""));
else if (action === "down") console.log(JSON.stringify(await dropSeed("people")));
else throw Error("Usage: seed.mts up <preview-url> | down");
