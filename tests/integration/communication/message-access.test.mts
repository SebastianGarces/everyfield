import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after, mock } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import { ok } from "../../support/fixture.mts";
import { NOW, sendingWorld } from "../organizations/sending-world.mts";
import { appCookie, appModule, closeAppPools, flight, inRequest, useApp } from "../target/wp-056/security-web.mts";
import { MAILING } from "./church-address.mts";
import { deliverAs, readAs, sendOnly, writeAs } from "./communication-support.mts";

mock.timers.enable({ apis: ["Date"], now: NOW });
const w = await sendingWorld("message_access");
after(async () => {
	await closeAppPools();
	await w.close();
	mock.timers.reset();
});
useApp(w.logins.runtime.url.href);
const actions = await appModule<{
	cancelScheduled(requestKey: string, revision: string, communicationId: string): Promise<unknown>;
	saveResend(requestKey: string, communicationId: string): Promise<unknown>;
}>("features/communication/actions.ts");
const { CommunicationPage } = await appModule<{
	CommunicationPage(props: { searchParams: Promise<{ message: string }> }): Promise<unknown>;
}>("features/communication/routes.tsx");
const plant = await w.plant(MAILING);
const owner = await w.authority(await w.actor(plant));
const lead = await w.actor(plant, "member");
const person = randomUUID();
await w.admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,email,linked_account_id,source,stage,
	adult_classification,commitment_state,pipeline_position,state,created_at)
	VALUES(${person},${plant.id},${plant.id},'Alex',${lead.email},${lead.id},'other','leader','adult','unknown',0,'live',clock_timestamp())`);
const team = randomUUID();
const role = randomUUID();
await w.admin.execute(
	sql`INSERT INTO team(id,plant_id,name,state,sort_order) VALUES(${team},${plant.id},'Welcome','active',1)`,
);
await w.admin.execute(sql`INSERT INTO team_role(id,plant_id,team_id,name,leadership,sort_order)
	VALUES(${role},${plant.id},${team},'Leader',true,1)`);
await w.admin.execute(sql`INSERT INTO team_tenure(id,plant_id,role_id,person_id,started_on)
	VALUES(${randomUUID()},${plant.id},${role},${person},'2026-01-01')`);

const { O: organization, A: director, D: programDirector, R: linkedResident, seats } = await w.scene("owner");
const resident = await w.place(director, "Casey Lee", { email: linkedResident.email });
await w.link(organization, resident, linkedResident);
await w.enroll(director, await w.residency(director, seats.D, programDirector), resident);
const discovery = await w.actor(null);
await w.admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${discovery.id})`);
const triager = await w.actor(null);
await w.admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);
const actors = [
	["ML", "Member leading a team", lead],
	["MB", "Member", await w.actor(plant, "member")],
	["OD", "organization director", director],
	["OM", "organization staff member", await w.actor(organization, "member")],
	["RD", "residency director", programDirector],
	["DS", "Discovery planter", discovery],
	["RS", "linked resident", linkedResident],
	["XT", "another plant's Owner", w.actors.owner],
	["SO", "signed-out visitor", null],
	["TR", "feedback triager", triager],
] as const;

const scheduledAt = "2026-10-18T16:00:00.000Z";
async function message(op: "handOffScheduled" | "sendReviewed") {
	const draft = ok(
		await writeAs(w.db, owner, "saveDraft", {
			requestKey: randomUUID(),
			input: {
				subject: "Welcome",
				bodyHtml: "<p>Hello</p>",
				audience: { groups: [], teamIds: [], personIds: [person] },
			},
		}),
	);
	const communicationId = draft.communicationId;
	const reviewed = ok(
		await writeAs(w.db, owner, "scheduleReviewed", {
			requestKey: randomUUID(),
			expectedRevision: draft.revision,
			input: { communicationId, scheduledAt },
		}),
	);
	ok(
		await deliverAs(
			w.db,
			owner,
			op,
			{
				requestKey: randomUUID(),
				expectedRevision: reviewed.revision,
				input: { communicationId },
			},
			sendOnly(async () => ({ outcome: "ids", ids: [randomUUID()] })),
			{
				encryptionKey: Buffer.alloc(32, 7),
				addressKey: Buffer.alloc(32, 9),
				from: "news@example.test",
				origin: "https://app.example.test",
			},
		),
	);
	return communicationId;
}
const scheduled = await message("handOffScheduled");
const sent = await message("sendReviewed");
await w.admin.execute(sql`UPDATE mail SET state='sent', sent_at=clock_timestamp()-interval '25 hours',
	delivered_at=clock_timestamp()-interval '25 hours' WHERE communication_id=${sent}`);

const deliveries = () =>
	w.rows(sql`SELECT id, communication_id, state, scheduled_at, cancel_requested_at, cancel_confirmed_at,
	sent_at, provider_message_id FROM mail ORDER BY id`);
const messages = () => w.rows(sql`SELECT id, revision FROM communication ORDER BY id`);
const originalMail = await deliveries();
const originalMessages = await messages();

for (const [code, name, actor] of actors) {
	const request = actor ? { cookie: await appCookie(w.admin, actor.session) } : {};
	async function checkPage(id: string) {
		const page = inRequest(request, async () =>
			flight(await CommunicationPage({ searchParams: Promise.resolve({ message: id }) })),
		);
		if (code === "SO")
			await assert.rejects(page, { digest: /NEXT_REDIRECT;replace;\/signin\?returnTo=%2Fcommunication;/ });
		else if (code === "XT") await assert.rejects(page, { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
		else
			assert.ok(
				(await page).includes(
					code === "ML" || code === "MB" ? "Your seat can't see Messages" : "Messages are not part of your seat",
				),
			);
	}
	const denied = { status: "refused", code: code === "XT" ? "not_found" : "access_denied" };
	test(`INV-messages: MSG.07.${code} ${name} cannot cancel a scheduled message`, async () => {
		const detail = () => readAs(w.db, owner, "getDetail", { id: scheduled });
		const before = ok(await detail());
		assert.equal(before.state, "scheduled");
		assert.equal(before.scheduledAt, scheduledAt);
		await checkPage(scheduled);
		assert.deepEqual(
			await inRequest(request, () => actions.cancelScheduled(randomUUID(), before.revision, scheduled)),
			denied,
		);
		const current = ok(await detail());
		assert.equal(current.state, "scheduled");
		assert.equal(current.scheduledAt, scheduledAt);
		assert.deepEqual(
			await w.rows(sql`SELECT state, cancel_requested_at, cancel_confirmed_at FROM mail
			WHERE communication_id=${scheduled} AND scheduled_at=${scheduledAt}::timestamptz`),
			[{ state: "scheduled", cancel_requested_at: null, cancel_confirmed_at: null }],
		);
		assert.deepEqual(await deliveries(), originalMail);
	});
	test(`INV-messages: MSG.08.${code} ${name} cannot resend to non-openers`, async () => {
		const candidates = ok(await readAs(w.db, owner, "listResendCandidates", { communicationId: sent }));
		assert.deepEqual(candidates.eligibleIds, [person]);
		await checkPage(sent);
		assert.deepEqual(await inRequest(request, () => actions.saveResend(randomUUID(), sent)), denied);
		assert.deepEqual(await messages(), originalMessages);
		assert.deepEqual(await deliveries(), originalMail);
	});
}
