import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { mock } from "node:test";
import { tenantId } from "../../../../packages/contracts/src/common/values.ts";
import { sql, type SQL } from "../../../../packages/db/src/query.ts";
import { readViewer, RequestActor } from "../../../../packages/domain/src/access/session.ts";
import { feedbackWriter } from "../../../../packages/domain/src/feedback/index.ts";
import { readSwitches } from "../../../../packages/domain/src/flags/switches.ts";
import { authorizeDigestMail, createDigestWorker } from "../../../../packages/domain/src/jobs/digest.ts";
import {
	runDueFeedbackPublication,
	type IssueClient,
} from "../../../../packages/domain/src/jobs/feedback-publication.ts";
import {
	createMailService,
	MAIL_PASSES,
	runDueMail,
	type MailTransport,
	type TransportOutcome,
} from "../../../../packages/domain/src/jobs/mail.ts";
import {
	claimDue,
	enqueueJob,
	finishJob,
	queueJobs,
	type Claim,
	type JobKind,
} from "../../../../packages/domain/src/jobs/queue.ts";
import { transaction } from "../../../../packages/domain/src/jobs/transaction.ts";
import { meetingsWriter } from "../../../../packages/domain/src/meetings/index.ts";
import { gatedTransaction } from "../../../../packages/domain/src/operations/writes.ts";
import { executeBulkImport, peopleCsv } from "../../../../packages/domain/src/people/index.ts";
import { deletionOperations } from "../../../../packages/domain/src/settings/index.ts";
import { runDueWikiEmbedding } from "../../../../packages/domain/src/wiki/embedding.ts";
import {
	approveProposal,
	createConversation,
	evryActor,
	readConversation,
	readReview,
	retryUnresolvedEffects,
	submitTurn,
	type EvryActor,
} from "../../../../packages/evry/src/index.ts";
import { scriptedAssessmentDrafter } from "../../../../packages/evry-scripted/src/scripted-assessment.ts";
import { createNotificationWorker } from "../../../../apps/web/src/features/notifications/worker.ts";
import { runTurns } from "../../../../apps/web/src/server/evry/worker.ts";
import { githubIssues } from "../../../../apps/web/src/server/jobs/github.ts";
import { scheduledJobs } from "../../../../apps/web/src/server/jobs/scheduled.ts";
import type { JobRow } from "../../../../ops/maintenance/jobs.mts";
import { fakeGitHub } from "../../../support/fake-github.mts";
import { ok, type Actor } from "../../../support/fixture.mts";
import { setServerEnv } from "../../../support/server-env.mts";
import { MemoryClient } from "../../documents/storage.mts";
import { church as churchFixture, type ChurchPlant } from "../../intelligence/assessment-church.mts";
import { freezeClock, readyFile } from "../../target/sql/knowledge/support.mts";

export const KINDS = [
	"mail",
	"notification",
	"digest",
	"object_cleanup",
	"lifecycle_purge",
	"assistant_turn",
	"people_import",
	"evry_effect",
	"feedback_publication",
	"assessment",
	"wiki_embedding",
] as const satisfies readonly JobKind[];

export type Shape = {
	backlog: number;
	burst: number;
	steady: number;
	burstTick: number;
	ticks: number;
};
export const REPORT_SHAPE: Shape = { backlog: 8, burst: 4, steady: 1, burstTick: 3, ticks: 50 };
export const TEST_SHAPE: Shape = { backlog: 2, burst: 1, steady: 1, burstTick: 3, ticks: 50 };

const T0 = Date.parse("2026-10-13T16:00:00Z");
const MINUTE = 60_000;
const REPO = "everyfield-load/feedback";
const NAMES = [
	"Casey",
	"Rowan",
	"Avery",
	"Jordan",
	"Morgan",
	"Riley",
	"Parker",
	"Quinn",
	"Hayden",
	"Emerson",
	"Finley",
];
const CLI = fileURLToPath(new URL("../../../../ops/maintenance/jobs.mts", import.meta.url));
const run = promisify(execFile);

type Deferred = { promise: Promise<void>; release: () => void };
const deferred = (): Deferred => {
	let release = () => {};
	const promise = new Promise<void>((done) => (release = done));
	return { promise, release };
};

export type Interruption = { kind: JobKind; job: string; church: string; how: string; retriedAs?: string };
export type Effects = Record<string, { expected: number; actual: number }>;
export type LoadResult = {
	schema: string;
	shape: Shape;
	ticks: { tick: number; claims: Record<string, number>; status: string }[];
	jobs: {
		id: string;
		church: string;
		kind: string;
		state: string;
		code: string | null;
		eligible: number;
		finished: number | null;
		attempts: number;
	}[];
	interruptions: Interruption[];
	operator: { command: string; output: unknown[] }[];
	effects: Effects;
	stale: Record<string, boolean>;
	limits: Record<string, number>;
};

export const LIMITS: Record<JobKind, number> = {
	mail: 20,
	notification: 20,
	digest: 20,
	object_cleanup: 4,
	lifecycle_purge: 2,
	assistant_turn: 4,
	people_import: 4,
	evry_effect: 4,
	feedback_publication: 10,
	assessment: 2,
	wiki_embedding: 10,
};

export async function runLoad(shape: Shape, options: { keep?: boolean; log?: (line: string) => void } = {}) {
	const log = options.log ?? (() => {});
	process.env.EVRY_SCRIPTED_MODEL = "1";
	setServerEnv();
	mock.timers.enable({ apis: ["Date"], now: T0 - 30 * MINUTE });
	const c = await churchFixture("jobload", {
		max: 10,
		clock: new Date(T0 - 60 * MINUTE),
		roles: { runtime: ["runtime"], cleanup: ["cleanup"] },
	});
	const { database, admin, db } = c;
	const cleanup = (database.pools as Record<"runtime" | "cleanup", typeof db>).cleanup;
	const github = await fakeGitHub({ [REPO]: 10 });
	try {
		const at = async (ms: number) => {
			await freezeClock(admin, database.schema, new Date(ms));
			mock.timers.setTime(ms);
		};
		const rows = async <T extends Record<string, unknown>>(q: SQL) => (await admin.execute<T>(q)).rows;
		const count = async (q: SQL) => Number((await rows<{ n: number }>(sql`SELECT count(*)::int AS n FROM ${q}`))[0]!.n);

		await at(T0 - 30 * MINUTE);
		await c.release("methodology-2026.10");

		const provider = new Map<string, string>();
		const sends = { calls: 0 };
		const refusals = { permanent: new Set<string>(), retryable: new Set<string>() };
		const hang: { mail: Deferred | null; feedback: Deferred | null; hung: Deferred; kind: JobKind | null } = {
			mail: null,
			feedback: null,
			hung: deferred(),
			kind: null,
		};
		const held: Deferred[] = [];
		const transport: MailTransport = {
			async send(payload, key) {
				sends.calls++;
				const to = String((payload as { to?: unknown }).to);
				if (refusals.permanent.has(to)) return { kind: "refused", retryable: false };
				if (refusals.retryable.has(to)) return { kind: "refused", retryable: true };
				let id = provider.get(key);
				if (!id) {
					id = randomUUID();
					provider.set(key, id);
				}
				const stuck = hang.mail;
				if (stuck) {
					held.push(stuck);
					hang.mail = null;
					hang.kind = "mail";
					hang.hung.release();
					await stuck.promise;
				}
				return { kind: "accepted", id } satisfies TransportOutcome;
			},
			lookup: async () => ({ kind: "unknown" }),
		};
		const mailer = (authorize?: Parameters<typeof createMailService>[0]["authorize"]) =>
			createMailService({
				db,
				encryptionKey: Buffer.alloc(32, 7),
				addressKey: Buffer.alloc(32, 9),
				from: "no-reply@example.test",
				authorize: authorize ?? (async (_tx, list) => new Set(list.map((m) => m.id))),
				transport,
			});
		const realIssues = githubIssues({ api: github.api, token: "load-token" }, fetch, 2_000);
		const issues: IssueClient = {
			...realIssues,
			async create(repository, issue) {
				const created = await realIssues.create(repository, issue);
				const stuck = hang.feedback;
				if (stuck) {
					held.push(stuck);
					hang.feedback = null;
					hang.kind = "feedback_publication";
					hang.hung.release();
					await stuck.promise;
				}
				return created;
			},
		};
		const client = new MemoryClient();
		const deletes = new Map<string, number>();
		const send = client.send.bind(client);
		client.send = (async (command: { input?: { Key?: string } }) => {
			if (command.constructor.name === "DeleteObjectCommand") {
				const key = String(command.input?.Key);
				if (client.objects.has(key)) deletes.set(key, (deletes.get(key) ?? 0) + 1);
			}
			return send(command as never);
		}) as typeof client.send;
		const storage = { bucket: "synthetic-only", client };

		const churches: Record<string, ChurchPlant & { evry: EvryActor; persons: Map<string, string> }> = {};
		const names: Record<string, string> = {};
		for (const [key, name] of [
			["A", "Backlog Church"],
			["B", "Burst Church"],
			["C", "Steady Church"],
		] as const) {
			const p = await c.harvest(name);
			const viewer = await readViewer(db, p.owner.session as never);
			if (!viewer?.authority) throw Error("no Evry actor for " + key);
			churches[key] = { ...p, evry: evryActor(viewer.authority, viewer.discovery), persons: new Map() };
			names[p.id] = key;
			names[p.owner.id] = key;
		}
		const networks: Record<string, { id: string }> = {};
		for (const key of ["N1", "N2"]) {
			networks[key] = await database.organization("sending_network", { name: `Load Network ${key}` });
			names[networks[key]!.id] = key;
		}
		const A = churches.A!,
			B = churches.B!,
			C = churches.C!;

		const deletion = deletionOperations({
			queue: (tx, i) =>
				queueJobs(tx, [
					{
						tenant: i.subject.id,
						kind: "lifecycle_purge",
						subject: i.witnessId,
						key: "purge/" + i.requestId,
						revision: i.revision,
						eligibleAt: i.eligibleAt,
					},
				]),
			workspaceNotice: async () => {},
		});
		const purgeFiles: string[] = [];
		const closing: string[] = [];
		await at(T0 - 30 * 24 * 60 * MINUTE - 10 * MINUTE);
		for (const key of ["D1", "D2", "D3"]) {
			const plant = await database.plant({ name: `Closing ${key}` });
			names[plant.id] = key;
			closing.push(plant.id);
			const owner = await database.actor(plant, "owner");
			const person = randomUUID();
			await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
				commitment_state,pipeline_position,state,created_at)
				VALUES(${person},${plant.id},${plant.id},'Alex','other','prospect','unknown','unknown',0,'live',clock_timestamp())`);
			const file = await readyFile(admin, client.objects as never, plant.id, Buffer.from("a photo"), "person_photo");
			purgeFiles.push(file.key);
			await admin.execute(sql`UPDATE person SET photo_object_id=${file.id} WHERE id=${person}`);
			const ref = { kind: "plant" as const, id: tenantId.parse(plant.id) };
			const { revision } = (
				await rows<{ revision: string }>(sql`SELECT revision::text AS revision FROM plant WHERE id=${plant.id}`)
			)[0]!;
			const session = randomUUID();
			await admin.execute(sql`INSERT INTO auth_session(id,user_id,token,expires_at)
				VALUES(${session},${owner.user},${randomUUID()},'2027-01-01T00:00:00Z')`);
			ok(
				await gatedTransaction(db, (tx) =>
					deletion.requestWorkspaceDeletion(
						tx,
						{ session: session as never, selected: ref },
						{ input: { plant: ref, confirmed: true }, expectedRevision: revision, requestKey: randomUUID() },
					),
				),
			);
		}

		const effectSeed: { church: string; name: string; proposal?: string; approveAt: number }[] = [];
		await at(T0 - 3 * MINUTE);
		const seedPeople = async (p: (typeof churches)[string], n: number) => {
			for (let i = p.persons.size; i < n; i++) {
				const id = randomUUID();
				const name = NAMES[i]!;
				await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,city,source,created_at,stage,
					adult_classification,commitment_state,pipeline_position,state)
					VALUES(${id},${p.id},${p.id},${name + " Loadfield"},'Chicago','other',clock_timestamp(),'prospect','unknown','unknown',${i},'live')`);
				p.persons.set(name, id);
			}
		};
		const effectsOf = { A: Math.max(1, Math.ceil(shape.backlog / 4)), B: 1 + shape.burst, C: shape.steady };
		for (const [key, n] of Object.entries(effectsOf)) {
			await seedPeople(churches[key]!, n);
			for (const name of [...churches[key]!.persons.keys()].slice(0, n))
				effectSeed.push({
					church: key,
					name,
					approveAt: key === "B" && effectSeed.filter((e) => e.church === "B").length >= 1 ? shape.burstTick : 0,
				});
		}
		const switches = await readSwitches(db);
		for (let i = 0; i < effectSeed.length; i += 4) {
			for (const e of effectSeed.slice(i, i + 4)) {
				const who = churches[e.church]!.evry;
				const conversation = await createConversation(db, who, { requestKey: randomUUID() });
				await submitTurn(db, who, conversation.id, {
					requestKey: randomUUID(),
					text: `Change ${e.name}'s city to Austin`,
				});
				(e as { conversation?: string }).conversation = conversation.id;
			}
			await runTurns(db, switches, 4);
			for (const e of effectSeed.slice(i, i + 4)) {
				const page = await readConversation(
					db,
					churches[e.church]!.evry,
					(e as { conversation?: string }).conversation!,
				);
				const card = page.events.find(
					(ev) => ev.kind === "tool_result" && ev.body.operation === "evry.prepareProposal",
				);
				if (!card) throw Error(`no proposal for ${e.church} ${e.name}`);
				e.proposal = (card.body.result as { proposalId: string }).proposalId;
			}
		}

		const seedMail = async (p: (typeof churches)[string], n: number, due: number, tag: string) => {
			const ids: string[] = [];
			for (let i = 0; i < n; i++) {
				const recipient = p.owner;
				ids.push(
					await transaction(db, (tx) =>
						mailer().enqueue(tx, {
							owner: { kind: "plant", id: p.id },
							purpose: "notification",
							logicalKey: `notice/${randomUUID()}`,
							recipient: recipient.id,
							address: `${tag}-${i}@example.test`,
							content: { subject: "Load", text: "safe" },
							operation: null,
							notice: null,
							eligibleAt: new Date(due).toISOString(),
						}),
					),
				);
			}
			return ids;
		};
		const seedMeetings = async (p: (typeof churches)[string], n: number) => {
			const linked = await rows<{ n: number }>(sql`SELECT count(*)::int AS n FROM person WHERE plant_id=${p.id}
				AND linked_account_id=${p.owner.id}`);
			if (!linked[0]!.n)
				await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
					commitment_state,pipeline_position,state,created_at,linked_account_id)
					VALUES(${randomUUID()},${p.id},${p.id},'Core Member','other','core_group','unknown','unknown',0,'live',
					clock_timestamp(),${p.owner.id})`);
			const date = new Date(Date.now() + 10 * 24 * 60 * MINUTE).toISOString().slice(0, 10);
			for (let i = 0; i < n; i++)
				ok(
					await gatedTransaction(db, (t) =>
						meetingsWriter.schedule(t, p.ctx as never, {
							requestKey: randomUUID(),
							input: { type: "orientation", date, time: "18:00", guests: [] },
						}),
					),
				);
		};
		const seedFiles = async (p: { id: string }, n: number, due: number) => {
			for (let i = 0; i < n; i++) {
				const bytes = Buffer.from(`load ${i}`);
				const file = { id: randomUUID(), key: `private/${p.id}/${randomUUID()}` };
				await admin.execute(sql`INSERT INTO file_object (id, tenant_id, purpose, opaque_key, media_type, max_bytes, byte_count,
					sha256, state, upload_key, claim_generation, expires_at)
					VALUES (${file.id}::uuid, ${p.id}::uuid, 'generated', ${file.key}, 'application/pdf', 8388608, ${bytes.length},
					${createHash("sha256").update(bytes).digest("hex")}, 'ready', ${"upload-" + file.id}, 0, '2099-01-01')`);
				client.objects.set(file.key, bytes);
				await transaction(db, (tx) =>
					enqueueJob(tx, {
						tenant: p.id,
						kind: "object_cleanup",
						subject: file.id,
						key: `cleanup/${file.id}`,
						revision: null,
						eligibleAt: new Date(due).toISOString(),
					}),
				);
			}
		};
		const importRows = 12;
		const seedImports = async (p: (typeof churches)[string], n: number, tag: string) => {
			const authority = await RequestActor.resolve(db, p.owner.session as never);
			if (!(authority instanceof RequestActor)) throw Error("no import authority");
			for (let i = 0; i < n; i++) {
				let text =
					"first_name,last_name,email,phone,street,city,state,postal_code,country,source,source_details,notes\r\n";
				for (let r = 0; r < importRows; r++)
					text += `Imp${tag}${i}x${r},Row,imp-${tag}-${i}-${r}@example.test,,,,,,,other,,\r\n`;
				const file = new TextEncoder().encode(text);
				const preview = ok(
					await gatedTransaction(db, (t) =>
						peopleCsv.previewImport(t, { session: p.owner.session, selected: { kind: "plant", id: p.id } } as never, {
							file,
						}),
					),
				) as { fileDigest: string; reviewDigest: string; rows: { row: number; status: string }[] };
				ok(
					await executeBulkImport(db, authority, {
						requestKey: randomUUID(),
						file,
						fileDigest: preview.fileDigest,
						reviewDigest: preview.reviewDigest,
						choices: preview.rows.filter((r) => r.status === "valid").map((r) => ({ row: r.row, choice: "create" })),
					}),
				);
			}
		};
		const seedFeedback = async (p: (typeof churches)[string], n: number) => {
			const authority = await RequestActor.resolve(db, p.owner.session as never);
			if (!(authority instanceof RequestActor)) throw Error("no feedback authority");
			for (let i = 0; i < n; i++)
				ok(
					await feedbackWriter.submit(
						db,
						authority,
						{
							requestKey: randomUUID(),
							category: "bug",
							description: `Load feedback ${i}`,
							page: "Documents",
							address: "/documents",
							browser: "Chrome",
							screenWidth: 1440,
							screenHeight: 900,
							theme: "dark",
						},
						{ appVersion: "v3" },
					),
				);
		};
		const sectionOf = (
			await rows<{ id: string }>(sql`SELECT id FROM reference_item WHERE kind='section' ORDER BY id LIMIT 1`)
		)[0]!.id;
		const seedWiki = async (org: { id: string }, n: number, due: number) => {
			for (let i = 0; i < n; i++) {
				const article = randomUUID(),
					version = randomUUID();
				await admin.execute(sql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id)
					VALUES(${article},'article',${`network/load-${randomUUID().slice(0, 8)}`},${org.id})`);
				await admin.execute(sql`INSERT INTO article_revision(id,article_id,tenant_id,revision_number,title,slug,excerpt,body,
					content_type,phase,position,content_hash,published_at,meaningful,meaningful_sequence,section_id)
					VALUES(${version},${article},${org.id},1,'Load article',${`network/load-${version.slice(0, 8)}`},'Load',
					'Call every guest within two days.','safe_nodes',null,1,${randomUUID().replaceAll("-", "").repeat(2)},
					clock_timestamp(),true,1,${sectionOf})`);
				await admin.execute(sql`INSERT INTO article_editor_state(id,organization_id,article_id,state,current_revision_id,revision)
					VALUES(${randomUUID()},${org.id},${article},'published',${version},1)`);
				await transaction(db, (tx) =>
					enqueueJob(tx, {
						tenant: org.id,
						kind: "wiki_embedding",
						subject: version,
						key: version,
						revision: "1",
						eligibleAt: new Date(due).toISOString(),
					}),
				);
			}
		};
		const seedDigest = async (p: (typeof churches)[string], recipients: number) => {
			for (let i = 0; i < recipients; i++) {
				const who: Actor = i === 0 ? p.owner : await database.actor(p, "admin");
				await admin.execute(sql`INSERT INTO notification_preference(account_id,category,channel,enabled,cadence,unsubscribe_revision)
					VALUES(${who.id},'planter_digest','in_app',true,'weekly',1) ON CONFLICT DO NOTHING`);
				await admin.execute(sql`INSERT INTO digest_coverage(tenant_id,recipient_id,purpose,cadence,timezone,covered_through)
					VALUES(${p.id},${who.id},'planter','weekly','America/Chicago','2026-10-05'::date) ON CONFLICT DO NOTHING`);
				const task = randomUUID();
				await admin.execute(sql`INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind,due_date)
					VALUES(${task},${p.id},'Book the venue','general','medium','not_started',clock_timestamp(),'date_only','2026-10-10'::date)`);
				await admin.execute(
					sql`INSERT INTO task_assignee(plant_id,task_id,account_id) VALUES(${p.id},${task},${who.id})`,
				);
			}
		};
		const seedTurns = async (p: (typeof churches)[string], n: number) => {
			for (let i = 0; i < n; i++) {
				const conversation = await createConversation(db, p.evry, { requestKey: randomUUID() });
				await submitTurn(db, p.evry, conversation.id, { requestKey: randomUUID(), text: "Find Casey" });
			}
		};
		const approve = async (when: number) => {
			for (const e of effectSeed.filter((x) => x.approveAt === when)) {
				const who = churches[e.church]!.evry;
				const review = await readReview(db, who, e.proposal!);
				await approveProposal(db, who, review.id, { revision: review.revision, digest: review.digest }, null);
			}
		};

		const backlog = shape.backlog;
		const burst = shape.burst;
		const steady = shape.steady;
		await at(T0 - 10 * MINUTE);
		await seedMail(A, 25 * backlog, T0 - 10 * MINUTE, "a-backlog");
		await seedMeetings(A, 3 * backlog);
		await seedFiles(A, 5 * backlog, T0 - 10 * MINUTE);
		await seedImports(A, Math.ceil(backlog / 2), "a");
		await seedFeedback(A, 3 * backlog);
		await seedWiki(networks.N1!, 4 * backlog, T0 - 10 * MINUTE);
		await seedDigest(A, 2 + Math.ceil(backlog / 4));
		await at(T0 - 30_000);
		await seedTurns(A, 2);
		await at(T0);
		for (const p of [B, C]) {
			const tag = names[p.id]!.toLowerCase();
			await seedMail(p, 5 * steady, T0, `${tag}-steady`);
			await seedMeetings(p, 2 * steady);
			await seedFiles(p, 2 * steady, T0);
			await seedImports(p, steady, tag);
			await seedFeedback(p, 2 * steady);
			await seedDigest(p, 1);
			await seedTurns(p, 1);
		}
		await seedWiki(networks.N2!, 2 * steady, T0);
		const permanent = (await seedMail(C, 1, T0, "c-refused"))[0]!;
		const retrying = (await seedMail(B, 1, T0, "b-retrying"))[0]!;
		refusals.permanent.add("c-refused-0@example.test");
		refusals.retryable.add("b-retrying-0@example.test");
		await approve(0);

		const interruptions: Interruption[] = [];
		const dropped: Claim[] = [];
		const drop = async (kind: JobKind, lease?: number) => {
			const [claim] = await claimDue(db, [kind], 1, lease ?? 300, kind === "evry_effect" ? 60 : undefined);
			if (!claim) throw Error(`nothing to interrupt for ${kind}`);
			dropped.push(claim);
			interruptions.push({
				kind,
				job: claim.id,
				church: names[claim.tenant_id] ?? "account",
				how: "worker died after its claim",
			});
		};
		for (const kind of ["notification", "people_import", "wiki_embedding", "object_cleanup", "evry_effect"] as const)
			await drop(kind, kind === "evry_effect" ? 60 : undefined);

		const digests = createDigestWorker({ mail: mailer(authorizeDigestMail), origin: "https://app.everyfield.test" });
		const notifications = createNotificationWorker({ mail: mailer() });
		const service = mailer();
		const pass = (name: keyof typeof MAIL_PASSES) => (limit: number, until: number) =>
			runDueMail(db, service, MAIL_PASSES[name], limit, until);
		const ticker = scheduledJobs({
			db,
			storage,
			cleanup,
			effects: {
				reminders: async () => {
					throw Error("unexpected task reminder replan");
				},
				phaseNotices: async () => {
					throw Error("unexpected phase notice");
				},
			},
			mail: pass("mail"),
			mountMail: { notice: pass("notice"), digest: pass("digest"), feedback: pass("feedback") },
			digests,
			notifications,
			feedbackPublication: (limit, until) =>
				runDueFeedbackPublication(
					db,
					{ repository: { id: "10", name: REPO }, issues, operatorMail: null },
					limit,
					until,
				),
			wikiEmbedding: (limit, until) =>
				runDueWikiEmbedding(
					db,
					{
						profile: "none",
						dimensions: 1,
						embedMany: async (texts: readonly string[]) => ({ vectors: texts.map(() => [1]), totalTokens: 5 }),
					} as never,
					limit,
					until,
				),
			assessments: { drafter: scriptedAssessmentDrafter() },
			now: () => new Date(),
		});

		const operator: LoadResult["operator"] = [];
		const cli = async (...args: string[]) => {
			const { stdout } = await run(
				process.execPath,
				["--conditions=react-server", CLI, ...args, "--schema", database.schema],
				{ env: process.env },
			).catch((error: { stdout?: string }) => ({ stdout: error.stdout ?? "" }));
			const output = stdout
				.trim()
				.split("\n")
				.filter(Boolean)
				.map((line) => JSON.parse(line) as unknown);
			operator.push({ command: `jobs.mts ${args.join(" ")}`, output });
			log(`operator: jobs.mts ${args.join(" ")}\n${output.map((o) => "  " + JSON.stringify(o)).join("\n")}`);
			return output;
		};

		const claimsOf = async () =>
			Object.fromEntries(
				(
					await rows<{ kind: string; n: string }>(
						sql`SELECT kind, sum(claim_generation)::text AS n FROM job GROUP BY kind`,
					)
				).map((r) => [r.kind, Number(r.n)]),
			) as Record<string, number>;
		const ticks: LoadResult["ticks"] = [];
		const dead: Promise<Response>[] = [];
		let recovered = false;
		for (let tick = 0; tick < shape.ticks; tick++) {
			await at(T0 + tick * MINUTE);
			if (tick === shape.burstTick) {
				await at(T0 + tick * MINUTE - 30_000);
				await seedTurns(B, 2 + burst);
				await at(T0 + tick * MINUTE);
				await seedTurns(A, 1);
				await seedTurns(C, 1);
				await seedMail(B, 15 * burst, T0 + tick * MINUTE, "b-burst");
				await seedMeetings(B, 2 * burst);
				await seedFiles(B, 3 * burst, T0 + tick * MINUTE);
				await seedImports(B, Math.ceil(burst / 2), "bb");
				await seedFeedback(B, 2 * burst);
				await seedWiki(networks.N2!, 3 * burst, T0 + tick * MINUTE);
				await approve(shape.burstTick);
			}
			if (tick === shape.burstTick) hang.feedback = deferred();
			if (tick === 4) hang.mail = deferred();
			if (tick === 5) {
				const listed = (await cli("list")) as JobRow[];
				const interrupted = listed.find((j) => j.state === "interrupted" && j.kind === "notification");
				if (interrupted) await cli("recover", "--job", interrupted.id, "--reason", "worker died holding the lease");
				for (const j of listed.filter((x) => x.kind === "evry_effect" && x.state === "failed")) {
					await cli("recover", "--job", j.id, "--reason", "effect worker died");
					const { key } = (
						await rows<{ key: string }>(sql`SELECT producer_key AS key FROM job WHERE id=${j.id}::uuid`)
					)[0]!;
					const lost = effectSeed.find((e) => key.startsWith(`${e.proposal}:`))!;
					await retryUnresolvedEffects(db, churches[lost.church]!.evry, lost.proposal!);
				}
			}
			if (!recovered && tick >= 5) {
				const failed = await count(sql`job j JOIN mail m ON m.job_id=j.id WHERE m.id=${retrying} AND j.state='failed'`);
				if (failed) {
					const listed = (await cli("list")) as JobRow[];
					refusals.permanent.clear();
					refusals.retryable.clear();
					for (const j of listed.filter((x) => x.state === "failed" && x.kind === "mail"))
						await cli("recover", "--job", j.id, "--reason", "provider refusal fixed");
					recovered = true;
				}
			}
			const before = await claimsOf();
			hang.hung = deferred();
			const pending = ticker();
			const outcome = await Promise.race([pending, hang.hung.promise.then(() => null)]);
			const after = await claimsOf();
			const claims = Object.fromEntries(KINDS.map((k) => [k, (after[k] ?? 0) - (before[k] ?? 0)]));
			if (!outcome) {
				dead.push(pending);
				const kind = hang.kind!;
				const [held] = await rows<{ id: string; tenant_id: string }>(
					sql`SELECT id,tenant_id FROM job WHERE kind=${kind} AND state='claimed' ORDER BY lease_until DESC LIMIT 1`,
				);
				interruptions.push({
					kind,
					job: held?.id ?? "",
					church: (held && names[held.tenant_id]) ?? "account",
					how: "worker died after the provider accepted the call",
				});
				ticks.push({ tick, claims, status: "died" });
				log(`tick ${tick}: died holding ${kind}`);
				continue;
			}
			const body = (await outcome.json()) as { status: string; failed: string[] };
			ticks.push({ tick, claims, status: body.status });
			log(`tick ${tick}: ${body.status} ${JSON.stringify(claims)}`);
			const open = await count(
				sql`job WHERE state IN ('ready','retry_wait','claimed','reconcile') AND eligible_at<=clock_timestamp()`,
			);
			if (recovered && open === 0) break;
		}

		const stale: Record<string, boolean> = {};
		for (const claim of dropped) stale[claim.kind] = !(await finishJob(db, claim, { state: "succeeded" }));
		const issuesBefore = github.issues.length;
		const accepted = await count(sql`mail WHERE state='accepted'`);
		for (const stuck of held) stuck.release();
		await Promise.all(dead.map((d) => d.then((r) => r.text()).catch(() => "")));
		stale.feedback_publication = github.issues.length === issuesBefore;
		stale.mail = (await count(sql`mail WHERE state='accepted'`)) === accepted;

		const all = (
			await rows<{
				id: string;
				tenant_id: string;
				kind: string;
				state: string;
				code: string | null;
				eligible: string;
				finished: string | null;
				attempts: number;
				key: string;
			}>(sql`SELECT id,tenant_id,kind,state,error_code AS code,attempt_count AS attempts,producer_key AS key,
				extract(epoch FROM eligible_at)::text AS eligible,extract(epoch FROM finished_at)::text AS finished FROM job`)
		).map((j) => ({
			id: j.id,
			church: names[j.tenant_id] ?? "other",
			kind: j.kind,
			state: j.state,
			code: j.code,
			attempts: j.attempts,
			eligible: Math.max(0, Math.ceil((Number(j.eligible) * 1000 - T0) / MINUTE)),
			finished: j.finished === null ? null : Math.round((Number(j.finished) * 1000 - T0) / MINUTE),
			key: j.key,
		}));
		const jobs = all.filter((j) => j.finished === null || j.finished >= 0).map(({ key: _, ...j }) => j);
		for (const i of interruptions.filter((x) => x.kind === "evry_effect")) {
			const proposal = all.find((j) => j.id === i.job)?.key.split(":")[0];
			const retried = all.find((j) => j.kind === "evry_effect" && j.id !== i.job && j.key.startsWith(`${proposal}:`));
			if (retried) {
				i.how += "; the person retried it in Evry as a new job";
				i.retriedAs = retried.id;
			}
		}

		const effects: Effects = {
			mail_deliveries: { expected: await count(sql`mail WHERE state='accepted'`), actual: provider.size },
			mail_accepted_ids_reused: {
				expected: 0,
				actual: await count(sql`(SELECT provider_message_id FROM mail WHERE provider_message_id IS NOT NULL
					GROUP BY provider_message_id HAVING count(*)>1) d`),
			},
			notification_notices: {
				expected: await count(sql`job WHERE kind='notification' AND state='succeeded'`),
				actual: await count(
					sql`notice WHERE source_record_id IN (SELECT subject_record_id FROM job WHERE kind='notification')`,
				),
			},
			import_rows: {
				expected: (await count(sql`job WHERE kind='people_import'`)) * importRows,
				actual: await count(sql`person WHERE display_name LIKE 'Imp%'`),
			},
			feedback_issues: {
				expected: await count(sql`feedback`),
				actual: github.issues.length,
			},
			evry_effects: {
				expected: effectSeed.length,
				actual: await count(
					sql`audit_event WHERE request_key LIKE ANY(${sql.param(effectSeed.map((e) => `evry:${e.proposal}:%`))}::text[])`,
				),
			},
			assessment_runs: {
				expected: await count(sql`job WHERE kind='assessment' AND state='succeeded' AND error_code IS NULL`),
				actual: await count(sql`assessment_run`),
			},
			embedded_revisions: {
				expected: await count(sql`job WHERE kind='wiki_embedding'`),
				actual: await count(sql`passage WHERE release_id IS NULL`),
			},
			deleted_objects: {
				expected: await count(sql`job WHERE kind='object_cleanup'`),
				actual: [...deletes.entries()].filter(([k]) => !purgeFiles.includes(k)).length,
			},
			object_deletes_per_key_max: { expected: 1, actual: Math.max(0, ...deletes.values()) },
			purged_churches: {
				expected: closing.length,
				actual: await count(sql`lifecycle_witness WHERE state='purged'`),
			},
			digest_notices: {
				expected: await count(sql`job WHERE kind='digest' AND state='succeeded'`),
				actual: await count(sql`notice WHERE category='digest'`),
			},
		};
		return {
			schema: database.schema,
			shape,
			ticks,
			jobs,
			interruptions,
			operator,
			effects,
			stale,
			limits: LIMITS,
			permanent,
		} satisfies LoadResult & { permanent: string };
	} finally {
		await github.stop();
		mock.timers.reset();
		if (!options.keep) await database.close();
	}
}
