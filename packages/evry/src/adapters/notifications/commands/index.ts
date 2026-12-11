import type { Transaction } from "@everyfield/db/client";
import { sql, type SQL } from "@everyfield/db/query";
import { digestCadence, notificationCategory, type NotificationReply } from "@everyfield/contracts/notifications";
import {
	defaultChannelEnabled,
	defaultDigestCadence,
	notificationChannels,
	organizationCategories,
	residencyCategories,
} from "@everyfield/contracts/settings";
import { OVERSIGHT_SLOT, lockedNotificationWrites, noticeVisible, selfSql } from "@everyfield/domain/notifications";
import { z } from "zod";
import type { EvryActor } from "../../../context/actor.ts";
import type { EffectResult, ReviewedWrite } from "../../../proposals/types.ts";
import { ownerZone } from "../../clock.ts";
import { scheduleText } from "../../native.ts";
import { ownerOrAdmin } from "../../people/commands/index.ts";
import { inPlant, organizationOwnerOrAdmin } from "../reads/index.ts";

function reviewed<I>(spec: {
	operation: string;
	description: string;
	input: z.ZodType<I>;
	allowed(actor: EvryActor): boolean;
	review: ReviewedWrite<I>["review"];
	run(tx: Transaction, raw: unknown): Promise<NotificationReply<unknown>>;
}): ReviewedWrite<I> {
	return {
		operation: spec.operation,
		description: spec.description,
		input: spec.input,
		allowed: spec.allowed,
		review: spec.review,
		async execute(tx, _context, args, effectKey): Promise<EffectResult> {
			const reply = await spec.run(tx, { ...z.record(z.string(), z.unknown()).parse(args), requestKey: effectKey });
			return reply.status === "ok" ? { own: true } : { refused: reply.error.code };
		},
	};
}

const me = (actor: EvryActor) => selfSql(actor.session, actor.accountId);
const revision = sql`(SELECT a.revision::text FROM account a WHERE a.id=(SELECT account_id FROM me))`;
const unread = (ids: string[] | null) =>
	sql`SELECT n.id,n.title,split_part(n.logical_key,'/',2) AS category,n.eligible_at,
			to_char(n.eligible_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS at
		FROM notice n WHERE ${noticeVisible()} AND n.read_at IS NULL
			${ids ? sql`AND n.id=ANY(${sql.param(ids)}::uuid[])` : sql``}`;
const zone = (actor: EvryActor) => sql`(SELECT timezone FROM plant WHERE id=${actor.owner.id}::uuid)`;

type DigestSlot = Parameters<typeof scheduleText>[0];
const setSlot = z.strictObject({ weekday: z.number(), hour: z.number(), zone: z.string() });
function slotText(row: unknown) {
	const { weekday, hour, zone } = setSlot.parse(row);
	const at = (cadence: "daily" | "weekly") =>
		sql`${JSON.stringify(scheduleText({ cadence, weekday, hour } as DigestSlot, zone))}::jsonb`;
	return (cadence: SQL) => sql`CASE ${cadence} WHEN 'daily' THEN ${at("daily")} ELSE ${at("weekly")} END`;
}

const settable = notificationCategory.exclude(["launch_milestone", ...residencyCategories]);
const inContext = (actor: EvryActor, category: string) =>
	(organizationCategories as readonly string[]).includes(category) === (actor.owner.kind === "organization");
const choice = z
	.strictObject({ category: settable, channel: z.enum(["email", "in_app"]), enabled: z.boolean() })
	.refine((c) => notificationChannels(c.category).includes(c.channel), "This category has no email channel.");

export const NOTIFICATION_COMMANDS = {
	"notifications.markSelectedRead": reviewed({
		operation: "notifications.markSelectedRead",
		description:
			"Propose marking some of the user's own notifications read, by the notice ids a notifications read returned. The review lists each one. Nothing is marked until the user approves the exact review.",
		input: z.strictObject({ noticeIds: z.array(z.uuid()).min(1).max(50) }),
		allowed: inPlant,
		review(actor, value) {
			return sql`WITH ${me(actor)}, n AS (${unread(value.noticeIds)})
			SELECT jsonb_build_object('target','null'::jsonb,'changes',(SELECT jsonb_agg(jsonb_build_object('field','notice',
					'before',jsonb_build_object('id',n.id,'title',n.title,'category',n.category,'at',n.at,'zone',${zone(actor)}),
					'after','read') ORDER BY n.eligible_at DESC,n.id) FROM n)) AS review,
				jsonb_build_object('expectedRevision',${revision},'input',jsonb_build_object('noticeIds',
					(SELECT jsonb_agg(n.id ORDER BY n.eligible_at DESC,n.id) FROM n))) AS args
			WHERE EXISTS(SELECT FROM n)`;
		},
		run: lockedNotificationWrites.markSelectedRead,
	}),
	"notifications.markAllVisibleRead": reviewed({
		operation: "notifications.markAllVisibleRead",
		description:
			"Propose marking every unread notification the user's bell shows now as read. The review states how many. One that arrives after the review stays unread. Nothing is marked until the user approves the exact review.",
		input: z.strictObject({}),
		allowed: inPlant,
		review(actor) {
			return sql`WITH ${me(actor)}, n AS (${unread(null)})
			SELECT jsonb_build_object('target','null'::jsonb,'changes',jsonb_build_array(
					jsonb_build_object('field','unread','before',x.count,'after',0))) AS review,
				jsonb_build_object('expectedRevision',${revision},'input',jsonb_build_object('cutoff',
					to_char(x.newest AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))) AS args
			FROM (SELECT count(*)::int AS count,max(n.eligible_at) AS newest FROM n) x WHERE x.count>0`;
		},
		run: lockedNotificationWrites.markAllVisibleRead,
	}),
	"notifications.setPreferences": reviewed({
		operation: "notifications.setPreferences",
		description:
			"Propose turning the user's own email or in-app notifications on or off for one or more categories, as Settings > Notifications does. Task reminders are task_due and task_overdue. In a sending church or network only its own categories (oversight_digest, answer_review) are offered, to its Owners and Admins; in a church every other category. Each person sets only their own. Nothing changes until the user approves the exact review.",
		input: z.strictObject({
			choices: z
				.array(choice)
				.min(1)
				.max(20)
				.refine((v) => new Set(v.map((c) => `${c.category}:${c.channel}`)).size === v.length, "Each choice once."),
		}),
		allowed: (actor) => inPlant(actor) || organizationOwnerOrAdmin(actor),
		review(actor, value) {
			if (value.choices.some((c) => !inContext(actor, c.category)))
				return sql`SELECT jsonb_build_object('target','null'::jsonb,'changes','[]'::jsonb,'refusal',
					${actor.owner.kind === "organization" ? "Here only your organization's own notifications (the oversight digest and answers sent for review) can change. Change the others in the church you serve." : "The oversight digest is set in your sending church or network, not here."}::text) AS review,
					'{}'::jsonb AS args`;
			const asked = new Map(value.choices.map((c) => [`${c.category}:${c.channel}`, c.enabled]));
			const rows = [...new Set(value.choices.map((c) => c.category))].flatMap((category) =>
				notificationChannels(category).map((channel) => ({
					category,
					channel,
					after: asked.get(`${category}:${channel}`) ?? null,
					fallback: defaultChannelEnabled(category, channel),
				})),
			);
			return sql`WITH ${me(actor)}, k AS (
				SELECT k.n,k.category,k.channel,coalesce(p.enabled,k.fallback) AS before,
					coalesce(k.after,p.enabled,k.fallback) AS after
				FROM jsonb_to_recordset(${JSON.stringify(rows.map((r, n) => ({ n, ...r })))}::jsonb)
					AS k(n int,category text,channel text,after boolean,fallback boolean)
				LEFT JOIN notification_preference p ON p.account_id=(SELECT account_id FROM me)
					AND p.category=k.category AND p.channel=k.channel)
			SELECT jsonb_build_object('target','null'::jsonb,
					'changes',(SELECT jsonb_agg(jsonb_build_object('field',k.category||'.'||k.channel,'before',k.before,'after',k.after) ORDER BY k.n) FROM k))
				|| CASE WHEN EXISTS(SELECT FROM k WHERE k.before<>k.after) THEN '{}'::jsonb
					ELSE jsonb_build_object('refusal','These notifications are already set that way, so nothing would change.') END AS review,
				jsonb_build_object('expectedRevision',${revision},'input',jsonb_build_object('choices',coalesce(
					(SELECT jsonb_agg(jsonb_build_object('category',k.category,'channel',k.channel,'enabled',k.after) ORDER BY k.n)
						FROM k WHERE k.before<>k.after),'[]'::jsonb))) AS args
			WHERE EXISTS(SELECT FROM me)`;
		},
		run: lockedNotificationWrites.setPreferences,
	}),
	"notifications.digestCadence.set": reviewed({
		operation: "notifications.digestCadence.set",
		description:
			"Propose how often the user's own church digest comes: daily or weekly, the only choices Settings offers. It keeps the church's send day and hour. Owner or Admin. Nothing changes until the user approves the exact review.",
		input: z.strictObject({ cadence: digestCadence.describe("daily or weekly; there is no other choice") }),
		allowed: ownerOrAdmin,
		async review(actor, value, { db }) {
			const r = await db.execute(
				sql`SELECT digest_weekday AS weekday,digest_hour AS hour,timezone AS zone FROM plant WHERE id=${actor.owner.id}::uuid`,
			);
			const slot = slotText(r.rows[0]);
			return sql`WITH ${me(actor)}, x AS (
				SELECT coalesce((SELECT p.cadence FROM notification_preference p WHERE p.account_id=(SELECT account_id FROM me)
					AND p.category='planter_digest' AND p.cadence IS NOT NULL LIMIT 1),'weekly') AS before)
			SELECT jsonb_build_object('target','null'::jsonb,'changes',jsonb_build_array(jsonb_build_object('field','planter_digest.cadence',
					'before',${slot(sql`x.before`)},'after',${slot(sql`${value.cadence}::text`)})))
				|| CASE WHEN x.before<>${value.cadence}::text THEN '{}'::jsonb
					ELSE jsonb_build_object('refusal','Your church digest already comes this often, so nothing would change.') END AS review,
				jsonb_build_object('expectedRevision',${revision},'input',jsonb_build_object('plantId',pl.id,'cadence',${value.cadence}::text)) AS args
			FROM x CROSS JOIN plant pl WHERE pl.id=${actor.owner.id}::uuid AND EXISTS(SELECT FROM me)`;
		},
		run: lockedNotificationWrites.setDigestCadence,
	}),
	"notifications.oversightDigestCadence.set": reviewed({
		operation: "notifications.oversightDigestCadence.set",
		description:
			"Propose how often the user's own oversight digest comes: daily or weekly, the only choices Settings offers. It always goes out at 7:00 AM in the organization's zone, on Mondays when weekly. Owner or Admin. Each person sets only their own: when the user names someone else's digest, propose nothing and say you can change only the user's own. Nothing changes until the user approves the exact review.",
		input: z.strictObject({ cadence: digestCadence.describe("daily or weekly; there is no other choice") }),
		allowed: organizationOwnerOrAdmin,
		async review(actor, value, { db }) {
			const slot = slotText({ ...OVERSIGHT_SLOT, zone: await ownerZone(db, actor) });
			return sql`WITH ${me(actor)}, x AS (
				SELECT coalesce((SELECT p.cadence FROM notification_preference p WHERE p.account_id=(SELECT account_id FROM me)
					AND p.category='oversight_digest' AND p.cadence IS NOT NULL LIMIT 1),${defaultDigestCadence.oversight_digest}::text) AS before)
			SELECT jsonb_build_object('target','null'::jsonb,'changes',jsonb_build_array(jsonb_build_object('field','oversight_digest.cadence',
					'before',${slot(sql`x.before`)},'after',${slot(sql`${value.cadence}::text`)})))
				|| CASE WHEN x.before<>${value.cadence}::text THEN '{}'::jsonb
					ELSE jsonb_build_object('refusal','Your oversight digest already comes this often, so nothing would change.') END AS review,
				jsonb_build_object('expectedRevision',${revision},'input',jsonb_build_object('organizationId',o.id,
					'organizationKind',o.kind,'cadence',${value.cadence}::text)) AS args
			FROM x CROSS JOIN organization o WHERE o.id=${actor.owner.id}::uuid AND EXISTS(SELECT FROM me)`;
		},
		run: lockedNotificationWrites.setOversightDigestCadence,
	}),
} as const;
