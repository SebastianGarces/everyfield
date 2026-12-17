import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, mock, test } from "node:test";
import { canWrite } from "../../../apps/web/src/components/seat-role.ts";
import { deliveryText, scheduleText } from "../../../apps/web/src/features/communication/model.ts";
import { sql } from "../../../packages/db/src/query.ts";
import { readViewer, type RequestActor } from "../../../packages/domain/src/access/session.ts";
import { peopleViewer } from "../../../packages/domain/src/people/index.ts";
import { ok, refused } from "../../support/fixture.mts";
import { NOW, sendingWorld } from "../organizations/sending-world.mts";
import { MAILING } from "./church-address.mts";
import { deliverAs, pinnedDate, readAs, sendOnly, writeAs } from "./communication-support.mts";

pinnedDate(NOW.toISOString());
const f = await sendingWorld("sendaccess");
after(async () => {
	mock.timers.reset();
	await f.close();
});
const { db, admin, authority } = f;
const plant = await f.plant(MAILING);
const Owner = await authority(await f.actor(plant));
const Admin = await authority(await f.actor(plant, "admin"));
const lead = await f.actor(plant, "member");
const person = randomUUID();
await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,email,source,stage,adult_classification,
	commitment_state,pipeline_position,state,linked_account_id,created_at)
	VALUES(${person},${plant.id},${plant.id},'Jo Lee',${lead.email},'other','prospect','adult','unknown',0,'live',${lead.id},clock_timestamp())`);
await admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
	VALUES(${randomUUID()},${plant.id},'Welcome','active',1,${person},'explicit')`);

const { O, A, D, R, seats } = await f.scene("owner");
const program = await f.residency(A, seats.D, D);
const resident = await f.place(A, "Casey Lee", { responsible: seats.D });
await f.enroll(A, program, resident);
await f.link(O, resident, R);
const discovery = await f.actor();
await admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${discovery.id}),(${R.id})`);
const triager = await f.actor();
await admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);
// Also try the last request from before sign-out, when the visitor had full access.
const signedOut = await authority(await f.actor(plant, "admin"));
await admin.execute(sql`DELETE FROM auth_session WHERE id=${signedOut.session}`);

const excluded = [
	["ML", "team-leading Member", await authority(lead)],
	["MB", "Member", await authority(await f.actor(plant, "member"))],
	["OD", "organization director", await authority(A)],
	["OM", "organization staff member", await authority(await f.actor(O, "member"))],
	["RD", "residency director", await authority(D)],
	["DS", "Discovery planter", await authority(discovery)],
	["RS", "linked resident", await authority(R)],
	["XT", "another plant's Owner", await authority(f.actors.owner)],
	["SO", "signed-out visitor", signedOut],
	["TR", "feedback triager", await authority(triager)],
] as const;

const keys = {
	encryptionKey: Buffer.alloc(32, 7),
	addressKey: Buffer.alloc(32, 9),
	from: "news@example.test",
	origin: "https://app.example.test",
	optOutKeys: { current: Buffer.alloc(32, 3), previous: [] },
};
const audience = { groups: [], teamIds: [], personIds: [person] };
async function draft(actor: RequestActor) {
	const preview = ok(await readAs(db, actor, "readAudience", audience));
	assert.deepEqual(
		preview.recipients.map((r) => r.id),
		[person],
	);
	return ok(
		await writeAs(db, actor, "saveDraft", {
			requestKey: randomUUID(),
			input: { subject: "Welcome", bodyHtml: "<p>Welcome</p>", audience },
		}),
	);
}
type Saved = { communicationId: string; revision: string };
const schedule = (actor: RequestActor, saved: Saved, scheduledAt: string) =>
	writeAs(db, actor, "scheduleReviewed", {
		requestKey: randomUUID(),
		expectedRevision: saved.revision,
		input: { communicationId: saved.communicationId, scheduledAt },
	});
const detail = (actor: RequestActor, id: string) => readAs(db, actor, "getDetail", { id }, keys);

for (const [row, action, op, at] of [
	["05", "send now", "sendReviewed", "2026-10-17T16:02:00.000Z"],
	["06", "schedule", "handOffScheduled", "2026-10-18T16:00:00.000Z"],
] as const) {
	function delivery(actor: RequestActor, saved: Saved) {
		const sent: { to: string; scheduledAt: string | null }[] = [];
		const transport = sendOnly(async ({ messages, scheduledAt }) => {
			sent.push(...messages.map(({ to }) => ({ to, scheduledAt })));
			return { outcome: "ids", ids: messages.map(() => randomUUID()) };
		});
		const result = deliverAs(
			db,
			actor,
			op,
			{
				requestKey: randomUUID(),
				expectedRevision: saved.revision,
				input: { communicationId: saved.communicationId },
			},
			transport,
			keys,
		);
		return { result, sent };
	}
	for (const [id, role, actor] of excluded) {
		test(`INV-communication: MSG.${row}.${id} ${role} cannot ${action}`, async () => {
			const saved = await draft(Owner);
			const viewer = await readViewer(db, actor.session);
			assert.equal(viewer === null, id === "SO");
			const seat = viewer?.authority && peopleViewer(viewer.authority, viewer.person);
			if (id === "XT") {
				assert.ok(seat && canWrite(seat));
				assert.equal(seat.selected.id, f.tenant.id);
				refused(await detail(actor, saved.communicationId), "not_found");
			} else {
				assert.ok(!seat || !canWrite(seat));
			}
			const code = id === "XT" ? "not_found" : seat ? "access_denied" : "unavailable";
			refused(await schedule(actor, saved, at), code);
			const unchanged = ok(await detail(Owner, saved.communicationId));
			assert.equal(unchanged.state, "draft");
			assert.equal(unchanged.scheduledAt, null);

			// Exercise the final action independently with a valid review on a separate message.
			const reviewed = ok(await schedule(Owner, await draft(Owner), at));
			const attempt = delivery(actor, reviewed);
			refused(await attempt.result, id === "SO" ? "access_denied" : code);
			assert.deepEqual(attempt.sent, []);
			assert.deepEqual(
				await f.rows(sql`SELECT id FROM mail WHERE communication_id IN
				(${saved.communicationId}, ${reviewed.communicationId})`),
				[],
			);
		});
	}
	for (const [role, actor] of Object.entries({ Owner, Admin })) {
		test(`INV-communication: target ${role} can ${action}`, async () => {
			const reviewed = ok(await schedule(actor, await draft(actor), at));
			const attempt = delivery(actor, reviewed);
			const report = ok(await attempt.result);
			assert.equal(report.acceptedCount, 1);

			const shown = ok(await detail(actor, reviewed.communicationId));
			if (op === "sendReviewed") {
				assert.deepEqual(attempt.sent, [{ to: lead.email, scheduledAt: null }]);
				assert.ok(shown.sentAt);
				assert.match(deliveryText(report), /sends it now/);
			} else {
				assert.deepEqual(attempt.sent, []);
				assert.equal(shown.scheduledAt, at);
				assert.deepEqual(
					await f.rows(sql`SELECT recipient_person_id, state, scheduled_at = ${at}::timestamptz AS on_time
					FROM mail WHERE communication_id = ${reviewed.communicationId}`),
					[{ recipient_person_id: person, state: "scheduled", on_time: true }],
				);
				assert.equal(scheduleText(report, shown.scheduledAt), `Scheduled for ${at}. It goes to 1 person then.`);
			}
		});
	}
}
