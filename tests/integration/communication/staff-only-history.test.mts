import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { communicationWriter } from "../../../packages/domain/src/communication/index.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import type { RequestActor } from "../../../packages/domain/src/access/session.ts";
import {
	APP_ORIGIN,
	appCookie,
	appModule,
	closeAppPools,
	element,
	flight,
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
const SECRETS = ["Welcome letter", "Draft about the budget", "Glad you came", "alma@example.test"];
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
