import type { Database } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import { z } from "zod";
import { liveAccess, liveRead, type RequestActor } from "../access/session.ts";
import { accountOwner, audit, deny, runWrite } from "./core.ts";

const endpoint = z
	.string()
	.max(2048)
	.regex(
		/^https:\/\/(?:fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com)\/[A-Za-z0-9_:/=-]+$/,
	);
const subscription = z.object({
	endpoint,
	keys: z.strictObject({ p256dh: z.base64url().length(87), auth: z.base64url().length(22) }),
});
const change = z.strictObject({ requestKey: z.uuid(), enabled: z.boolean(), subscription });

export async function phoneEnabled(db: Database, actor: RequestActor, raw: unknown) {
	const sub = subscription.safeParse(raw);
	if (!sub.success) return false;
	const { rows } =
		await db.execute(sql`SELECT FROM reminder_device WHERE session_id=${actor.session} AND account_id=${actor.actor.accountId}
 AND plant_id=${actor.actor.context.owner.id} AND endpoint=${sub.data.endpoint} AND p256dh=${sub.data.keys.p256dh} AND auth=${sub.data.keys.auth}
 AND ${liveRead(liveAccess(actor))}`);
	return rows.length === 1;
}

export function setPhone(db: Database, actor: RequestActor, raw: unknown) {
	const account = actor.actor.accountId;
	return runWrite(db, actor, accountOwner(account), raw, {
		schema: change,
		operation: "notifications.setPhone",
		result: z.boolean(),
		async body(tx, cmd, { enabled, subscription: sub }) {
			const context = actor.actor.context;
			if (context.kind !== "seat" || context.role !== "owner" || context.owner.kind !== "plant") deny("unavailable");
			const plant = context.owner.id;
			const result = await tx.execute(
				enabled
					? sql`INSERT INTO reminder_device(session_id,account_id,plant_id,endpoint,p256dh,auth)
 SELECT ${actor.session},${account},${plant},${sub.endpoint},${sub.keys.p256dh},${sub.keys.auth} WHERE ${liveRead(liveAccess(actor))}
 ON CONFLICT(endpoint) DO UPDATE SET session_id=excluded.session_id,account_id=excluded.account_id,plant_id=excluded.plant_id,
 p256dh=excluded.p256dh,auth=excluded.auth,enrolled_at=clock_timestamp() RETURNING id`
					: sql`DELETE FROM reminder_device WHERE endpoint=${sub.endpoint} AND account_id=${account} AND session_id=${actor.session} RETURNING id`,
			);
			if (enabled && !result.rows.length) deny("unavailable");
			audit(cmd, { subjectId: account, kind: "preference", fields: ["phoneReminders"] });
			return enabled;
		},
	});
}

const eligible = sql`FROM reminder_device d
 JOIN notice n ON n.recipient_id=d.account_id AND n.tenant_id=d.plant_id
 JOIN task t ON t.id=n.source_record_id AND t.plant_id=n.tenant_id AND t.revision=n.source_revision
 JOIN task_assignee a ON a.task_id=t.id AND a.account_id=d.account_id
 JOIN seat s ON s.plant_id=d.plant_id AND s.account_id=d.account_id AND s.role='owner'
 CROSS JOIN LATERAL live_session(d.session_id) i`;
const current = sql`i.account_id=d.account_id AND i.registration_state='active'
 AND s.ended_at IS NULL AND s.accepted_at<=clock_timestamp()
 AND NOT EXISTS(SELECT FROM lifecycle_witness w WHERE w.state<>'cancelled' AND w.opaque_subject_id IN(d.account_id,d.plant_id))
 AND EXISTS(SELECT FROM personal_reminder p WHERE p.account_id=d.account_id AND (p.task_id=t.id OR p.series_id=t.series_id))
 AND t.deleted_at IS NULL AND t.status NOT IN('complete','no_longer_needed')
 AND split_part(n.logical_key,'/',2)='task_due' AND n.cancelled_at IS NULL AND n.archived_at IS NULL
 AND n.eligible_at>=d.enrolled_at
 AND NOT EXISTS(SELECT FROM notification_preference f WHERE f.account_id=d.account_id AND f.channel='in_app' AND f.category='task_due' AND NOT f.enabled)`;

export type PhoneSender = (
	sub: z.infer<typeof subscription>,
	delivery: string,
) => Promise<"accepted" | "gone" | "retry">;

const batchSize = 20;

export async function deliverPhones(db: Database, send: PhoneSender, asOf: string, until: number) {
	let count = 0;
	while (Date.now() < until) {
		const claimed = await db.execute(sql`WITH candidate AS (
 SELECT d.id device,n.id notice,d.endpoint,d.auth,d.p256dh ${eligible}
 LEFT JOIN reminder_delivery r ON r.device_id=d.id AND r.notice_id=n.id
 WHERE ${current} AND n.eligible_at<=${asOf}
 AND (r.id IS NULL OR (r.received_at IS NULL AND r.retry_at<=${asOf}
 AND n.eligible_at>${asOf}::timestamptz-interval '1 hour'))
 ORDER BY r.id IS NOT NULL,n.eligible_at,n.id,d.id LIMIT ${batchSize} FOR UPDATE OF d SKIP LOCKED
 ), claimed AS (
 INSERT INTO reminder_delivery(device_id,notice_id,retry_at)
 SELECT device,notice,${asOf}::timestamptz+interval '1 minute' FROM candidate
 ON CONFLICT(device_id,notice_id) DO UPDATE SET retry_at=excluded.retry_at
 WHERE reminder_delivery.retry_at<=${asOf} AND reminder_delivery.received_at IS NULL RETURNING id,device_id,notice_id)
 SELECT id,endpoint,auth,p256dh FROM claimed JOIN candidate ON device=device_id AND notice=notice_id`);
		if (!claimed.rows.length) break;
		const deliveries = claimed.rows.map(({ id, endpoint, auth, p256dh }) => ({
			id: z.uuid().parse(id),
			sub: subscription.parse({ endpoint, keys: { auth, p256dh } }),
		}));
		const pending = deliveries.map(async ({ id, sub }) => ({
			id,
			auth: sub.keys.auth,
			outcome: await send(sub, id).catch(() => "retry"),
		}));
		const accepted = [];
		const gone = [];
		for await (const { id, auth, outcome } of pending) {
			if (outcome === "accepted") accepted.push(id);
			if (outcome === "gone") gone.push({ id, auth });
		}
		if (accepted.length) await db.execute(sql`UPDATE reminder_delivery SET retry_at=NULL WHERE id IN ${accepted}`);
		if (gone.length)
			await db.execute(sql`DELETE FROM reminder_device d USING reminder_delivery r,
			jsonb_to_recordset(${JSON.stringify(gone)}::jsonb) g(id uuid,auth text)
			WHERE r.id=g.id AND d.id=r.device_id AND d.auth=g.auth`);
		count += deliveries.length;
		if (deliveries.length < batchSize) break;
	}
	return count;
}

export async function phoneTask(db: Database, actor: RequestActor, id: string, receive: boolean) {
	const allowed = sql`SELECT r.id,t.id task ${eligible}
 JOIN reminder_delivery r ON r.device_id=d.id AND r.notice_id=n.id
 WHERE ${current} AND r.id=${id} AND d.session_id=${actor.session} AND d.account_id=${actor.actor.accountId}
 AND d.plant_id=${actor.actor.context.owner.id} AND ${liveRead(liveAccess(actor))}`;
	const result = await db.execute(
		receive
			? sql`WITH allowed AS (${allowed})
 UPDATE reminder_delivery r SET received_at=clock_timestamp() FROM allowed WHERE r.id=allowed.id AND r.received_at IS NULL RETURNING allowed.task`
			: allowed,
	);
	return z.uuid().optional().parse(result.rows[0]?.task);
}
