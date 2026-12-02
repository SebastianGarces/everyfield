import * as C from "@everyfield/contracts/oversight";
import { sql, type SQL } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import { readCatalog } from "../phases/catalog.ts";
import { PLAN } from "../tasks/upnext.ts";
import { milestonesCompleted, milestonesTotal } from "./launch.ts";

export const guidedStepsBody = (p: SQL, org: SQL) => sql`WITH plan AS (SELECT * FROM jsonb_to_recordset(${PLAN}::jsonb)
		s(key text,phase int,article uuid)),
	counted AS (SELECT t.step_key,t.status='complete' AS done,t.step_organization_id AS org FROM task t
		WHERE t.plant_id=${p} AND t.parent_id IS NULL AND t.step_key IS NOT NULL AND t.deleted_at IS NULL
		AND t.status<>'no_longer_needed'),
	steps AS (SELECT coalesce(s.phase,(SELECT coalesce((SELECT min(x.phase) FROM plan x WHERE x.article=r.article_id),r.phase)
			FROM article_revision r WHERE r.tenant_id=c.org AND r.steps @> jsonb_build_array(jsonb_build_object('key',c.step_key))
			ORDER BY r.revision_number DESC LIMIT 1)) AS phase,c.done
		FROM counted c LEFT JOIN plan s ON s.key=c.step_key
		UNION ALL
		SELECT s.phase,true FROM catch_up_step u JOIN plan s ON s.key=u.step_key
		WHERE u.plant_id=${p} AND u.answer='done' AND NOT EXISTS(SELECT FROM counted c WHERE c.step_key=u.step_key))
	SELECT json_build_object(
		'phases',(SELECT coalesce(json_agg(json_build_object('phase',x.phase,'done',x.done,'open',x.open) ORDER BY x.phase),'[]'::json)
			FROM (SELECT phase,(count(*) FILTER (WHERE done))::int AS done,(count(*) FILTER (WHERE NOT done))::int AS open
				FROM steps WHERE phase IS NOT NULL GROUP BY phase) x),
		'launchMilestones',(SELECT json_build_object('completed',${milestonesCompleted(p)},'total',${milestonesTotal(p)})
			FROM launch l WHERE l.plant_id=${p} AND l.target_date IS NOT NULL),
		'organization',CASE WHEN EXISTS(SELECT FROM article_editor_state e WHERE e.organization_id=${org} AND e.state='published')
			THEN json_build_object('added',(SELECT count(*) FROM counted c WHERE c.org=${org})::int,
				'finished',(SELECT count(*) FROM counted c WHERE c.org=${org} AND c.done)::int) END)`;

const count = z.int().min(0);
const guidedRow = z.object({
	phases: z.array(z.object({ phase: z.int(), done: count, open: count })),
	launchMilestones: z.object({ completed: count, total: count }).nullable(),
	organization: z.object({ added: count, finished: count }).nullable(),
});

export async function guidedStepsOf(raw: unknown): Promise<C.GuidedStepCounts | null> {
	const r = guidedRow.parse(raw);
	if (!r.phases.length && !r.launchMilestones) return null;
	const { phases } = await readCatalog();
	return C.guidedStepCounts.parse({
		...r,
		phases: r.phases.map((x) => ({ ...x, name: phases.find((p) => p.phase === x.phase)?.name })),
	});
}
