import { dayText } from "@everyfield/contracts/common";
import type { Database, Transaction } from "@everyfield/db/client";
import { sql, type SQL, type SQLWrapper } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import { seatHeld } from "../access/session.ts";
import { queueJobsFor } from "../jobs/queue.ts";

export async function authorizeLaunchNotices(
	tx: Transaction,
	mail: readonly { id: string; recipient: string | null; notice: string | null }[],
): Promise<ReadonlySet<string>> {
	const input = mail.map((m) => ({ id: m.id, recipient: m.recipient, notice: m.notice }));
	const r =
		await tx.execute(sql`SELECT i.id FROM jsonb_to_recordset(${JSON.stringify(input)}::jsonb) i(id uuid,recipient uuid,notice uuid)
 JOIN notice n ON n.id=i.notice AND n.recipient_id=i.recipient AND n.purpose='launch_milestone'
 JOIN launch_milestone m ON m.id=n.source_record_id AND m.plant_id=n.tenant_id AND m.completed_at IS NOT NULL
	AND m.removed_at IS NULL
 JOIN seat s ON s.account_id=i.recipient AND s.plant_id=n.tenant_id AND s.role IN ('owner','admin') AND ${seatHeld("s")}
 FOR SHARE OF n, s`);
	return new Set(
		z
			.array(z.object({ id: z.uuid() }))
			.parse(r.rows)
			.map((row) => row.id),
	);
}

const connected = (plant: SQL, organization?: SQL) => sql`EXISTS(SELECT FROM affiliation a WHERE a.plant_id=${plant}
	${organization ? sql`AND a.organization_id=${organization}` : sql``} AND a.ended_at IS NULL AND a.accepted_at<=clock_timestamp())`;

const launchJob = z.discriminatedUnion("event", [
	z.object({ event: z.enum(["set", "moved"]), date: z.iso.date() }),
	z.object({ event: z.literal("postponed") }),
]);
export type LaunchJob = z.infer<typeof launchJob>;

export function queueLaunchJob(plantId: string, revision: string, job: LaunchJob): SQLWrapper {
	const key = ["launch", job.event, revision, ...(job.event === "postponed" ? [] : [job.date])].join("/");
	return queueJobsFor(sql`WHERE ${connected(sql`${plantId}::uuid`)}`, {
		kind: "notification",
		tenant: sql`${plantId}::uuid`,
		subject: sql`${plantId}::uuid`,
		key: sql`${key}::text`,
		revision: sql`${revision}::bigint`,
		conflict: "skipSameKey",
	});
}

export function launchJobOf(key: string): LaunchJob {
	const [, event, , date] = key.split("/");
	return launchJob.parse({ event, date });
}

function launchText(plant: string, job: LaunchJob) {
	const church = plant.slice(0, 200);
	if (job.event === "postponed")
		return {
			title: `Launch Sunday postponed: ${church}`,
			text: `The church plant ${church} postponed Launch Sunday. No new day is set yet.`,
		};
	const day = dayText(job.date, { weekday: "long", month: "long" });
	return job.event === "set"
		? { title: `Launch Sunday set: ${church}`, text: `The church plant ${church} set Launch Sunday for ${day}.` }
		: { title: `Launch Sunday moved: ${church}`, text: `The church plant ${church} moved Launch Sunday to ${day}.` };
}

const launchPlan = z.object({
	plant: z.string(),
	recipients: z.array(
		z.object({
			organizationId: z.uuid(),
			organizationKind: z.enum(["sending_church", "sending_network"]),
			accountId: z.uuid(),
		}),
	),
});

export async function planLaunchNotice(db: Pick<Database, "execute">, plantId: string, job: LaunchJob) {
	const r = await db.execute(sql`SELECT p.name AS plant, coalesce((SELECT jsonb_agg(DISTINCT jsonb_build_object(
			'organizationId',o.id,'organizationKind',o.kind,'accountId',s.account_id))
		FROM organization o JOIN seat s ON s.organization_id=o.id AND s.role IN ('owner','admin') AND ${seatHeld("s")}
		WHERE ${connected(sql`p.id`, sql`o.id`)}),'[]'::jsonb) AS recipients
		FROM plant p WHERE p.id=${plantId}::uuid`);
	if (!r.rows[0]) return null;
	const row = launchPlan.parse(r.rows[0]);
	return { recipients: row.recipients, ...launchText(row.plant, job) };
}

export function launchDateMailGrants(input: SQLWrapper): SQLWrapper {
	return sql`SELECT i.id FROM ${input}
		JOIN notice n ON n.id=i.notice AND n.recipient_id=i.recipient AND n.purpose='launch_milestone'
		JOIN plant p ON p.id=n.source_record_id
		JOIN seat s ON s.account_id=i.recipient AND s.organization_id=n.tenant_id AND s.role IN ('owner','admin') AND ${seatHeld("s")}
		WHERE ${connected(sql`p.id`, sql`n.tenant_id`)}
		FOR SHARE OF n, s`;
}
