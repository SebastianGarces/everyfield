import "../platform/setup.mts";
import assert from "node:assert/strict";
import { randomUUID as key } from "node:crypto";
import { createRequire } from "node:module";
import test, { after } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import { fixture, ok, type Actor } from "../../support/fixture.mts";
import { assessmentsResult, interviewsResult } from "../../../packages/contracts/src/people/index.ts";
import { person } from "./support.mts";
import {
	APP_ORIGIN,
	appCookie,
	appModule,
	closeAppPools,
	flight,
	html,
	inRequest,
	useApp,
} from "../target/wp-056/security-web.mts";

await import(createRequire(new URL("../../../packages/domain/package.json", import.meta.url)).resolve("tsx/esm"));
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
type Handler = { GET: (request: Request) => Promise<Response> };
const timeline = await appModule<Handler>("features/people/read.ts");
type Reply = { status: "ok"; value: unknown } | { status: "refused"; code: string } | { status: "lost" };
async function read(what: "assessments" | "activities" | "interviews", personId: string): Promise<Reply> {
	const params = new URLSearchParams({ what, in: JSON.stringify({ personId, page: 1 }) });
	const response = await timeline.GET(new Request(APP_ORIGIN + "?" + params));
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
	const ML = await f.actor(f.tenant, "member");
	const leader = await person(admin, f.tenant, ML.id);
	await admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
 VALUES(${key()},${f.tenant.id},'Worship','active',1,${leader},'explicit')`);
	return {
		ML,
		MB: f.actors.member,
		OD,
		OM,
		RD,
		DS,
		RS,
		XT: await f.actor(await f.plant({ name: "River" })),
		SO: null,
		TR,
	};
}
const { PersonPage } = await appModule<{ PersonPage: (props: object) => Promise<unknown> }>(
	"features/people/routes.tsx",
);
const personPage = (personId: string) =>
	PersonPage({ params: Promise.resolve({ personId }), searchParams: Promise.resolve({}) });

const { owner } = f.actors;
async function createPerson(displayName: string) {
	return ok(
		await as(owner, () => people.createPerson(key(), { displayName, stage: "prospect", adultClassification: "adult" })),
	).personId;
}
function entry(personId: string, label: string) {
	return {
		personId,
		occurredOn: "2026-01-12",
		committed: { score: 2, notes: label + " commitment" },
		compelled: { score: 3, notes: label + " motivation" },
		contagious: { score: 4, notes: label + " outreach" },
		courageous: { score: 5, notes: label + " courage" },
	};
}
async function history(actor: Actor, personId: string) {
	return assessmentsResult.parse(ok(await as(actor, () => read("assessments", personId))));
}
function interviewInput(personId: string, nextSteps: string) {
	const pass = { rating: "pass" };
	return {
		personId,
		occurredOn: "2026-01-12",
		maturity: pass,
		gifted: pass,
		chemistry: pass,
		rightReasons: pass,
		season: pass,
		result: "qualified",
		nextSteps,
	};
}

async function interviewHistory(actor: Actor, personId: string) {
	return interviewsResult.parse(ok(await as(actor, () => read("interviews", personId))));
}

const personId = await createPerson("Harvest Person");
const known = entry(personId, "Harvest");
const { assessment } = ok(await as(owner, () => records.recordAssessment(key(), known)));
const original = interviewInput(personId, "Arrange a private follow-up");
const { interview } = ok(await as(owner, () => records.recordInterview(key(), original)));
const baseline = await interviewHistory(owner, personId);
assert.deepEqual(baseline.items, [interview]);
assert.match(JSON.stringify(ok(await as(owner, () => read("activities", personId)))), /interview_recorded/);
const seats = await roles();
const labels: Record<string, string> = {
	ML: "Member who leads a team",
	MB: "Member",
	OD: "Organization director",
	OM: "Organization staff member",
	RD: "Residency director",
	DS: "Discovery planter",
	RS: "Linked resident",
	XT: "Another plant's Owner",
	SO: "Signed-out visitor",
	TR: "Feedback triager",
};

for (const [label, actor] of [
	["Owner", owner],
	["Admin", f.actors.admin],
] as const) {
	test(`INV-private: ${label} records and reopens all four C's`, async () => {
		const personId = await createPerson(label + " Person");
		const input = entry(personId, label);
		const { assessment } = ok(await as(actor, () => records.recordAssessment(key(), input)));
		const reopened = await history(actor, personId);
		assert.partialDeepStrictEqual(reopened.latest, { ...input, id: assessment.id });
		const page = await as(actor, () => personPage(personId));
		const rendered = await html(page as Parameters<typeof html>[0], "/people/" + personId);
		const visible = rendered.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
		for (const [name, lens] of Object.entries({
			Committed: input.committed,
			Compelled: input.compelled,
			Contagious: input.contagious,
			Courageous: input.courageous,
		})) {
			assert.ok(visible.includes(`${name} ${lens.score} of 5 ${lens.notes}`));
		}
		assert.match(visible, /assessment recorded/);
		assert.match(rendered, /Record a 4 C/);
		assert.match(JSON.stringify(ok(await as(actor, () => read("activities", personId)))), /assessment_recorded/);
	});
	test(`INV-private: ${label} records and reopens a person's interview`, async () => {
		const id = await createPerson(label + " Interviewee");
		const data = interviewInput(id, label + " follow-up");
		const saved = ok(await as(actor, () => records.recordInterview(key(), data)));
		const reopened = await interviewHistory(actor, id);
		assert.deepEqual(reopened.items, [saved.interview]);
		assert.partialDeepStrictEqual(reopened.latest, data);
		const page = await as(actor, () => personPage(id));
		const rendered = await html(page as Parameters<typeof html>[0], "/people/" + id);
		assert.ok(rendered.includes(data.nextSteps));
		assert.ok((await flight(page)).includes(saved.interview.id));
	});
}
async function screen(role: string, actor: Actor | null, personId: string) {
	return as(actor, async () => {
		const page = personPage(personId);
		if (role === "SO") {
			await assert.rejects(page, { digest: /^NEXT_REDIRECT;[^;]+;\/signin[?;]/ });
			return "";
		}
		if (role === "XT") {
			await assert.rejects(page, { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
			const { FrameNotFound } = await appModule<{ FrameNotFound: () => unknown }>("features/boundaries/NotFound.tsx");
			const message = await flight(FrameNotFound());
			assert.match(message, /Page not found/);
			return message;
		}
		const element = await page;
		const payload = await flight(element);
		if (role === "ML" || role === "MB") {
			assert.ok(payload.includes(personId));
			const rendered = await html(element as Parameters<typeof html>[0], "/people/" + personId);
			assert.match(rendered, /Harvest Person/);
			assert.doesNotMatch(rendered + payload, /Record (a|the) 4 C|Committed|Compelled|Contagious|Courageous/i);
			return rendered + payload;
		}
		assert.match(payload, /People is not part of your seat/);
		return payload;
	});
}
async function recordedInterview(label: string) {
	const personId = await createPerson("Harvest Person " + label);
	const { interview } = ok(
		await as(owner, () => records.recordInterview(key(), interviewInput(personId, "Visit next week"))),
	);
	const reopen = (actor: Actor) => interviewHistory(actor, personId);
	const correct = (actor: Actor | null) =>
		as(actor, () =>
			corrections.correctRecord(key(), interview.revision, {
				personId,
				recordType: "interview",
				recordId: interview.id,
				reason: "Corrected entry",
				changes: { nextSteps: "Call tomorrow" },
			}),
		);
	return { personId, interview, reopen, correct };
}

for (const [role, actor] of Object.entries(seats)) {
	const member = role === "ML" || role === "MB";
	const denial = { status: "refused", code: member || role === "XT" ? "unavailable" : "access_denied" };
	const readDenial = denial.code === "access_denied" ? { ...denial, route: true } : denial;
	test(`INV-private: FOUR.01.${role} cannot record 4 C's`, async () => {
		const before = await history(owner, personId);
		assert.equal(before.latest?.id, assessment.id);
		assert.doesNotMatch(await screen(role, actor, personId), /Record (a|the) 4 C/i);
		const reply = await as(actor, () => records.recordAssessment(key(), entry(personId, role)));
		assert.deepEqual(await history(owner, personId), before);
		assert.deepEqual(reply, denial);
	});
	test(`INV-private: FOUR.02.${role} cannot see 4 C's or their activity`, async () => {
		assert.partialDeepStrictEqual((await history(owner, personId)).latest, { ...known, id: assessment.id });
		assert.deepEqual(await as(actor, () => read("assessments", personId)), readDenial);
		const activities = await as(actor, () => read("activities", personId));
		if (member) ok(activities);
		else assert.deepEqual(activities, readDenial);
		const text = (await screen(role, actor, personId)) + JSON.stringify(activities);
		assert.ok(!text.includes(assessment.id));
		assert.doesNotMatch(
			text,
			/assessment_recorded|assessment recorded|Harvest (commitment|motivation|outreach|courage)|4 C(?:['’]|&#x27;)/i,
		);
	});
	test(`INV-private: INTV.01.${role} ${labels[role]} cannot record an interview or change saved interviews`, async () => {
		const result = await as(actor, () => records.recordInterview(key(), interviewInput(personId, "Call tomorrow")));
		assert.deepEqual(result, denial);
		assert.deepEqual(await interviewHistory(owner, personId), baseline);
	});
	test(`INV-private: INTV.02.${role} ${labels[role]} cannot see interview details or the Interview recorded event`, async () => {
		assert.deepEqual(await interviewHistory(owner, personId), baseline);
		assert.deepEqual(await as(actor, () => read("interviews", personId)), readDenial);
		const activities = await as(actor, () => read("activities", personId));
		if (member) assert.partialDeepStrictEqual(ok(activities), { personId });
		else assert.deepEqual(activities, readDenial);
		const text = (await screen(role, actor, personId)) + JSON.stringify(activities);
		assert.ok(!text.includes(interview.id) && !text.includes(original.nextSteps));
		assert.doesNotMatch(text, /interview_recorded|Interview recorded|Record an interview/i);
	});
	test(`INV-interview: INTV.03.${role} cannot correct the interview and it stays unchanged`, async () => {
		const { personId, interview, reopen, correct } = await recordedInterview(role);
		const before = await reopen(owner);
		assert.equal(before.latest?.id, interview.id);
		assert.doesNotMatch(await screen(role, actor, personId), /More actions|Edit a record/);
		assert.deepEqual(await correct(actor), denial);
		assert.deepEqual(await reopen(owner), before);
	});
}

for (const [label, actor] of [
	["Owner", owner],
	["Admin", f.actors.admin],
] as const) {
	test(`INV-interview: ${label} sees the saved correction on the recorded interview`, async () => {
		const { personId, interview, reopen, correct } = await recordedInterview(label);
		assert.equal(interview.nextSteps, "Visit next week");
		ok(await correct(actor));
		const saved = await reopen(actor);
		assert.equal(saved.latest?.id, interview.id);
		assert.equal(saved.latest.nextSteps, "Call tomorrow");
		const page = await as(actor, () => personPage(personId));
		const screen = await html(page as Parameters<typeof html>[0], "/people/" + personId);
		assert.match(screen, /More actions/);
		assert.ok(screen.includes("Call tomorrow"));
	});
}

const care = await appModule<typeof import("../../../apps/web/src/features/intelligence/actions.ts")>(
	"features/intelligence/actions.ts",
);
const checkInHistory = await appModule<Handler>("features/intelligence/read.ts");
const answers = { spiritual: "steady", family: "steady", financial: "steady", pace: "steady" };
type ClientScreen = Parameters<typeof html>[0];
const { CheckInPage } = await appModule<{ CheckInPage: (props: object) => Promise<ClientScreen> }>(
	"features/intelligence/routes.tsx",
);
const { SignInPage } = await appModule<{ SignInPage: (props: object) => Promise<ClientScreen> }>(
	"features/identity/routes.tsx",
);
const { run } = await appModule<typeof import("../../../apps/web/src/features/intelligence/server.ts")>(
	"features/intelligence/server.ts",
);

const { ML, MB, XT } = seats;
await admin.execute(sql`UPDATE seat SET role='admin',revision=revision+1 WHERE account_id IN (${ML.id},${MB.id})`);

async function readCheckIns(author?: string) {
	const params = new URLSearchParams({ what: "history", in: JSON.stringify({ page: 1, author }) });
	const response = await checkInHistory.GET(new Request(APP_ORIGIN + "?" + params));
	assert.equal(response.status, 200);
	return response.json();
}

for (const [name, actor] of Object.entries({ owner, ML, MB, XT })) {
	await admin.execute(sql`UPDATE account SET personal_timezone='America/Chicago' WHERE id=${actor.id}`);
	await as(actor, async () => {
		const note = "Private week for " + name;
		ok(await care.saveCheckIn(key(), "0", answers, note));
		assert.ok(JSON.stringify(ok(await readCheckIns())).includes(note));
	});
}
await admin.execute(sql`UPDATE seat SET role='member',revision=revision+1 WHERE account_id IN (${ML.id},${MB.id})`);

async function stored() {
	return (await admin.execute(sql`SELECT * FROM private_week ORDER BY id`)).rows;
}

async function checkInScreenFor(role: string, author?: string) {
	const path = "/me/check-in";
	const page = CheckInPage({ searchParams: Promise.resolve(author ? { author } : {}) });
	if (role === "SO") {
		await assert.rejects(page, { digest: /^NEXT_REDIRECT;[^;]+;\/signin\?returnTo=%2Fme%2Fcheck-in;/ });
		const signIn = await html(await SignInPage({ searchParams: Promise.resolve({ returnTo: path }) }), "/signin");
		assert.match(signIn, /Sign in to continue/);
		assert.doesNotMatch(signIn, /Private week for/);
		return;
	}
	const element = await page;
	const screen = await flight(element);
	if (role === "XT") {
		const rendered = await html(element, path);
		assert.match(rendered, /Only you can read your check-ins/);
		assert.doesNotMatch(rendered, /Private week for (owner|ML|MB)/);
		assert.match(screen, /Private week for XT/);
		assert.doesNotMatch(screen, /Private week for (owner|ML|MB)/);
		return;
	}
	assert.match(screen, /There is nothing to show for your seat/);
	assert.doesNotMatch(screen, /Private week for|Save check-in|Save changes|CheckInScreen/);
}

for (const [role, actor] of Object.entries(seats)) {
	const member = role === "ML" || role === "MB";
	for (const target of member ? ["own", "other"] : ["other"]) {
		const author = target === "own" ? undefined : owner.id;
		test(`INV-private: CHKN.01.${role} refuses ${target} save and leaves all weeks unchanged`, async () => {
			const before = await stored();
			await as(actor, async () => {
				await checkInScreenFor(role);
				if (role !== "XT" && (!member || !author)) {
					const saved = await care.saveCheckIn(key(), "0", answers, "New week");
					assert.equal(saved.status, "refused");
					assert.equal(saved.code, "access_denied");
				}
				if (!author) return;
				const result = await run((service, db, authority) =>
					service.save(db, authority, {
						requestKey: key(),
						expectedRevision: "0",
						input: { answers, note: "New week", author },
					}),
				);
				assert.equal(result.status, "refused");
				assert.equal(result.code, role === "XT" ? "invalid_input" : "access_denied");
			});
			assert.deepEqual(await stored(), before);
		});
		test(`INV-private: CHKN.02.${role} refuses ${target} history without private text`, async () => {
			await as(actor, async () => {
				await checkInScreenFor(role, author);
				if (!member && role !== "XT") {
					const own = await readCheckIns();
					assert.equal(own.status, "refused");
					assert.equal(own.code, "access_denied");
					assert.doesNotMatch(JSON.stringify(own), /Private week for/);
				}
				const reply = await readCheckIns(author);
				assert.equal(reply.status, "refused");
				assert.equal(reply.code, author ? "invalid_input" : "access_denied");
				assert.doesNotMatch(JSON.stringify(reply), /Private week for/);
			});
		});
	}
}
