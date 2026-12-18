import "../platform/setup.mts";
import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { invitationSentResult } from "../../../packages/contracts/src/identity/invitations.ts";
import { eq, sql } from "../../../packages/db/src/query.ts";
import * as t from "../../../packages/db/src/schema/tables.ts";
import type { SeatsData } from "../../../apps/web/src/features/identity/seats/model.ts";
import {
	appCookie,
	appModule,
	closeAppPools,
	flight,
	html,
	inRequest,
	useApp,
} from "../target/wp-056/security-web.mts";
import { fixture, key, type Fixture } from "./invitations-support.mts";

const denied = {
	ML: "Member leading a team",
	MB: "Member",
	OD: "organization director",
	OM: "organization staff member",
	RD: "residency director",
	DS: "Discovery planter",
	RS: "linked resident",
	XT: "another plant's Owner",
	SO: "signed-out visitor",
	TR: "feedback triager",
};
type Screen = Parameters<typeof html>[0] & { props: { initial: SeatsData } };
let f: Fixture;
let page: { SeatsPage(): Promise<{ props: { children: Screen } }> };
let actions: typeof import("../../../apps/web/src/features/identity/seats/actions.ts");
let mail: typeof import("../../../apps/web/src/server/invitations/index.ts");
let world: Awaited<ReturnType<typeof seed>>;

async function seed() {
	const target = await f.setup();
	const org = await f.setup("sending_church");
	const resident = await f.invitation(org, await f.resident(org.w));
	await f.invitations.respondResident(org.recipient.session, {
		...resident.claim,
		input: { ...resident.claim.input, decision: "accept", choices: { shareFoundations: true, shareMilestones: false } },
	});
	async function member(w = target.w) {
		const person = await f.account();
		const seat = await f.seat(person, w, "member");
		return { ...person, seat };
	}
	const lead = await member(),
		director = await member(org.w),
		discovery = await f.account(),
		triager = await f.account();
	const person = key();
	await f.admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
 commitment_state,pipeline_position,state,created_at,linked_account_id) VALUES(${person},${target.w.id},${target.w.id},'Team lead',
 'other','leader','adult','unknown','2','live',clock_timestamp(),${lead.id})`);
	await f.admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
 VALUES(${key()},${target.w.id},'Worship','active',1,${person},'explicit')`);
	await f.admin.execute(sql`INSERT INTO development_program(id,organization_id,kind,name,director_seat_id,revision)
 VALUES(${key()},${org.w.id},'residency','Residency',${director.seat},1)`);
	await f.admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);
	await f.admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${discovery.id})`);
	const actors = {
		ML: lead,
		MB: await member(),
		OD: org.sender,
		OM: await member(org.w),
		RD: director,
		DS: discovery,
		RS: org.recipient,
		XT: (await f.setup()).sender,
		SO: null,
		TR: triager,
	};
	const pending = await eligible(target);
	return { target, actors, pending };
}

async function eligible(target: Awaited<ReturnType<Fixture["setup"]>>) {
	const { claim } = await f.invitation(target);
	await f.admin
		.update(t.invitation)
		.set({ created_at: sql`clock_timestamp()-interval '2 minutes'` })
		.where(eq(t.invitation.id, claim.input.invitationId));
	return claim.input.invitationId;
}

before(async () => {
	f = await fixture();
	useApp(f.runtimeUrl);
	world = await seed();
	actions = await appModule("features/identity/seats/actions.ts");
	page = await appModule("features/identity/seats/routes.tsx");
	mail = await appModule("server/invitations/index.ts");
});
after(async () => {
	await closeAppPools();
	await f?.close();
});

const invite = (workspace: typeof world.target.w, recipientEmail: string) => ({
	requestKey: key(),
	expectedRevision: "1",
	input: { workspace, recipientEmail, role: "member" },
});
const resend = (invitationId: string) => ({ requestKey: key(), expectedRevision: "1", input: { invitationId } });

async function state(id: string) {
	return {
		invitations: await f.admin.select().from(t.invitation).where(eq(t.invitation.tenant_id, id)),
		deliveries: await f.admin
			.select({ key: t.mail.logical_key, state: t.mail.state, job: t.mail.job_id })
			.from(t.mail)
			.where(eq(t.mail.tenant_id, id))
			.orderBy(t.mail.logical_key),
	};
}

for (const suffix of Object.keys(denied) as (keyof typeof denied)[]) {
	for (const action of ["invite", "resend"] as const) {
		const sending = action === "invite";
		test(`INV-seats: SINV.${sending ? "01" : "02"}.${suffix} ${denied[suffix]} cannot ${sending ? "send" : "resend"} a seat invitation`, async () => {
			const { actors, target, pending } = world;
			const actor = actors[suffix];
			const request = actor ? { cookie: await appCookie(f.admin, actor.session) } : {};
			const read = () => inRequest(request, () => page.SeatsPage());
			if (!actor) await assert.rejects(read(), { digest: /NEXT_REDIRECT.*signin.*settings%2Fseats/ });
			else {
				const element = await read();
				if (suffix === "OD" || suffix === "XT") {
					const data = element.props.children.props.initial;
					assert.equal(data.canManage, true);
					assert.notEqual(data.workspace.id, target.w.id);
					assert.deepEqual(data.invitations?.items, []);
				} else {
					const content = await inRequest(request, () => flight(element));
					assert.doesNotMatch(content, /"SeatsScreen"/);
					assert.match(
						content,
						["DS", "RS", "TR"].includes(suffix) ? /"NotAvailable"/ : /Your seat can't see Seats and invitations/,
					);
				}
			}
			const before = await state(target.w.id);
			const command = sending ? invite(target.w, key() + "@example.test") : resend(pending);
			const reply = await inRequest(request, () => actions.runSeatCommand(action, command));
			assert.deepEqual(reply, {
				status: "refused",
				code: ["SO", "DS", "RS", "TR"].includes(suffix) ? "unavailable" : "invitation_unavailable",
				retryAt: null,
			});
			assert.deepEqual(await state(target.w.id), before);
		});
	}
}

for (const role of ["Owner", "Admin"] as const) {
	for (const action of ["invite", "resend"] as const) {
		const sending = action === "invite";
		test(`INV-seats: ${role} can ${sending ? "send" : "resend"} a seat invitation and see it sent`, async () => {
			const target = await f.setup();
			const actor = role === "Owner" ? target.sender : await f.account();
			if (role === "Admin") await f.seat(actor, target.w, "admin");
			const request = { cookie: await appCookie(f.admin, actor.session) };
			const email = target.recipient.email;
			const pending = sending ? null : await eligible(target);
			const command = pending ? resend(pending) : invite(target.w, email);
			const reply = await inRequest(request, () => actions.runSeatCommand(action, command));
			assert.equal(reply.status, "ok");
			const { invitation } = invitationSentResult.parse(reply.value);
			const id = pending ?? invitation.invitationId;
			assert.equal(invitation.invitationId, id);
			const { invitations, deliveries } = await state(target.w.id);
			assert.deepEqual(
				invitations.map((i) => [i.id, i.recipient_email, i.state, i.role]),
				[[id, email, "pending", "member"]],
			);
			assert.equal(deliveries.length, sending ? 1 : 2);
			const queued = deliveries.at(-1)!;
			assert.equal(queued.key, `invitation/${id}/${sending ? 1 : 2}`);
			assert.equal(queued.state, "pending");
			const sent: string[] = [];
			await mail.runDueInvitationMail(
				{
					async send(payload) {
						sent.push(payload.to);
						return { kind: "accepted", id: key() };
					},
					async lookup() {
						return { kind: "unknown" };
					},
				},
				5,
				Infinity,
			);
			assert.deepEqual(sent, [email]);
			const element = await inRequest(request, () => page.SeatsPage());
			const screen = element.props.children;
			const row = screen.props.initial.invitations?.items.find((item) => item.invitationId === id);
			assert.ok(row);
			assert.equal(row.revision, sending ? "1" : "2");
			assert.equal(row.sentAt, (sending ? invitations[0]?.created_at : invitations[0]?.resent_at)?.toISOString());
			const content = await html(screen, "/settings/seats");
			assert.ok(content.includes(email));
			assert.match(content, />Sent</);
		});
	}
}
