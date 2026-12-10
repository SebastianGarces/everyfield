import * as c from "@everyfield/contracts/dashboard";
import type { PlantSetup } from "@everyfield/contracts/identity";
import type { Database } from "@everyfield/db/client";
import { sql, type SQL } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import { liveRead, type RequestActor } from "../access/session.ts";
import { organizationSeatContext } from "../access/organization-seat.ts";
import { plantViewer } from "../documents/access.ts";
import { readPlantSetupComplete } from "../identity/reads.ts";
import { sentFromSql } from "../identity/invitation-core.ts";
import { invitationDeliveryOf, latestInvitationMail, latestInvitationMailOf } from "../identity/index.ts";
import { authorizeTriage } from "../feedback/index.ts";
import { heldMeeting } from "../meetings/index.ts";
import { teamLogin } from "../people/index.ts";

type Db = Pick<Database, "execute">;
type Scope = { plantId: string; accountId: string; seatId: string; live: SQL; admin: SQL; member: boolean };

class Refusal extends Error {
	readonly code: c.DashboardError["code"];
	constructor(code: c.DashboardError["code"]) {
		super(code);
		this.code = code;
	}
}
const deny = (code: c.DashboardError["code"] = "access_denied"): never => {
	throw new Refusal(code);
};
async function settle<T>(body: () => Promise<T>): Promise<c.DashboardReply<T>> {
	try {
		return { status: "ok", value: await body() };
	} catch (error) {
		if (error instanceof Refusal) return { status: "refused", error: { code: error.code } };
		throw error;
	}
}
function scopeOf(authority: RequestActor): Scope {
	const viewer = plantViewer(authority);
	if (!viewer) return deny();
	const member = viewer.access.role === "member";
	return {
		plantId: viewer.plantId,
		accountId: viewer.accountId,
		seatId: viewer.access.seatId ?? deny(),
		live: liveRead(viewer.access),
		admin: member ? sql`false` : liveRead(viewer.access, true),
		member,
	};
}
const iso = (value: SQL) => sql`to_char(${value} AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

const seatPerson = teamLogin(sql`x.linked_account_id`, sql`x.plant_id`);

const gapColumns = (p: SQL) => sql`
	NOT EXISTS(SELECT FROM person x WHERE x.plant_id=${p} AND x.state='live' AND NOT ${seatPerson}) AS gap_add_people,
	NOT EXISTS(SELECT FROM meeting m WHERE m.plant_id=${p} AND m.type='vision_meeting' AND m.retired_at IS NULL
		AND m.status<>'cancelled') AS gap_plan_vision_meeting,
	NOT EXISTS(SELECT FROM meeting m WHERE m.plant_id=${p} AND m.type='prelaunch_practice' AND m.retired_at IS NULL
		AND m.status<>'cancelled') AS gap_plan_practice_service,
	NOT EXISTS(SELECT FROM launch_milestone lm WHERE lm.plant_id=${p} AND lm.template_key='promotion.plan'
		AND lm.removed_at IS NULL AND lm.completed_at IS NOT NULL) AS gap_choose_promotion_plan,
	(SELECT count(*) FROM seat s WHERE s.plant_id=${p} AND s.ended_at IS NULL)
		+ (SELECT count(*) FROM invitation i WHERE i.tenant_id=${p} AND i.purpose='seat' AND i.state='pending') <= 1
		AS gap_invite_team,
	NOT EXISTS(SELECT FROM launch l WHERE l.plant_id=${p} AND (l.target_date IS NOT NULL OR l.actual_date IS NOT NULL))
		AS gap_set_launch_date,
	(SELECT onboarding_completed_at IS NOT NULL FROM plant WHERE id=${p}) AS setup_complete,
	(SELECT phase FROM plant WHERE id=${p}) AS gap_phase`;
const gapRow = z.object({
	gap_add_people: z.boolean(),
	gap_plan_vision_meeting: z.boolean(),
	gap_plan_practice_service: z.boolean(),
	gap_choose_promotion_plan: z.boolean(),
	gap_invite_team: z.boolean(),
	gap_set_launch_date: z.boolean(),
	setup_complete: z.boolean(),
	gap_phase: z.int(),
});
function gapsOf(raw: unknown): c.SetupGaps {
	const r = gapRow.parse(raw);
	const open: Record<c.SetupStep, boolean> = {
		add_people: r.gap_add_people,
		plan_vision_meeting: r.gap_plan_vision_meeting,
		plan_practice_service: r.gap_plan_practice_service,
		choose_promotion_plan: r.gap_choose_promotion_plan,
		invite_team: r.gap_invite_team,
		set_launch_date: r.gap_set_launch_date,
	};
	return { setupComplete: r.setup_complete, gaps: c.phaseSetupSteps(r.gap_phase).filter((s) => open[s]) };
}

const PROMPT_SECTION = "overview_prompts";
const dismissedColumn = (scope: Scope) => sql`(SELECT coalesce(jsonb_agg(DISTINCT a.metadata->>'prompt'),'[]')
	FROM audit_event a WHERE a.actor_id=${scope.accountId}::uuid AND a.action='settings.changed'
	AND a.tenant_id=${scope.plantId}::uuid AND a.metadata->>'section'=${PROMPT_SECTION}) AS dismissed`;
const dismissedOf = (raw: unknown) => z.array(c.promptKey).parse(raw);

const frameRow = z.object({
	ok: z.boolean(),
	admin: z.boolean().nullable(),
	name: z.string().nullable(),
	phase: z.int().nullable(),
	timezone: z.string().nullable(),
	today: z.string().nullable(),
	created_on: z.string().nullable(),
	dismissed: z.unknown(),
	invitations: z.array(latestInvitationMail).nullable(),
	invited_by: z.string().nullable(),
});
const invitedBy = (scope: Scope) => sql`(SELECT nullif(btrim(n.display_name),'') FROM seat s
	JOIN invitation i ON i.id=s.invitation_id AND i.tenant_id=s.plant_id AND i.purpose='seat' AND i.role='member'
		AND i.state='accepted' AND i.accepted_account_id=s.account_id
	CROSS JOIN LATERAL seat_identity(i.inviter_id) n
	WHERE s.id=${scope.seatId}::uuid AND s.role='member' AND s.ended_at IS NULL
		AND NOT EXISTS(SELECT FROM lifecycle_witness w WHERE w.kind='account' AND w.opaque_subject_id=i.inviter_id
			AND w.state<>'cancelled'))`;
const pendingSeatMail = (p: SQL) => sql`(SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') FROM (
	SELECT coalesce(i.resent_at,i.created_at) AS queued_at, clock_timestamp() AS read_at, latest.*
	FROM invitation i ${latestInvitationMailOf(sql`i`)}
	WHERE i.tenant_id=${p} AND i.purpose='seat' AND i.state='pending'
		AND ${sentFromSql(sql`i`)}>clock_timestamp()-interval '720 hours') x)`;

export const dashboardReader = {
	async resolveHome(db: Db, authority: RequestActor | null): Promise<PlantSetup> {
		if (!authority) return "none";
		if (organizationSeatContext(authority)) return "organization";
		const context = authority.actor.context;
		if (context.kind === "account") return (await authorizeTriage(db, authority)) ? "triage" : "none";
		if (context.kind !== "seat" || context.owner.kind !== "plant") return "none";
		return (await readPlantSetupComplete(db, authority.session, context.owner)) ? "complete" : "incomplete";
	},

	async readPlantName(db: Db, authority: RequestActor) {
		return settle(async () => {
			const scope = scopeOf(authority);
			const { rows } = await db.execute(sql`SELECT pl.name FROM (SELECT ${scope.live} AS ok) g
	JOIN plant pl ON g.ok AND pl.id=${scope.plantId}::uuid`);
			const r = z.object({ name: z.string() }).safeParse(rows[0]);
			if (!r.success) return deny();
			return r.data.name;
		});
	},

	async readSetupGaps(db: Db, authority: RequestActor) {
		return settle(async () => {
			const scope = scopeOf(authority);
			const { rows } = await db.execute(sql`SELECT g.ok,q.* FROM (SELECT ${scope.live} AS ok) g
	LEFT JOIN LATERAL (SELECT ${gapColumns(sql`${scope.plantId}::uuid`)}) q ON g.ok`);
			const r = rows[0];
			if (!r || r.ok !== true) return deny();
			return c.setupGaps.parse(gapsOf(r));
		});
	},

	async readPromptState(db: Db, authority: RequestActor) {
		return settle(async () => {
			const scope = scopeOf(authority);
			const { rows } = await db.execute(sql`SELECT g.ok,q.* FROM (SELECT ${scope.live} AS ok) g
	LEFT JOIN LATERAL (SELECT ${dismissedColumn(scope)}) q ON g.ok`);
			const r = rows[0];
			if (!r || r.ok !== true) return deny();
			return { dismissed: dismissedOf(r.dismissed) } satisfies z.output<typeof c.promptState>;
		});
	},

	async readAvailableActions(db: Db, authority: RequestActor) {
		return settle(async () => {
			const scope = scopeOf(authority);
			const p = sql`${scope.plantId}::uuid`;
			const { rows } = await db.execute(sql`SELECT g.ok,g.admin,pl.name,pl.phase,pl.timezone,
	to_char((clock_timestamp() AT TIME ZONE pl.timezone)::date,'YYYY-MM-DD') AS today,
	to_char(((SELECT min(t.occurred_at) FROM phase_transition t WHERE t.plant_id=pl.id AND t.kind='creation')
		AT TIME ZONE pl.timezone)::date,'YYYY-MM-DD') AS created_on,
	${dismissedColumn(scope)}, CASE WHEN g.admin THEN ${pendingSeatMail(p)} END AS invitations,
	${scope.member ? invitedBy(scope) : sql`NULL::text`} AS invited_by, q.*
 FROM (SELECT ${scope.live} AS ok, ${scope.admin} AS admin) g
 LEFT JOIN plant pl ON g.ok AND pl.id=${p}
 LEFT JOIN LATERAL (SELECT ${gapColumns(p)}) q ON pl.id IS NOT NULL`);
			const r = frameRow.parse(rows[0]);
			if (!r.ok || r.name === null || r.phase === null || !r.timezone || !r.today) return deny();
			const setup = gapsOf(rows[0]);
			const admin = r.admin === true;
			const dismissed = new Set(dismissedOf(r.dismissed));
			const firstWeek = r.created_on !== null && Date.parse(r.today) - Date.parse(r.created_on) < 7 * 86_400_000;
			return c.overviewFrame.parse({
				plantName: r.name,
				phase: r.phase,
				timeZone: r.timezone,
				today: r.today,
				firstWeek,
				role: authority.actor.context.kind === "seat" ? authority.actor.context.role : "member",
				actions: admin ? c.QUICK_ACTIONS : [],
				setup,
				prompts: admin ? c.PROMPTS.filter((k) => setup.gaps.includes(c.PROMPT_STEP[k]) && !dismissed.has(k)) : [],
				notSentInvitations: admin
					? (r.invitations ?? []).filter((m) => invitationDeliveryOf(m).state === "not_sent").length
					: 0,
				invitedBy: r.invited_by,
			});
		});
	},

	async readMetrics(db: Db, authority: RequestActor) {
		return settle(async () => {
			const scope = scopeOf(authority);
			const p = sql`${scope.plantId}::uuid`;
			const { rows } = await db.execute(sql`SELECT g.ok,q.* FROM (SELECT ${scope.live} AS ok) g
	LEFT JOIN LATERAL (SELECT
	(SELECT count(*)::int FROM person x WHERE x.plant_id=${p} AND x.state='live'
		AND x.stage IN ('core_group','launch_team','leader') AND NOT ${seatPerson}) AS recruited,
	(SELECT count(*)::int FROM person x WHERE x.plant_id=${p} AND x.state='live') AS people,
	(SELECT count(*)::int FROM task t JOIN plant pl ON pl.id=t.plant_id WHERE t.plant_id=${p} AND t.parent_id IS NULL
		AND t.deleted_at IS NULL AND t.status NOT IN ('complete','no_longer_needed')
		AND EXISTS(SELECT FROM task_assignee ta WHERE ta.task_id=t.id AND ta.account_id=${scope.accountId}::uuid)
		AND ((t.due_kind='timed' AND t.due_at<clock_timestamp())
			OR (t.due_kind='date_only' AND ((t.due_date+1)::timestamp AT TIME ZONE pl.timezone)<=clock_timestamp())))
		AS my_overdue,
	(SELECT count(*)::int FROM meeting m WHERE m.plant_id=${p} AND m.type='vision_meeting' AND ${heldMeeting()}) AS vision) q ON g.ok`);
			const r = rows[0];
			if (!r || r.ok !== true) return deny();
			return c.metrics.parse({
				recruited: r.recruited,
				people: r.people,
				myOverdueTasks: r.my_overdue,
				visionMeetings: r.vision,
			});
		});
	},

	async readActivity(db: Db, authority: RequestActor) {
		return settle(async () => {
			const scope = scopeOf(authority);
			const p = sql`${scope.plantId}::uuid`;
			const actions = ACTIVITY_ACTIONS.map((a) => sql`${a}`);
			const { rows } = await db.execute(sql`SELECT g.ok,(SELECT timezone FROM plant WHERE g.ok AND id=${p}) AS timezone,
	CASE WHEN g.ok THEN (SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.occurred_at DESC,e.id DESC),'[]') FROM (
	SELECT a.id,a.occurred_at,${iso(sql`a.occurred_at`)} AS at,a.action,a.kind,a.metadata->>'event' AS event,
		a.after_value,a.actor_id,(SELECT i.display_name FROM seat_identity(a.actor_id) i LIMIT 1) AS actor_name,
		a.subject_id,x.display_name AS person_name,m.title AS meeting_title,m.type AS meeting_type,t.title AS task_title,
		pt.to_phase
	FROM audit_event a
	LEFT JOIN person x ON a.subject_type='person' AND x.id=a.subject_id AND x.tenant_id=${p}
	LEFT JOIN meeting m ON a.subject_type='meeting' AND m.id=a.subject_id AND m.plant_id=${p}
	LEFT JOIN task t ON a.subject_type='task' AND t.id=a.subject_id AND t.plant_id=${p}
	LEFT JOIN phase_transition pt ON a.action IN ('phase.declared','phase.transitioned') AND pt.operation_id=a.id
		AND pt.plant_id=${p}
	WHERE a.tenant_id=${p} AND a.action IN (${sql.join(actions, sql`,`)}) AND a.kind<>'noop' AND (
		(a.action='people.created' AND x.id IS NOT NULL)
		OR (a.action='meetings.finalized' AND a.kind IN ('finalize','complete','reconcile') AND m.retired_at IS NULL
			AND m.id IS NOT NULL)
		OR (a.action='tasks.completed' AND t.deleted_at IS NULL AND t.id IS NOT NULL)
		OR (a.action IN ('launch.changed','launch.outcome_recorded') AND a.subject_type='launch')
		OR (a.action='launch.corrected' AND a.subject_type='launch' AND a.metadata->>'event'='outcome_corrected')
		OR (a.action IN ('phase.declared','phase.transitioned') AND g.admin AND pt.id IS NOT NULL))
	ORDER BY a.occurred_at DESC,a.id DESC LIMIT ${c.ACTIVITY_LIMIT + 1}) e) END AS entries
 FROM (SELECT ${scope.live} AS ok, ${scope.admin} AS admin) g`);
			const r = z
				.object({ ok: z.boolean(), timezone: z.string().nullable(), entries: z.array(eventRow).nullable() })
				.parse(rows[0]);
			if (!r.ok || !r.timezone || !r.entries) return deny();
			const entries = r.entries.flatMap((e) => {
				const change = changeOf(e);
				return change
					? [
							{
								id: e.id,
								at: e.at,
								actor:
									e.actor_id && e.actor_name !== null ? { accountId: e.actor_id, displayName: e.actor_name } : null,
								change,
							},
						]
					: [];
			});
			return c.activity.parse({
				timeZone: r.timezone,
				entries: entries.slice(0, c.ACTIVITY_LIMIT),
				more: r.entries.length > c.ACTIVITY_LIMIT,
			});
		});
	},
};

const ACTIVITY_ACTIONS = [
	"people.created",
	"meetings.finalized",
	"tasks.completed",
	"launch.changed",
	"launch.outcome_recorded",
	"launch.corrected",
	"phase.declared",
	"phase.transitioned",
] as const;
const eventRow = z.object({
	id: z.uuid(),
	at: z.string(),
	action: z.enum(ACTIVITY_ACTIONS),
	kind: z.string(),
	event: z.string().nullable(),
	after_value: z.record(z.string(), z.unknown()).nullable(),
	actor_id: z.uuid().nullable(),
	actor_name: z.string().nullable(),
	subject_id: z.uuid(),
	person_name: z.string().nullable(),
	meeting_title: z.string().nullable(),
	meeting_type: z.string().nullable(),
	task_title: z.string().nullable(),
	to_phase: z.number().int().nullable(),
});
function changeOf(e: z.infer<typeof eventRow>): c.Change | null {
	const after = e.after_value ?? {};
	const date = (v: unknown) => (typeof v === "string" ? v.slice(0, 10) : null);
	switch (e.action) {
		case "people.created":
			return c.change.parse({ kind: "person_added", personId: e.subject_id, name: e.person_name ?? "" });
		case "meetings.finalized":
			return c.change.parse({
				kind: e.kind === "reconcile" ? "attendance_corrected" : "meeting_held",
				meetingId: e.subject_id,
				title: e.meeting_title,
				meetingType: e.meeting_type,
			});
		case "tasks.completed":
			return c.change.parse({ kind: "task_completed", taskId: e.subject_id, title: e.task_title ?? "" });
		case "launch.changed": {
			const event = c.launchDateEvent.safeParse(e.event);
			return event.success
				? c.change.parse({ kind: "launch_date", event: event.data, date: date(after.targetDate) })
				: null;
		}
		case "launch.outcome_recorded":
			return c.change.parse({ kind: "launch_recorded", date: date(after.actualDate) });
		case "launch.corrected":
			return c.change.parse({ kind: "launch_corrected", date: date(after.actualDate) });
		case "phase.declared":
		case "phase.transitioned":
			return c.change.parse({ kind: "phase_changed", phase: e.to_phase });
	}
}

export const dashboardWriter = {
	async dismissPrompt(db: Db, authority: RequestActor, raw: unknown) {
		return settle(async () => {
			const scope = scopeOf(authority);
			const input = c.dismissPromptRequest.safeParse(raw);
			if (!input.success) return deny("invalid_input");
			const prompt = input.data.prompt;
			const { rows } = await db.execute(sql`WITH g AS (SELECT ${scope.live} AS ok),
 done AS (SELECT EXISTS(SELECT FROM audit_event a WHERE a.actor_id=${scope.accountId}::uuid AND a.action='settings.changed'
	AND a.tenant_id=${scope.plantId}::uuid AND a.metadata->>'section'=${PROMPT_SECTION}
	AND a.metadata->>'prompt'=${prompt}) AS done),
 ins AS (INSERT INTO audit_event(tenant_id,actor_id,action,kind,subject_type,subject_id,metadata)
	SELECT ${scope.plantId}::uuid,${scope.accountId}::uuid,'settings.changed','edit','seat',${scope.seatId}::uuid,
	jsonb_build_object('section',${PROMPT_SECTION}::text,'fields',jsonb_build_array('dismissedPrompts'),'prompt',${prompt}::text)
	FROM g, done WHERE g.ok AND NOT done.done RETURNING id)
 SELECT g.ok,(SELECT count(*)::int FROM ins) AS written FROM g`);
			const r = rows[0];
			if (!r || r.ok !== true) return deny();
			return { outcome: r.written === 1 ? "changed" : "noop", prompt } satisfies z.output<typeof c.dismissPromptResult>;
		});
	},
};
