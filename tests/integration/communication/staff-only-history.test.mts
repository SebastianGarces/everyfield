import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import { seeds, ok } from "../../support/fixture.mts";
import { outcomeText, type HistoryPage, type MessageView } from "../../../apps/web/src/features/communication/model.ts";
import type { Outcome } from "../../../packages/contracts/src/common/index.ts";
import { communicationWriter } from "../../../packages/domain/src/communication/index.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import type { RequestActor } from "../../../packages/domain/src/access/session.ts";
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
import { ROLES, rolesWorld, type Role, type RolesWorld } from "../target/wp-056/roles-world.mts";

type Handler = (request: Request) => Promise<Response>;
type Page = (props: object) => Promise<unknown>;

let w: RolesWorld;
let reads: { GET: Handler };
let pages: { CommunicationPage: Page };
before(async () => {
	w = await rolesWorld("staff_history");
	useApp(w.logins.runtime.url.href);
	reads = await appModule<{ GET: Handler }>("features/communication/read.ts");
	pages = await appModule<{ CommunicationPage: Page }>("features/communication/routes.tsx");
});
after(async () => {
	await closeAppPools();
	await w?.close();
});

const STAFF: readonly Role[] = ["owner", "admin"];
const SECRETS = ["Welcome letter", "Draft about the budget", "Glad you came", "Alma Reyes", "alma@example.test"];
const leaked = (text: string) => SECRETS.filter((secret) => text.includes(secret));
const cookieOf = (role: Role) => appCookie(w.admin, w.people[role].session);

test("INV-staff-history: the Messages read route gives history, person, meeting, tracking, message and draft reads only to an Owner or Admin", async () => {
	const asked = {
		history: {},
		person: { personId: w.ids.alma },
		meeting: { meetingId: w.ids.planning },
		tracking: { meetingId: w.ids.planning },
		message: { communicationId: w.ids.letter },
		draft: { communicationId: w.ids.draft },
	};
	for (const role of ROLES) {
		const cookie = await cookieOf(role);
		for (const [what, input] of Object.entries(asked)) {
			const text = await inRequest({ cookie }, async () => {
				const url = `${APP_ORIGIN}/communication/read?what=${what}&in=${encodeURIComponent(JSON.stringify(input))}`;
				return (await reads.GET(new Request(url))).text();
			});
			const reply = JSON.parse(text) as { status: string };
			if (STAFF.includes(role)) assert.equal(reply.status, "ok", `${role} ${what}`);
			else {
				const { route: _route, ...refusal } = reply as { route?: true };
				assert.deepEqual(refusal, { status: "refused", code: "access_denied" }, `${role} ${what}`);
				assert.deepEqual(leaked(text), [], `${role} ${what}`);
			}
		}
	}
});

test("INV-staff-history: a seat that is not Owner or Admin opening Messages, a message or a draft URL gets the locked state and none of the history", async () => {
	const urls = [{}, { message: w.ids.letter }, { compose: w.ids.draft, step: "review" }, { compose: "new" }];
	for (const role of ["lead", "member"] as const) {
		const cookie = await cookieOf(role);
		for (const searchParams of urls) {
			const rsc = await inRequest({ cookie }, async () =>
				flight(await pages.CommunicationPage({ searchParams: Promise.resolve(searchParams) })),
			);
			assert.ok(rsc.includes("Your seat can't see Messages"), `${role} ${JSON.stringify(searchParams)}`);
			assert.deepEqual(leaked(rsc), [], `${role} ${JSON.stringify(searchParams)}`);
		}
	}
	for (const role of STAFF) {
		const cookie = await cookieOf(role);
		const rsc = await inRequest({ cookie }, async () =>
			flight(await pages.CommunicationPage({ searchParams: Promise.resolve({}) })),
		);
		assert.equal(rsc.includes("Your seat can't see Messages"), false, role);
	}
});

test("INV-staff-history: the domain refuses every history, recipient, tracking and draft read to a Member, a team-lead Member and a network seat", async () => {
	const keys = w.deliveryKeys;
	const calls: Record<string, (a: RequestActor) => Promise<{ status: string; error?: { code: string } }>> = {
		listHistory: (a) => gatedTransaction(w.db, (tx) => communicationWriter.listHistory(tx, a, { limit: 50 })),
		listForPerson: (a) =>
			gatedTransaction(w.db, (tx) => communicationWriter.listForPerson(tx, a, { personId: w.ids.alma, limit: 10 })),
		listForMeeting: (a) =>
			gatedTransaction(w.db, (tx) => communicationWriter.listForMeeting(tx, a, { meetingId: w.ids.planning })),
		listMeetingTracking: (a) =>
			gatedTransaction(w.db, (tx) => communicationWriter.listMeetingTracking(tx, a, { meetingId: w.ids.planning })),
		getDeliveryTotals: (a) =>
			gatedTransaction(w.db, (tx) => communicationWriter.getDeliveryTotals(tx, a, { communicationId: w.ids.letter })),
		getDetail: (a) => gatedTransaction(w.db, (tx) => communicationWriter.getDetail(tx, a, { id: w.ids.letter }, keys)),
		listHistoryRecipients: (a) =>
			gatedTransaction(w.db, (tx) =>
				communicationWriter.listHistoryRecipients(tx, a, { communicationId: w.ids.letter, limit: 10 }, keys),
			),
		getExecutionResult: (a) =>
			gatedTransaction(w.db, (tx) => communicationWriter.getExecutionResult(tx, a, { communicationId: w.ids.letter })),
		getDraft: (a) => gatedTransaction(w.db, (tx) => communicationWriter.getDraft(tx, a, { id: w.ids.draft })),
		listDrafts: (a) => gatedTransaction(w.db, (tx) => communicationWriter.listDrafts(tx, a)),
	};
	const outcomes: Record<string, Record<string, string>> = {};
	for (const role of ROLES) {
		const a = await w.actor(role);
		outcomes[role] = {};
		for (const [name, call] of Object.entries(calls)) {
			const reply = await call(a);
			outcomes[role][name] = reply.status === "ok" ? "ok" : `refused: ${reply.error?.code}`;
		}
	}
	const all = (value: string) => Object.fromEntries(Object.keys(calls).map((name) => [name, value]));
	assert.deepEqual(outcomes, {
		owner: all("ok"),
		admin: all("ok"),
		lead: all("refused: access_denied"),
		member: all("refused: access_denied"),
		director: all("refused: unavailable"),
	});
});

async function otherSeats() {
	const seed = seeds(w.admin);
	const org = w.grace.id;
	const staff = await seed.actor(w.grace, "member");
	const director = await seed.actor(w.grace, "member");
	await w.admin.execute(sql`INSERT INTO development_program(id,organization_id,kind,name,director_seat_id,revision)
 SELECT ${randomUUID()},${org},'residency','Residency',id,1 FROM seat WHERE account_id=${director.id}`);
	const discovery = await seed.actor();
	const resident = await seed.actor();
	const triager = await seed.actor();
	await w.admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);
	await w.admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${discovery.id}),(${resident.id})`);
	const person = randomUUID(),
		affiliation = randomUUID(),
		invitation = randomUUID();
	await w.admin
		.execute(sql`INSERT INTO person(id,tenant_id,organization_id,display_name,source,state,linked_account_id,created_at)
 VALUES(${person},${org},${org},'Resident','other','live',${resident.id},clock_timestamp())`);
	await w.admin
		.execute(sql`INSERT INTO affiliation(id,account_id,organization_id,accepted_at,share_people,share_meetings,
 share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
 VALUES(${affiliation},${resident.id},${org},clock_timestamp(),false,false,false,false,false,false,false)`);
	await w.admin.execute(sql`INSERT INTO invitation(id,tenant_id,purpose,recipient_email,token_hash,state,created_at,
 accepted_account_id,resident_person_id) VALUES(${invitation},${org},'residency_link',${resident.email},
 ${randomUUID()},'accepted',clock_timestamp(),${resident.id},${person})`);
	await w.admin
		.execute(sql`INSERT INTO residency_link(id,organization_id,person_id,account_id,affiliation_id,invitation_id,
 accepted_at,consent_revision,revision,share_foundations,share_milestones) VALUES(${randomUUID()},${org},${person},
 ${resident.id},${affiliation},${invitation},clock_timestamp(),1,1,true,true)`);
	return [
		["ML", "Member who leads a team", w.people.lead],
		["MB", "Member", w.people.member],
		["OD", "organization director", w.people.director],
		["OM", "organization staff member", staff],
		["RD", "residency director", director],
		["DS", "Discovery planter", discovery],
		["RS", "linked resident", resident],
		["XT", "another plant's Owner", w.hiddenOwner],
		["SO", "signed-out visitor", null],
		["TR", "feedback triager", triager],
	] as const;
}

async function openMessage(cookie: string, code: string) {
	return inRequest({ cookie }, async () => {
		const open = () => pages.CommunicationPage({ searchParams: Promise.resolve({ message: w.ids.letter }) });
		if (code === "XT") {
			await assert.rejects(open, { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
			const { FrameNotFound } = await appModule<{ FrameNotFound: () => unknown }>("features/boundaries/NotFound.tsx");
			return flight(FrameNotFound());
		}
		if (code === "SO") {
			await assert.rejects(open, { digest: "NEXT_REDIRECT;replace;/signin?returnTo=%2Fcommunication;307;" });
			const { SignInPage } = await appModule<{ SignInPage: (props: object) => Promise<Parameters<typeof html>[0]> }>(
				"features/identity/routes.tsx",
			);
			return html(await SignInPage({ searchParams: Promise.resolve({ returnTo: "/communication" }) }), "/signin");
		}
		return flight(await open());
	});
}

test("INV-staff-history: draft deletion and sent message history are limited to the plant's Owner and Admin", async (t) => {
	const { deleteDraft } = await appModule<typeof import("../../../apps/web/src/features/communication/actions.ts")>(
		"features/communication/actions.ts",
	);
	const owner = await w.actor("owner");
	const currentDraft = async () =>
		ok(await gatedTransaction(w.db, (tx) => communicationWriter.getDraft(tx, owner, { id: w.ids.draft })));
	const draft = await currentDraft();
	assert.equal(draft.state, "draft");
	await w.admin.execute(
		sql`UPDATE mail SET state='sent',sent_at=clock_timestamp() WHERE communication_id=${w.ids.letter}`,
	);
	const history = (cookie: string, what: "history" | "message") =>
		inRequest({ cookie }, async () => {
			const input = what === "history" ? {} : { communicationId: w.ids.letter };
			const url = `${APP_ORIGIN}/communication/read?what=${what}&in=${encodeURIComponent(JSON.stringify(input))}`;
			return (await reads.GET(new Request(url))).json();
		});
	for (const role of ["owner", "admin"] as const) {
		await t.test(`INV-staff-history: ${role} sees the plant's sent Welcome letter and its recipient`, async () => {
			const cookie = await cookieOf(role);
			const page = ok((await history(cookie, "history")) as Outcome<HistoryPage>);
			const letter = page.items.find((i) => i.id === w.ids.letter);
			assert.ok(letter);
			assert.equal(letter.subject, "Welcome letter");
			assert.equal(letter.state, "sent");
			const message = ok((await history(cookie, "message")) as Outcome<MessageView>);
			assert.equal(message.recipients[0]?.personId, w.ids.alma);
			assert.equal(message.recipients[0]?.name, "Alma Reyes");
		});
	}
	for (const [code, name, actor] of await otherSeats()) {
		const cookie = actor ? await appCookie(w.admin, actor.session) : "";
		await t.test(
			`INV-staff-history: MSG.04.${code} ${name} cannot delete the draft and it remains unchanged`,
			async () => {
				if (code === "XT") {
					const searchParams = { compose: w.ids.draft, step: "write" };
					const page = await inRequest({ cookie }, () =>
						pages.CommunicationPage({ searchParams: Promise.resolve(searchParams) }),
					);
					const query = new URLSearchParams({ what: "draft", in: JSON.stringify({ communicationId: w.ids.draft }) });
					const url = `/communication/read?${query}`;
					const body = await inRequest({ cookie }, async () => (await reads.GET(new Request(APP_ORIGIN + url))).text());
					const view = await html(
						page as Parameters<typeof html>[0],
						`/communication?${new URLSearchParams(searchParams)}`,
						{ url, body },
					);
					assert.match(view, /That message is not here/);
					assert.doesNotMatch(view, /Delete draft/i);
				}
				const result = await inRequest({ cookie }, () => deleteDraft(randomUUID(), draft.revision, w.ids.draft));
				assert.deepEqual(result, { status: "refused", code: code === "XT" ? "not_found" : "access_denied" });
				assert.match(
					outcomeText(result) ?? "",
					code === "XT" ? /record is no longer here/ : /Owner or Admin seat is required/,
				);
				assert.deepEqual(await currentDraft(), draft);
			},
		);
		if (code === "MB") continue;
		await t.test(
			`INV-staff-history: MSG.02.${code} ${name} sees a refusal without messages or recipients`,
			async () => {
				const page = await openMessage(cookie, code);
				const reason =
					code === "XT"
						? "this page is not part of your account"
						: code === "SO"
							? "Sign in to continue."
							: code === "ML"
								? "Your seat can't see Messages"
								: "Messages are not part of your seat";
				assert.ok(page.includes(reason), reason);
				assert.deepEqual(leaked(page), []);
				assert.ok(!page.includes(w.ids.alma) && !page.includes(w.ids.letter));
				const detail = await history(cookie, "message");
				assert.deepEqual(
					detail,
					code === "XT"
						? { status: "refused", code: "not_found" }
						: { status: "refused", code: "access_denied", ...(code !== "ML" ? { route: true } : {}) },
				);
				const list = await history(cookie, "history");
				if (code === "XT") {
					const own = ok(list as Outcome<HistoryPage>);
					assert.ok(!own.items.some((i) => i.id === w.ids.letter));
					assert.deepEqual(leaked(JSON.stringify(list)), []);
				} else assert.deepEqual(list, detail);
			},
		);
	}
});
