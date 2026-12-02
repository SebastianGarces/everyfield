import { requestIdentity, type RequestIdentity } from "@everyfield/contracts/common";
import * as c from "@everyfield/contracts/phases";
import type { Database, Transaction } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import { randomUUID } from "node:crypto";
import "server-only";
import { z } from "zod";
import type { RequestActor } from "../access/session.ts";
import { hash } from "../operations/canonical.ts";
import { auditTransaction } from "../operations/writes.ts";
import { declarable, deny, entryJson, entryOf, parse, scopeOf, settle, type Scope } from "./core.ts";
import { declaration } from "./declaration.ts";
import { releaseUpNext } from "../tasks/upnext.ts";

type PhaseAdvance = {
	plantName: string;
	transitionId: string;
	fromPhase: c.PhaseNumber;
	toPhase: c.PhaseNumber;
	recipients: {
		organizationId: string;
		organizationKind: "sending_church" | "sending_network";
		accountId: string;
		address: string;
	}[];
};
export type PhaseNotices = (tx: Transaction, advance: PhaseAdvance) => Promise<unknown>;

const priorKey = (scope: Scope, requestKey: string) =>
	sql`prior AS (SELECT a.request_identity,a.result FROM audit_event a WHERE a.tenant_id=${scope.plantId}::uuid AND a.request_key=${requestKey})`;
const locked = (scope: Scope) =>
	sql`cur AS (SELECT p.id,p.name,p.phase,p.revision FROM plant p WHERE p.id=${scope.plantId}::uuid AND (SELECT ok FROM gate)
 AND NOT EXISTS(SELECT FROM prior) FOR UPDATE)`;
const priorRow = z.object({ request_identity: z.unknown(), result: z.unknown() }).nullable();
const outcomeRow = z.object({ ok: z.boolean().nullable(), result: z.unknown().nullable(), prior: priorRow });

function identityOf(
	scope: Scope,
	operation: "phases.declare" | "phases.transition",
	q: { requestKey: string; expectedRevision: string; input: unknown },
) {
	return requestIdentity.parse({
		owner: { kind: "plant", id: scope.plantId },
		actorId: scope.accountId,
		operation,
		requestKey: q.requestKey,
		digest: hash({ operation, expectedRevision: q.expectedRevision, input: q.input }),
	});
}
function replay(prior: NonNullable<z.infer<typeof priorRow>>, identity: RequestIdentity) {
	const stored = requestIdentity.safeParse(prior.request_identity);
	if (
		!stored.success ||
		stored.data.actorId !== identity.actorId ||
		stored.data.operation !== identity.operation ||
		stored.data.digest !== identity.digest
	)
		deny("idempotency_conflict");
	return prior.result;
}
async function refusal(db: Pick<Database, "execute">, scope: Scope, requestKey: string) {
	const { rows } = await db.execute(sql`WITH ${priorKey(scope, requestKey)}
 SELECT ${scope.admin} AS ok,(SELECT to_jsonb(prior) FROM prior) AS prior,p.phase,p.revision::text AS revision,
 ${declarable(sql`p.id`)} AS declarable FROM plant p WHERE p.id=${scope.plantId}::uuid`);
	const r = z
		.object({ ok: z.boolean(), prior: priorRow, phase: c.phaseNumber, revision: z.string(), declarable: z.boolean() })
		.parse(rows[0]);
	return { ...r, state: c.journeyState.parse({ phase: r.phase, revision: r.revision, declarable: r.declarable }) };
}

const declared = z.object({ phase: c.phaseNumber, revision: z.string(), entry: z.unknown() });
const moved = z.object({
	outcome: z.enum(["moved", "noop"]),
	receiptId: z.uuid(),
	phase: c.phaseNumber,
	revision: z.string(),
	declarable: z.boolean(),
	entry: z.unknown().nullable(),
});
const declareAnswer = (raw: unknown): c.DeclareResult => {
	const r = declared.parse(raw);
	return c.declareResult.parse({
		state: { phase: r.phase, revision: r.revision, declarable: false },
		entry: entryOf(r.entry),
	});
};
const transitionAnswer = (raw: unknown): c.TransitionResult => {
	const r = moved.parse(raw);
	const state = c.journeyState.parse({ phase: r.phase, revision: r.revision, declarable: r.declarable });
	return c.transitionResult.parse(
		r.outcome === "noop"
			? { outcome: "noop", receiptId: r.receiptId, state }
			: { outcome: "moved", receiptId: r.receiptId, state, entry: entryOf(r.entry) },
	);
};

const recipientRow = z.object({
	organizationId: z.uuid(),
	organizationKind: z.enum(["sending_church", "sending_network"]),
	accountId: z.uuid(),
	address: z.email(),
});

export function createPhaseWriter(config: { notices: PhaseNotices }) {
	return {
		async declare(db: Database | Transaction, authority: RequestActor, raw: unknown) {
			return settle(async () => {
				const scope = scopeOf(authority);
				const q = parse(c.declareRequest, raw);
				const identity = identityOf(scope, "phases.declare", q);
				const op = randomUUID();
				const { rows } =
					await db.execute(sql`WITH gate AS (SELECT ${scope.admin} AS ok), ${priorKey(scope, q.requestKey)},
 ${locked(scope)}, fit AS (SELECT * FROM cur WHERE revision=${q.expectedRevision}::bigint),
 ${declaration(sql`fit`, q.input.phase, op)},
 bumped AS (UPDATE plant p SET phase=d.to_phase,revision=p.revision+1 FROM declared d WHERE p.id=d.plant_id RETURNING p.revision),
 answer AS (SELECT jsonb_build_object('phase',d.to_phase,'revision',(SELECT revision::text FROM bumped),
  'entry',${entryJson(sql`d`, sql`${scope.accountId}::uuid`)}) AS v FROM declared d),
 aud AS (INSERT INTO audit_event(id,tenant_id,actor_id,action,kind,subject_type,subject_id,before_value,after_value,
  before_revision,after_revision,request_key,request_identity,result,metadata)
  SELECT ${op}::uuid,${scope.plantId}::uuid,${scope.accountId}::uuid,'phase.declared','create','plant',${scope.plantId}::uuid,
  jsonb_build_object('phase',d.from_phase),jsonb_build_object('phase',d.to_phase),f.revision,(SELECT revision FROM bumped),
  ${q.requestKey},${JSON.stringify(identity)}::jsonb,(SELECT v FROM answer),jsonb_build_object('transitionId',d.id)
  FROM declared d, fit f)
 SELECT (SELECT ok FROM gate) AS ok,(SELECT v FROM answer) AS result,(SELECT to_jsonb(prior) FROM prior) AS prior`);
				const r = outcomeRow.parse(rows[0]);
				if (r.prior) return declareAnswer(replay(r.prior, identity));
				if (r.result) return declareAnswer(r.result);
				const why = await refusal(db, scope, q.requestKey);
				if (why.prior) return declareAnswer(replay(why.prior, identity));
				if (!why.ok) deny("access_denied");
				if (!why.declarable) deny("already_declared");
				deny("revision_conflict", { state: why.state });
			});
		},

		async transition(db: Database | Transaction, authority: RequestActor, raw: unknown) {
			return settle(async () => {
				const scope = scopeOf(authority);
				const q = parse(c.transitionRequest, raw);
				const checked = c.checkReason(q.input.reason);
				if (!checked.ok) deny("invalid_reason", { problem: checked.problem });
				const identity = identityOf(scope, "phases.transition", q);
				const to = q.input.toPhase;
				const answer = await auditTransaction(db, async (tx) => {
					const op = randomUUID();
					const { rows } =
						await tx.execute(sql`WITH gate AS (SELECT ${scope.admin} AS ok), ${priorKey(scope, q.requestKey)},
 ${locked(scope)}, fit AS (SELECT * FROM cur WHERE revision=${q.expectedRevision}::bigint),
 step AS (INSERT INTO phase_transition(plant_id,kind,from_phase,to_phase,reason,occurred_at,recorded_at,operation_id)
  SELECT f.id,CASE WHEN f.phase=${to}::int THEN 'noop' ELSE 'movement' END,f.phase,${to}::int,${checked.reason},
  clock_timestamp(),clock_timestamp(),${op}::uuid FROM fit f RETURNING *),
 bumped AS (UPDATE plant p SET phase=m.to_phase,revision=p.revision+1 FROM step m WHERE p.id=m.plant_id AND m.kind='movement'
  RETURNING p.revision),
 answer AS (SELECT jsonb_build_object('outcome',CASE m.kind WHEN 'noop' THEN 'noop' ELSE 'moved' END,'receiptId',m.id,
  'phase',m.to_phase,'revision',coalesce((SELECT revision FROM bumped),f.revision)::text,
  'declarable',m.kind='noop' AND ${declarable(sql`f.id`)},
  'entry',CASE WHEN m.kind='movement' THEN ${entryJson(sql`m`, sql`${scope.accountId}::uuid`)} END) AS v FROM step m, fit f),
 aud AS (INSERT INTO audit_event(id,tenant_id,actor_id,action,kind,subject_type,subject_id,before_value,after_value,
  before_revision,after_revision,request_key,request_identity,result,metadata)
  SELECT ${op}::uuid,${scope.plantId}::uuid,${scope.accountId}::uuid,'phase.transitioned',
  CASE m.kind WHEN 'noop' THEN 'noop' ELSE 'edit' END,'plant',${scope.plantId}::uuid,jsonb_build_object('phase',m.from_phase),
  jsonb_build_object('phase',m.to_phase),f.revision,coalesce((SELECT revision FROM bumped),f.revision),${q.requestKey},
  ${JSON.stringify(identity)}::jsonb,(SELECT v FROM answer),jsonb_build_object('transitionId',m.id,'kind',m.kind)
  FROM step m, fit f),
 told AS MATERIALIZED (SELECT ac.id FROM account ac
  WHERE EXISTS(SELECT FROM step m WHERE m.kind='movement' AND m.to_phase>m.from_phase)
  AND ac.id IN (SELECT s.account_id FROM affiliation a JOIN seat s ON s.organization_id=a.organization_id
   AND s.role IN ('owner','admin') AND s.ended_at IS NULL WHERE a.plant_id=${scope.plantId}::uuid AND a.ended_at IS NULL)
  ORDER BY ac.id FOR KEY SHARE OF ac),
 links AS MATERIALIZED (SELECT a.organization_id FROM affiliation a
  WHERE (SELECT count(*) FROM told)>0 AND a.plant_id=${scope.plantId}::uuid AND a.ended_at IS NULL
  AND a.accepted_at<=clock_timestamp() ORDER BY a.id FOR SHARE OF a),
 recipients AS (SELECT DISTINCT o.id AS "organizationId",o.kind AS "organizationKind",s.account_id AS "accountId",
  ac.email AS address FROM links a
  JOIN organization o ON o.id=a.organization_id
  JOIN seat s ON s.organization_id=o.id AND s.role IN ('owner','admin') AND s.ended_at IS NULL AND s.accepted_at<=clock_timestamp()
  CROSS JOIN LATERAL access_account_contact(s.account_id) ac)
 SELECT (SELECT ok FROM gate) AS ok,(SELECT v FROM answer) AS result,(SELECT to_jsonb(prior) FROM prior) AS prior,
  (SELECT name FROM cur) AS plant_name,
  coalesce((SELECT jsonb_agg(to_jsonb(r)) FROM recipients r),'[]') AS recipients`);
					const r = outcomeRow
						.extend({
							plant_name: z.string().nullable(),
							recipients: z.array(recipientRow),
						})
						.parse(rows[0]);
					if (r.prior) return transitionAnswer(replay(r.prior, identity));
					if (!r.result) return null;
					const answer = transitionAnswer(r.result);
					if (answer.outcome === "moved") await releaseUpNext(tx, scope.plantId, { moved: true });
					if (answer.outcome === "moved" && r.recipients.length) {
						const { entry } = answer;
						if (entry.kind !== "movement") throw Error(`A phase move answered with a ${entry.kind} entry`);
						await config.notices(tx, {
							plantName: r.plant_name ?? "",
							transitionId: entry.id,
							fromPhase: entry.fromPhase,
							toPhase: entry.toPhase,
							recipients: r.recipients,
						});
					}
					return answer;
				});
				if (answer) return answer;
				const why = await refusal(db, scope, q.requestKey);
				if (why.prior) return transitionAnswer(replay(why.prior, identity));
				if (!why.ok) deny("access_denied");
				deny("revision_conflict", { state: why.state });
			});
		},
	};
}
export type PhaseWriter = ReturnType<typeof createPhaseWriter>;
