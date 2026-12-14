import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import {
	getPreferences,
	phoneEnabled,
	phoneTask,
	previewOversightDigest,
	previewPlanterDigest,
	readFeedPage,
	setPhone,
} from "../../../packages/domain/src/notifications/index.ts";
import { plain, tenancyCase, type Tenancy, type TenancyOwner } from "./tenancy-case.mts";

const subscription = {
	endpoint: "https://fcm.googleapis.com/wp/tenancy",
	keys: { auth: randomBytes(16).toString("base64url"), p256dh: randomBytes(65).toString("base64url") },
};
const delivery = randomUUID();
const notice = randomUUID();

export async function seedNotifications(t: Tenancy) {
	t.ok(await setPhone(t.f.db, t.ownerA.actor, { requestKey: randomUUID(), enabled: true, subscription }));
	await t.f.admin.execute(sql`INSERT INTO personal_reminder(task_id,plant_id,account_id)
		VALUES(${t.a.task},${t.plantA.id},${t.ownerA.id})`);
	await t.f.admin
		.execute(sql`INSERT INTO notice(id,tenant_id,recipient_id,category,purpose,logical_key,source_record_id,
			source_revision,title,eligible_at,created_at,timezone)
		SELECT ${notice},${t.plantA.id},${t.ownerA.id},'task','task_due',${`${t.plantA.id}/task_due/${notice}`},
			id,revision,${`${t.MARK} notice`},clock_timestamp(),clock_timestamp(),'America/Chicago'
		FROM task WHERE id=${t.a.task}`);
	await t.f.admin.execute(sql`INSERT INTO reminder_delivery(id,device_id,notice_id)
		SELECT ${delivery},id,${notice} FROM reminder_device WHERE session_id=${t.ownerA.session}`);
}

export function notificationsCases(t: Tenancy, who: TenancyOwner) {
	return [
		tenancyCase("notifications:phoneEnabled", () => plain(() => phoneEnabled(t.f.db, who.actor, subscription)), {
			value: false,
			control: (value) => assert.equal(value, true),
		}),
		tenancyCase("notifications:phoneTask", () => plain(() => phoneTask(t.f.db, who.actor, delivery, false)), {
			value: undefined,
			control: (value) => assert.equal(value, t.a.task),
		}),
		tenancyCase("notifications:readFeedPage", () => readFeedPage(t.f.db, who.actor, {}), {
			partial: { feed: { items: [] }, unread: 0 },
			control: (value) => assert.equal(value.feed.items[0]!.id, notice),
		}),
		tenancyCase("notifications:getPreferences", () => getPreferences(t.f.db, who.actor), {
			check: (value) => assert.ok(value.revision),
			control: null,
		}),
		tenancyCase(
			"notifications:previewPlanterDigest",
			() => previewPlanterDigest(t.f.db, who.actor, { plantId: t.plantA.id }, () => new Date()),
			{ refused: "access_denied", control: (value) => assert.ok(value.zone) },
		),
		tenancyCase(
			"notifications:previewOversightDigest",
			() => previewOversightDigest(t.f.db, who.actor, { organizationId: t.a.network }, () => new Date()),
			{ refused: "access_denied", control: null },
		),
	];
}
