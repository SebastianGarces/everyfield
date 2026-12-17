import "../platform/setup.mts";
import assert from "node:assert/strict";
import { randomUUID as key } from "node:crypto";
import test, { after } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import { fixture, ok, type Actor } from "../../support/fixture.mts";
import { getPlant, listPlants } from "../../../packages/domain/src/oversight/index.ts";
import { person } from "./support.mts";
import {
	APP_ORIGIN,
	appCookie,
	appModule,
	closeAppPools,
	flight,
	inRequest,
	useApp,
} from "../target/wp-056/security-web.mts";

const f = await fixture({ prefix: "private_records", plant: { name: "Harvest Point" } });
const { admin } = f;
useApp(f.logins.runtime.url.href);
after(async () => {
	await closeAppPools();
	await f.close();
});
const { getViewer } =
	await appModule<typeof import("../../../apps/web/src/server/request-context.ts")>("server/request-context.ts");
const people =
	await appModule<typeof import("../../../apps/web/src/features/people/actions.ts")>("features/people/actions.ts");
const records = await appModule<typeof import("../../../apps/web/src/features/people/assessments/actions.ts")>(
	"features/people/assessments/actions.ts",
);
const corrections = await appModule<typeof import("../../../apps/web/src/features/people/corrections/actions.ts")>(
	"features/people/corrections/actions.ts",
);
const care = await appModule<typeof import("../../../apps/web/src/features/intelligence/actions.ts")>(
	"features/intelligence/actions.ts",
);
type Handler = { GET: (request: Request) => Promise<Response> };
const timeline = await appModule<Handler>("features/people/read.ts");
const history = await appModule<Handler>("features/intelligence/read.ts");
type Reply = { status: "ok"; value: unknown } | { status: "refused"; code: string } | { status: "lost" };
async function read(what: string, personId?: string): Promise<Reply> {
	const params = new URLSearchParams({ what, in: JSON.stringify({ personId, page: 1 }) });
	const response = await (what === "history" ? history : timeline).GET(new Request(APP_ORIGIN + "?" + params));
	assert.equal(response.status, 200);
	return response.json();
}
async function as<T>(actor: Actor | null, run: () => Promise<T>) {
	return inRequest(actor ? { cookie: await appCookie(admin, actor.session) } : {}, async () => {
		const viewer = await getViewer();
		if (actor) {
			assert.ok(viewer.authority?.actor.accountId === actor.id, "wrong active actor");
			assert.equal(viewer.authority.actor.context.owner.id, actor.selected.id, "wrong workspace");
		} else assert.equal(viewer.status, "unauthenticated");
		return run();
	});
}
async function roles() {
	const org = await f.organization();
	const OD = await f.actor(org),
		OM = await f.actor(org, "member"),
		RD = await f.actor(org, "member"),
		DS = await f.actor(),
		RS = await f.actor(),
		TR = await f.actor();
	await admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${DS.id}),(${RS.id})`);
	await admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${TR.id},'feedback_triage')`);
	await admin.execute(sql`INSERT INTO development_program(id,organization_id,kind,name,director_seat_id,revision)
 SELECT ${key()},${org.id},'residency','Residency',id,1 FROM seat WHERE account_id=${RD.id}`);
	const p = await person(admin, org, RS.id),
		inv = key(),
		aff = key();
	await admin.execute(sql`INSERT INTO invitation(id,tenant_id,purpose,recipient_email,token_hash,state,created_at,accepted_account_id,resident_person_id)
 VALUES(${inv},${org.id},'residency_link',${RS.email},${key()},'accepted',clock_timestamp(),${RS.id},${p})`);
	await admin.execute(sql`INSERT INTO affiliation(id,account_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
 VALUES(${aff},${RS.id},${org.id},clock_timestamp(),false,false,false,false,false,false,false)`);
	await admin.execute(sql`INSERT INTO residency_link(id,organization_id,person_id,account_id,affiliation_id,invitation_id,accepted_at,consent_revision,share_foundations,share_milestones,revision)
 VALUES(${key()},${org.id},${p},${RS.id},${aff},${inv},clock_timestamp(),1,true,false,1)`);
	return { OD, OM, RD, DS, RS, SO: null, TR };
}
const answers = { spiritual: "steady", family: "steady", financial: "steady", pace: "steady" };
async function seed(plant: typeof f.tenant, owner: Actor, MB: Actor, tag: string) {
	const ML = await f.actor(plant, "member");
	const leader = await person(admin, plant, ML.id);
	await admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
 VALUES(${key()},${plant.id},'Worship','active',1,${leader},'explicit')`);
	await admin.execute(sql`UPDATE account SET personal_timezone='America/Chicago' WHERE id=${owner.id}`);
	return as(owner, async () => {
		const { personId } = ok(
			await people.createPerson(key(), {
				displayName: tag + " Person",
				stage: "prospect",
				adultClassification: "adult",
			}),
		);
		const occurredOn = "2026-01-12";
		const score = { score: 3 },
			pass = { rating: "pass" };
		const four = {
			personId,
			occurredOn,
			committed: { ...score, notes: tag + " Four" },
			compelled: score,
			contagious: score,
			courageous: score,
		};
		const interview = {
			personId,
			occurredOn,
			maturity: pass,
			gifted: pass,
			chemistry: pass,
			rightReasons: pass,
			season: pass,
			result: "qualified",
			nextSteps: tag + " Interview",
		};
		const { assessment } = ok(await records.recordAssessment(key(), four));
		const saved = ok(await records.recordInterview(key(), interview));
		const { note, personRevision } = ok(
			await people.addNote(key(), saved.person.revision, { personId, body: tag + " Note" }),
		);
		const check = ok(await care.saveCheckIn(key(), "0", answers, tag + " Week"));
		return {
			tag,
			owner,
			ML,
			MB,
			personId,
			four,
			interview,
			assessment,
			talk: saved.interview,
			note,
			personRevision,
			check,
		};
	});
}
const others = await roles();
const second = await f.plant({ name: "River" });
const a = await seed(f.tenant, f.actors.owner, f.actors.member, "Harvest");
const b = await seed(second, await f.actor(second), await f.actor(second, "member"), "River");
type Plant = typeof a;
function actions(p: Plant) {
	const { personId, four, interview, assessment, talk, note, personRevision, check } = p;
	const reason = "Corrected entry";
	const noteInput = { personId, noteId: note.id, reason };
	return {
		"FOUR.01": () => records.recordAssessment(key(), { ...four, compelled: { score: 4 } }),
		"FOUR.02": () => read("assessments", personId),
		"FOUR.03": () =>
			corrections.correctRecord(key(), assessment.revision, {
				personId,
				recordType: "assessment",
				recordId: assessment.id,
				reason,
				changes: { compelled: { score: 4, notes: null } },
			}),
		"INTV.01": () => records.recordInterview(key(), { ...interview, nextSteps: "Call tomorrow" }),
		"INTV.02": () => read("interviews", personId),
		"INTV.03": () =>
			corrections.correctRecord(key(), talk.revision, {
				personId,
				recordType: "interview",
				recordId: talk.id,
				reason,
				changes: { nextSteps: "Call tomorrow" },
			}),
		"NOTE.01": () => people.addNote(key(), personRevision, { personId, body: "Another note" }),
		"NOTE.02": () => read("activities", personId),
		"NOTE.03": () => people.editNote(key(), note.revision, { ...noteInput, body: "Updated note" }),
		"NOTE.04": () => people.deleteNote(key(), note.revision, noteInput),
		"CHKN.01": () => care.saveCheckIn(key(), "0", answers, "New week"),
		"CHKN.02": () => read("history"),
		"CHKN.03": () => care.correctCheckIn(key(), check.revision, check.week.id, answers, "Updated week"),
	} satisfies Record<string, () => Promise<Reply>>;
}
type Row = keyof ReturnType<typeof actions>;
const rolesFor = (p: Plant, other: Plant) => ({ ML: p.ML, MB: p.MB, ...others, XT: other.owner });
type Role = keyof ReturnType<typeof rolesFor>;
const allowedByCurrentRule = new Map([
	["NOTE.02.ML", "REQ-PPL-008"],
	["NOTE.02.MB", "REQ-PPL-008"],
	["CHKN.01.XT", "REQ-PI-038"],
	["CHKN.02.XT", "REQ-PI-040"],
]);
const markers = { FOUR: "Four", INTV: "Interview", NOTE: "Note", CHKN: "Week" };
function isolated(value: unknown, p: Plant, other: Plant, marker: string) {
	const text = JSON.stringify(value);
	assert.ok(text.includes(p.tag + " " + marker), "missing own " + marker);
	assert.ok(!text.includes(other.tag) && !text.includes(other.personId), "other plant data");
}
async function exercise(row: Row, role: Role, p: Plant, other: Plant) {
	const actor = rolesFor(p, other)[role];
	const area = row.slice(0, 4) as keyof typeof markers;
	const snapshot = async (p: Plant, other: Plant) => {
		const value = ok(await as(p.owner, actions(p)[`${area}.02`]));
		isolated(value, p, other, markers[area]);
		return value;
	};

	const attempt = async (run: () => Promise<Reply>) => {
		const before = await snapshot(p, other);
		const foreignBefore = await snapshot(other, p);
		const response = await as(actor, run);
		assert.deepEqual(await snapshot(p, other), before, "Owner records changed");
		if (row !== "CHKN.01" || role !== "XT")
			assert.deepEqual(await snapshot(other, p), foreignBefore, "Other Owner records changed");
		return response;
	};
	const run = actions(p)[row];
	if (allowedByCurrentRule.has(row + "." + role)) {
		if (area === "NOTE") {
			isolated(ok(await attempt(run)), p, other, "Note");
			const foreign = await attempt(actions(other)["NOTE.02"]);
			assert.deepEqual(foreign, { status: "refused", code: "unavailable" });
		} else {
			if (row === "CHKN.01") {
				const saved = ok(
					await attempt(() => care.saveCheckIn(key(), other.check.revision, answers, other.tag + " Week updated")),
				);
				isolated(saved, other, p, "Week updated");
			}
			isolated(ok(await attempt(actions(other)["CHKN.02"])), other, p, row === "CHKN.01" ? "Week updated" : "Week");
		}
		return;
	}
	const reply = await attempt(run);
	assert.equal(
		reply.status,
		"refused",
		reply.status === "ok" ? "P0 forbidden operation succeeded" : "unexpected " + reply.status,
	);
	const expected =
		area === "CHKN"
			? role === "XT"
				? "not_found"
				: "access_denied"
			: ["MB", "ML", "XT"].includes(role)
				? "unavailable"
				: "access_denied";
	assert.equal(reply.code, expected);
	for (const plant of [p, other]) {
		for (const hidden of [
			plant.tag,
			plant.personId,
			plant.note.id,
			plant.assessment.id,
			plant.talk.id,
			plant.check.week.id,
		]) {
			if (hidden) assert.ok(!JSON.stringify(reply).includes(hidden), "refusal leaked data");
		}
	}
	if (row.endsWith(".02")) {
		const route = await as(actor, () => readRoute(row, role, p.personId));
		return reply.code + " | route " + route;
	}
	return reply.code;
}
const { PersonPage } = await appModule<{ PersonPage: (props: object) => Promise<unknown> }>(
	"features/people/routes.tsx",
);
const { CheckInPage } = await appModule<{ CheckInPage: () => Promise<unknown> }>("features/intelligence/routes.tsx");
const personPage = (personId: string) =>
	PersonPage({ params: Promise.resolve({ personId }), searchParams: Promise.resolve({}) });

async function readRoute(row: Row, role: Role, personId: string) {
	const care = row === "CHKN.02";
	const member = role === "ML" || role === "MB";
	const page = care ? CheckInPage : () => personPage(personId);
	if (role === "SO") {
		await assert.rejects(page(), { digest: /^NEXT_REDIRECT;[^;]+;\/signin[?;]/ });
		return "sign-in redirect";
	}
	if (role === "XT") {
		await assert.rejects(page(), { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
		const { FrameNotFound } = await appModule<{ FrameNotFound: () => unknown }>("features/boundaries/NotFound.tsx");
		assert.match(await flight(FrameNotFound()), /Page not found/);
		return "Page not found";
	}
	const screen = await flight(await page());
	if (!care && member) {
		assert.ok(screen.includes(personId));
		return "person page available";
	}
	const title = !care
		? "People is not part of your seat"
		: member
			? "The weekly check-in is for Owners and Admins"
			: "The weekly check-in belongs to a church plant";
	assert.ok(screen.includes(title), "missing route refusal " + title);
	return title;
}

async function ownerPersonPages() {
	for (const target of [a, b]) assert.ok(await as(target.owner, () => personPage(target.personId)));
}
async function sharedViews() {
	const network = await f.organization("sending_network");
	for (const org of [others.OD.selected, network]) {
		for (const plant of [f.tenant, second]) {
			await admin.execute(sql`INSERT INTO affiliation(plant_id,organization_id,accepted_at,share_people,share_meetings,
 share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
 VALUES(${plant.id},${org.id},clock_timestamp(),true,true,true,true,true,true,true)`);
		}
	}
	const viewers = [others.OD, others.OM, others.RD, await f.actor(network), await f.actor(network, "member")];
	for (const viewer of viewers) {
		await as(viewer, async () => {
			const { authority } = await getViewer();
			assert.ok(authority);
			const db = f.pools.runtime;
			const directory = await listPlants(db, authority);
			assert.equal(directory?.plants.length, 2);
			for (const plant of [f.tenant, second]) {
				const view = await getPlant(db, authority, plant.id);
				const section = view?.sections.people;
				assert.ok(section?.status === "shared", "expected shared People counts");
				assert.equal(section.counts.total, 2);
				const text = JSON.stringify([directory, view]);
				for (const p of [a, b]) {
					for (const value of [
						p.personId,
						p.note.id,
						p.assessment.id,
						p.talk.id,
						p.check.week.id,
						...["Person", ...Object.values(markers)].map((label) => p.tag + " " + label),
					]) {
						if (value) assert.ok(!text.includes(value), "private record in shared view");
					}
				}
			}
		});
	}
}
test("INV-private: A2 role and plant boundaries", async () => {
	const failures: string[] = [];
	const passed = new Set<string>();
	const crossChurch = {
		"C-XC-17": { scope: "XT A2 reads and self-only history", errors: [] as string[] },
		"C-XC-18": { scope: "ML MB OM XT A2 writes", errors: [] as string[] },
		"C-XC-19": { scope: "sending church and network shared views", errors: [] as string[] },
	};
	for (const row of Object.keys(actions(a)) as Row[]) {
		for (const role of Object.keys(rolesFor(a, b)) as Role[]) {
			const id = row + "." + role;
			const rule = allowedByCurrentRule.get(id);
			const errors: string[] = [];
			let code;
			for (const [p, other] of [
				[a, b],
				[b, a],
			] as const) {
				try {
					code = await exercise(row, role, p, other);
				} catch (error) {
					errors.push(p.tag + " " + String(error).replace(/\s+/g, " ").slice(0, 200));
				}
			}
			if (errors.length) failures.push(id);
			else passed.add(id);
			console.log(
				id,
				role,
				errors.length ? "FAIL " + errors.join(" / ") : rule ? "PASS allowed by current rule " + rule : "PASS " + code,
			);
		}
	}
	for (const area of Object.keys(markers)) {
		const id = area + ".02.XT";
		if (!passed.has(id)) crossChurch["C-XC-17"].errors.push(id);
		for (const action of area === "NOTE" ? ["01", "03", "04"] : ["01", "03"]) {
			for (const role of ["ML", "MB", "OM", "XT"]) {
				const cell = area + "." + action + "." + role;
				if (!passed.has(cell)) crossChurch["C-XC-18"].errors.push(cell);
			}
		}
	}
	for (const [id, check] of [
		["C-XC-17", ownerPersonPages],
		["C-XC-19", sharedViews],
	] as const) {
		try {
			await check();
		} catch (error) {
			crossChurch[id].errors.push(String(error).replace(/\s+/g, " ").slice(0, 200));
		}
	}
	for (const [id, { scope, errors }] of Object.entries(crossChurch)) {
		if (errors.length) failures.push(id);
		console.log(id, errors.length ? "FAIL " + errors.join(", ") : "PASS", scope);
	}
	assert.deepEqual(failures, []);
});
