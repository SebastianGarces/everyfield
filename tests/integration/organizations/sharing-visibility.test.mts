import "../platform/setup.mts";
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import { fixture } from "../identity/invitations-support.mts";
import { seeds, type Actor as SeededActor, type Workspace } from "../../support/fixture.mts";
import { authorityOf } from "../people/people-support.mts";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { accountId } from "../../../packages/contracts/src/common/index.ts";
import {
	createOrganizationAdapter,
	pipelineWriter,
	programWriter,
	readHistory,
	readPipelineBoard,
	readPipelinePersonRecord,
} from "../../../packages/domain/src/organizations/index.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";

type Actor = Pick<SeededActor, "id" | "session" | "email">;
let f: Awaited<ReturnType<typeof fixture>>;
let grace: Workspace & { kind: "organization" };
let hill: Workspace & { kind: "organization" };
let dana: Actor, luis: Actor, ana: Actor, dee: Actor, ben: Actor, casey: Actor, riley: Actor, jordan: Actor;
const caseyPerson = randomUUID();
const rileyPerson = randomUUID();
const jordanPerson = randomUUID();

const authority = (a: Pick<Actor, "session">) => authorityOf(f.db, a);
const ok = <T,>(r: { status: string; value?: T }): T => {
	assert.equal(r.status, "ok", JSON.stringify(r));
	return r.value as T;
};
const adapter = createOrganizationAdapter(
	{
		invitation: async () => {
			throw Error("no relationship invitation here");
		},
		invalidate: (_tx, v) =>
			sql`UPDATE job SET state='superseded' WHERE subject_record_id=${sql.param(v.sourceId)} AND kind='digest' AND false`,
	},
	{ candidates: () => sql`SELECT NULL::uuid WHERE false` },
);

async function link(personId: string, resident: Actor) {
	const record = ok(await readPipelinePersonRecord(f.db, await authority(luis), { personId })) as {
		organizationRevision: string;
	};
	const sent = await f.invitations.inviteResident(await authority(luis), {
		requestKey: randomUUID(),
		expectedRevision: record.organizationRevision,
		input: { organization: grace, personId, recipientEmail: resident.email },
	});
	const proof = await f.proof(sent.invitation.invitationId);
	const accepted = await f.invitations.respondResident(resident.session, {
		requestKey: randomUUID(),
		expectedRevision: "1",
		input: {
			invitationId: sent.invitation.invitationId,
			proof,
			decision: "accept",
			choices: { shareFoundations: false, shareMilestones: true },
		},
	});
	assert.equal(accepted.status, "accepted");
}

async function leave(resident: Actor) {
	const l = (
		await f.admin.execute(
			sql`SELECT id,revision::text AS revision,consent_revision::text AS consent FROM residency_link
			WHERE account_id=${resident.id}::uuid AND ended_at IS NULL`,
		)
	).rows[0] as { id: string; revision: string; consent: string };
	const owner = { kind: "account" as const, id: accountId.parse(resident.id) };
	const left = await gatedTransaction(f.db, async (tx) => {
		if (!(await RequestActor.claimWrite(tx, resident.session, owner))) throw Error("unavailable");
		return adapter["residency.leave"](tx, resident.session, owner, {
			requestKey: randomUUID(),
			expectedRevision: l.revision,
			input: { linkId: l.id, expectedConsentRevision: l.consent },
		});
	});
	assert.equal(left.status, "committed");
}

async function sharingAs(a: Actor) {
	const page = await readHistory(f.db, await authority(a), { organization: grace });
	assert.equal(page.status, "available");
	if (page.status !== "available") throw Error("unavailable");
	const people = (pairs: { pair: { kind: string; accountId?: string } }[]) =>
		[
			...new Set(
				pairs.flatMap((p) =>
					p.pair.kind === "discovery"
						? [p.pair.accountId === casey.id ? "Casey" : p.pair.accountId === riley.id ? "Riley" : "Jordan"]
						: [],
				),
			),
		].sort();
	return {
		active: people(page.activeRelationships),
		history: people(page.items),
		churches: page.activeRelationships.filter((r) => r.pair.kind !== "discovery").map((r) => r.pair.organization.id),
	};
}

before(async () => {
	f = await fixture();
	const seed = seeds(f.admin);
	grace = await seed.organization("sending_church", { name: "Grace Austin", timezone: "America/Chicago" });
	hill = await seed.organization("sending_network", { name: "Hill Country" });
	const staff = async (role: "owner" | "admin" | "member", name: string) => {
		const a = await seed.actor(grace, role, { user: { name } });
		return { id: a.id, session: a.session, email: a.email };
	};
	dana = await staff("owner", "Dana");
	luis = await staff("admin", "Luis");
	ana = await staff("member", "Ana");
	dee = await staff("member", "Dee");
	ben = await staff("member", "Ben");
	const discovery = async (email: string, name: string) => {
		const a = await seed.actor(null, "owner", { email, user: { name } });
		return { id: a.id, session: a.session, email };
	};
	casey = await discovery("casey@example.test", "Casey Lee");
	riley = await discovery("riley@example.test", "Riley Hart");
	jordan = await discovery("jordan@example.test", "Jordan Reyes");
	const seatOf = async (a: Actor) =>
		(
			await f.admin.execute(
				sql`SELECT id FROM seat WHERE account_id=${a.id}::uuid AND organization_id=${grace.id}::uuid`,
			)
		).rows[0]!.id as string;
	await f.admin.execute(
		sql`INSERT INTO affiliation(sending_church_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,
		share_ministry_teams,share_wiki,share_activity,shared_findings)
		VALUES(${grace.id}::uuid,${hill.id}::uuid,clock_timestamp()-interval '1 day',false,false,false,false,false,false,false)`,
	);

	const board = ok(await readPipelineBoard(f.db, await authority(dana), {})) as {
		stages: { id: string; label: string }[];
	};
	const potential = board.stages.find((s) => s.label === "Potential leader")!.id;
	for (const [personId, displayName, email, responsibleSeatId] of [
		[caseyPerson, "Casey Lee", casey.email, null],
		[rileyPerson, "Riley Hart", riley.email, null],
		[jordanPerson, "Jordan Reyes", jordan.email, await seatOf(dee)],
	] as const)
		ok(
			await pipelineWriter.addPerson(f.db, await authority(dana), {
				personId,
				displayName,
				email,
				responsibleSeatId,
				stageId: potential,
			}),
		);

	const program = randomUUID();
	ok(
		await programWriter.createProgram(f.db, await authority(dana), {
			programId: program,
			kind: "residency",
			name: "Grace Residency",
			directorSeatId: await seatOf(ana),
			plan: {
				rhythm: "monthly",
				expectedMonths: 12,
				stages: [{ label: "Assimilating", minMonths: 2, maxMonths: 3 }],
				milestones: [{ lineage: randomUUID(), title: "Preach on a Sunday", description: null, handsOn: false }],
				readings: [],
			},
		}),
	);
	const draft = (
		await f.admin.execute(sql`SELECT revision::text AS r FROM development_program WHERE id=${program}::uuid`)
	).rows[0]!.r as string;
	ok(await programWriter.publishVersion(f.db, await authority(ana), { programId: program, expectedRevision: draft }));
	const stage = (
		await f.admin.execute(
			sql`SELECT s.id FROM development_stage s JOIN development_program p ON p.current_version_id=s.version_id
			WHERE p.id=${program}::uuid`,
		)
	).rows[0]!.id as string;
	ok(
		await programWriter.enroll(f.db, await authority(dana), {
			enrollmentId: randomUUID(),
			programId: program,
			personId: caseyPerson,
			cohort: "2026",
			startedOn: "2026-10-01",
			expectedEndOn: "2027-10-01",
			stageId: stage,
			nextMeetingAt: "2026-10-20T19:00:00",
		}),
	);
	await link(caseyPerson, casey);
	await link(rileyPerson, riley);
	await link(jordanPerson, jordan);
});
after(() => f?.close());

test("INV-privacy: Sharing and privacy lists a linked person only to a seat the pipeline lets see them, and a resident who left as no longer linked", async (t) => {
	const before = await sharingAs(dana);
	assert.deepEqual(before.active, ["Casey", "Jordan", "Riley"]);
	assert.deepEqual(before.churches, [hill.id]);
	await leave(riley);

	const rows: [string, Actor, { active: string[]; history: string[] }][] = [
		["counts-only Member sees no person", ben, { active: [], history: [] }],
		["responsible Member sees only the person they are responsible for", dee, { active: ["Jordan"], history: [] }],
		["residency director sees only their resident", ana, { active: ["Casey"], history: [] }],
		[
			"Owner sees the current resident; the one who left is only in History",
			dana,
			{ active: ["Casey", "Jordan"], history: ["Riley"] },
		],
		["Admin sees the same as the Owner", luis, { active: ["Casey", "Jordan"], history: ["Riley"] }],
	];
	for (const [name, actor, expected] of rows)
		await t.test(name, async () => {
			const seen = await sharingAs(actor);
			assert.deepEqual({ active: seen.active, history: seen.history }, expected);
			assert.deepEqual(seen.churches, [hill.id]);
		});
	const page = await readHistory(f.db, await authority(dana), { organization: grace });
	assert.ok(page.status === "available");
	assert.match(page.activeRelationships.find((r) => r.pair.kind === "discovery")?.acceptedAt ?? "", /^\d{4}-/);
	assert.deepEqual(
		page.items.map((i) => ({ event: i.event, actor: i.actor })),
		[{ event: "ended", actor: { kind: "account", accountId: riley.id } }],
	);
});
