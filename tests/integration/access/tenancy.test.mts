import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
import type * as TS from "../../../packages/domain/node_modules/typescript/lib/typescript.js";
import { sql } from "../../../packages/db/src/query.ts";
import { fixture } from "../identity/invitations-support.mts";
import {
	communicationWriter,
	type DeliveryTransport,
	withCommunicationWrite,
} from "../../../packages/domain/src/communication/index.ts";
import {
	assessments,
	checkForDuplicates,
	commitments,
	dismissDuplicatePair,
	executeBulkImport,
	getAccountLink,
	getCommitmentDownload,
	interviews,
	listDismissedDuplicatePairs,
	listDuplicatePairs,
	listOrganizationDuplicatePairs,
	listedDuplicatePair,
	directorySkillMatches,
	missingEmailCount,
	peopleCsv,
	peopleMerge,
	peopleReader,
	peopleUnmerge,
	peopleViewer,
	peopleWriter,
	personFields,
	previewStoredImport,
	readColumnOrders,
	readDirectory,
	readPersonPage,
	readPersonPhoto,
	readPersonPhotos,
	recordCorrections,
	retryStoredImport,
	searchPeople,
	withPeopleWrite,
} from "../../../packages/domain/src/people/index.ts";
import { personId } from "../../../packages/contracts/src/common/index.ts";
import { activityRequest, listPeopleRequest } from "../../../packages/contracts/src/people/index.ts";
import type { WriteTx } from "../../../packages/domain/src/access/index.ts";
import { PeopleReadContext } from "../../../packages/domain/src/people/core.ts";
import {
	guestsWriter,
	meetingsReader,
	meetingsWriter,
	withMeetingsWrite,
} from "../../../packages/domain/src/meetings/index.ts";
import {
	readEnrollment,
	readAnswerReview,
	readAnswerReviews,
	readMyResidency,
	readDiscoverySharing,
	readSharedFoundations,
	readResidentReading,
	readPipelineBoard,
	readPipelineChoices,
	readPipelineConsents,
	previewPipelineImport,
	readPipelineExport,
	readPipelineGoals,
	readPipelinePersonRecord,
	readProgram,
	readPrograms,
	readVersionReview,
	readVersionReviews,
	searchReadings,
} from "../../../packages/domain/src/organizations/index.ts";
import { runDueImports } from "../../../apps/web/src/features/people/import-export/run-imports.ts";
import { ok, type Workspace } from "../../support/fixture.mts";
import {
	casesFor,
	plain,
	rowsOf,
	stubStorage,
	tenancyCase,
	type Seeded,
	type Tenancy,
	type TenancyCase,
	type TenancyOwner,
} from "./tenancy-case.mts";
import { accessCases, seedAccess } from "./tenancy-access.mts";
import { brandingCases, seedBranding } from "./tenancy-branding.mts";
import { dashboardCases, seedDashboard } from "./tenancy-dashboard.mts";
import { deletedDocumentCases, documentsCases, seedDocuments } from "./tenancy-documents.mts";
import { feedbackCases, seedFeedback } from "./tenancy-feedback.mts";
import { flagsCases, seedFlags } from "./tenancy-flags.mts";
import { followUpsCases, seedFollowUps } from "./tenancy-followups.mts";
import { meetingsCases, seedMeetings } from "./tenancy-meetings.mts";
import { notificationsCases, seedNotifications } from "./tenancy-notifications.mts";
import { onboardingCases, seedOnboarding } from "./tenancy-onboarding.mts";
import { organizationsCases, seedOrganizations } from "./tenancy-organizations.mts";
import { phasesCases, seedPhases } from "./tenancy-phases.mts";
import { seedSettings, settingsCases } from "./tenancy-settings.mts";
import { seedTasks, tasksCases } from "./tenancy-tasks.mts";
import { seedTeams, teamsCases } from "./tenancy-teams.mts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { MAILING, MAILING_LINE } from "../communication/church-address.mts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const baselinePath = fileURLToPath(new URL("./tenancy-baseline.json", import.meta.url));

const WRITE_VERBS = new Set(
	`accept add apply appoint archive assign attest cancel change clear complete confirm copy correct create delete designate dismiss dispatch
	edit end enroll ensure execute finalize fork generate hand import initialize invite log mark merge move offer populate propagate publish
	reactivate recomplete reconcile record remove reorder replace request reschedule reset restore retire revoke save schedule
	send set sign submit unmerge update upload use with withdraw`.split(/\s+/),
);

function discoverReads() {
	const domain = path.join(root, "packages/domain");
	const ts: typeof TS = createRequire(path.join(domain, "package.json"))("typescript");
	const config = ts.getParsedCommandLineOfConfigFile(
		path.join(domain, "tsconfig.json"),
		{},
		{
			...ts.sys,
			onUnRecoverableConfigFileDiagnostic(d: TS.Diagnostic) {
				throw Error(ts.flattenDiagnosticMessageText(d.messageText, "\n"));
			},
		},
	);
	const src = path.join(domain, "src") + path.sep;
	const files = config!.fileNames.filter((f) => f.startsWith(src) && !/\.test\.tsx?$/.test(f));
	const program = ts.createProgram(files, { ...config!.options, noEmit: true });
	const checker = program.getTypeChecker();
	const exportsOf = (file: string) => {
		const source = program.getSourceFile(file);
		const module = source && checker.getSymbolAtLocation(source);
		if (!module) throw Error(`No module for ${file}`);
		return checker
			.getExportsOfModule(module)
			.map((s) => (s.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(s) : s));
	};
	const typeOf = (symbol: TS.Symbol) => {
		const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];
		return declaration ? checker.getTypeOfSymbolAtLocation(symbol, declaration) : null;
	};
	const requestActor = exportsOf(path.join(src, "access/session.ts")).find((s) => s.name === "RequestActor");
	const isActor = (type: TS.Type): boolean =>
		type.getSymbol() === requestActor || (type.isUnion() && type.types.some(isActor));
	const opaque = (type: TS.Type) => type.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown);
	const holdsActor = (type: TS.Type): boolean =>
		!opaque(type) &&
		(isActor(type) ||
			(type.isUnion() ? type.types : [type]).some((part) =>
				part.getProperties().some((p) => {
					const t = typeOf(p);
					return t !== null && isActor(t);
				}),
			));
	const carriers: TS.Type[] = [];
	for (const file of files)
		for (const symbol of exportsOf(file))
			if (symbol.valueDeclaration && ts.isClassDeclaration(symbol.valueDeclaration)) {
				const instance = checker.getDeclaredTypeOfSymbol(symbol);
				if (holdsActor(instance)) carriers.push(instance);
			}
	const takesActor = (signature: TS.Signature) =>
		signature.getParameters().some((parameter) => {
			const type = typeOf(parameter);
			if (!type || opaque(type)) return false;
			return (
				holdsActor(type) ||
				(type.getProperties().length > 0 && carriers.some((c) => checker.isTypeAssignableTo(c, type)))
			);
		});
	const reads = new Set<string>();
	const consider = (name: string, type: TS.Type | null) => {
		if (!type?.getCallSignatures().some(takesActor)) return;
		const verb = name
			.split(/[:.]/)
			.pop()
			?.match(/^[a-z]+/)?.[0];
		if (!verb || !WRITE_VERBS.has(verb)) reads.add(name);
	};
	const { exports }: { exports: Record<string, string> } = JSON.parse(
		readFileSync(path.join(domain, "package.json"), "utf8"),
	);
	for (const [entry, file] of Object.entries(exports)) {
		const area = entry.replace(/^\.\//, "");
		for (const symbol of exportsOf(path.join(domain, file))) {
			if (!symbol.valueDeclaration || ts.isClassDeclaration(symbol.valueDeclaration)) continue;
			const type = typeOf(symbol);
			if (!type) continue;
			if (type.getCallSignatures().length) consider(`${area}:${symbol.name}`, type);
			else if (symbol.flags & ts.SymbolFlags.Variable)
				for (const property of type.getProperties())
					consider(`${area}:${symbol.name}.${property.name}`, typeOf(property));
		}
	}
	return reads;
}

let f: Tenancy["f"], plantA: Workspace, plantB: Workspace, ownerA: TenancyOwner, ownerB: TenancyOwner;
const a = {} as Seeded;
let t: Tenancy;
const keys = {
	encryptionKey: Buffer.alloc(32, 7),
	addressKey: Buffer.alloc(32, 9),
	from: "news@example.test",
	origin: "https://app.example.test",
};
const key = () => randomUUID();
const rows = rowsOf(() => f.admin);
const emptyAudience = { groups: [], teamIds: [], personIds: [] };
const day = 86_400_000;
const AT = new Date(Math.ceil((Date.now() + 7 * day) / 3_600_000) * 3_600_000).toISOString();
const occurredOn = new Date(Date.now() - 30 * day).toISOString().slice(0, 10);
const MARK = "ALPHA-TENANCY";
const AVERY_EMAIL = "alpha-tenancy-avery@example.test";

const communicate = <V,>(body: Parameters<typeof withCommunicationWrite<V>>[2]) =>
	withCommunicationWrite(f.db, ownerA.actor, body);
const people = <V,>(body: Parameters<typeof withPeopleWrite<V>>[2]) => withPeopleWrite(f.db, ownerA.actor, body);
const personA = async (name: string, fields: object = {}) =>
	ok(
		await people((t, c) =>
			peopleWriter.createPerson(t, c, { requestKey: key(), input: { displayName: `${MARK} ${name}`, ...fields } }),
		),
	).person;
const unreached = async () => {
	throw Error("No scheduled message is moved");
};
const transport: DeliveryTransport = {
	paused: false,
	cancel: unreached,
	reschedule: unreached,
	async send(batch) {
		return { outcome: "ids", ids: batch.messages.map(() => `prov-${key()}`) };
	},
};
let storageCalls = 0;
const storage = stubStorage("tenancy-only", () => {
	storageCalls += 1;
	throw Error("storage_reached");
});

async function seedChurchA() {
	await f.admin.execute(sql`UPDATE plant SET name = ${`${MARK} Church`}, timezone = 'America/Chicago'
		WHERE id = ${plantA.id}`);
	const avery = await personA("Avery", {
		firstName: `${MARK}-Avery`,
		email: AVERY_EMAIL,
		phone: "+1 555 0101",
		stage: "leader",
	});
	const blair = await personA("Blair", { email: "alpha-tenancy-blair@example.test" });
	const source = await personA("Casey", { email: "alpha-tenancy-casey@example.test" });
	const survivor = await personA("Casey Two", { email: "alpha-tenancy-casey2@example.test" });
	Object.assign(a, { avery: avery.id, blair: blair.id, source: source.id });

	ok(
		await people((t, c) =>
			peopleWriter.addNote(t, c, {
				requestKey: key(),
				expectedRevision: avery.revision,
				input: { personId: avery.id, body: `${MARK} private note` },
			}),
		),
	);
	const tag = ok(
		await people((t, c) => personFields.createTag(t, c, { requestKey: key(), input: { name: `${MARK} tag` } })),
	).tag;
	ok(
		await people((t, c) =>
			personFields.assignTag(t, c, { requestKey: key(), input: { personId: avery.id, tagId: tag.id } }),
		),
	);
	ok(
		await people((t, c) =>
			personFields.addSkill(t, c, {
				requestKey: key(),
				input: { personId: avery.id, name: `${MARK} skill`, category: "tech" },
			}),
		),
	);
	const household = ok(
		await people((t, c) =>
			personFields.createHouseholdWithHead(t, c, {
				requestKey: key(),
				expectedRevision: blair.revision,
				input: { name: `${MARK} household`, street: "1 Alpha St", city: "Alphaville", headPersonId: blair.id },
			}),
		),
	).result;
	assert.ok(household.status === "available");
	a.household = household.household.id;
	const lens = { score: 4, notes: `${MARK} lens` };
	const assessment = ok(
		await people((t, c) =>
			assessments.createAssessment(t, c, {
				requestKey: key(),
				input: {
					personId: avery.id,
					occurredOn,
					committed: lens,
					compelled: lens,
					contagious: lens,
					courageous: lens,
				},
			}),
		),
	);
	const rated = { rating: "pass" };
	ok(
		await people((t, c) =>
			interviews.createInterview(t, c, {
				requestKey: key(),
				input: {
					personId: avery.id,
					occurredOn,
					maturity: { rating: "pass", notes: `${MARK} interview note` },
					gifted: rated,
					chemistry: rated,
					rightReasons: rated,
					season: rated,
					result: "qualified",
					nextSteps: `${MARK} next steps`,
				},
			}),
		),
	);
	const commitment = ok(
		await people((t, c) =>
			commitments.createCommitment(t, c, {
				requestKey: key(),
				input: { personId: avery.id, kind: "core_group", occurredOn },
			}),
		),
	);
	a.commitment = commitment.commitment.id;
	const recorded = assessment.assessment;
	ok(
		await people((t, c) =>
			recordCorrections.correctPersonRecord(t, c, {
				requestKey: key(),
				expectedRevision: recorded.revision,
				input: {
					recordType: "assessment",
					personId: avery.id,
					recordId: recorded.id,
					changes: { committed: { score: 5, notes: `${MARK} corrected` } },
					reason: `${MARK} reason`,
				},
			}),
		),
	);
	const review = ok(
		await gatedTransaction(f.db, (t) =>
			peopleMerge.getMergeReview(t, new PeopleReadContext(ownerA.actor), {
				sourceId: source.id,
				survivorId: survivor.id,
			}),
		),
	);
	ok(
		await people((t, c) =>
			peopleMerge.mergePeople(t, c, {
				requestKey: key(),
				input: { sourceId: source.id, survivorId: survivor.id, reviewDigest: review.reviewDigest, fieldChoices: {} },
			}),
		),
	);
	a.merge = (await rows<{ id: string }>(sql`SELECT id FROM person_merge WHERE source_id = ${source.id}`))[0]!.id;

	const file = new TextEncoder().encode(
		`first_name,email\r\n${MARK}-Imported,alpha-tenancy-import@example.test\r\n${MARK}-Again,alpha-tenancy-import@example.test\r\n` +
			`${MARK}-Third,alpha-tenancy-import@example.test\r\n`,
	);
	const preview = ok(
		await gatedTransaction(f.db, (t) => peopleCsv.previewImport(t, new PeopleReadContext(ownerA.actor), { file })),
	);
	a.importKey = key();
	ok(
		await executeBulkImport(f.db, ownerA.actor, {
			requestKey: a.importKey,
			file,
			fileDigest: preview.fileDigest,
			reviewDigest: preview.reviewDigest,
			choices: preview.rows
				.filter((r) => r.status === "valid")
				.map((r) => ({ row: r.row, choice: r.row === 1 ? "create" : "create_and_review" })),
		}),
	);
	await runDueImports(f.db, 10);
	const listedPairs = ok(
		await gatedTransaction(f.db, (t) => listDuplicatePairs(t, new PeopleReadContext(ownerA.actor))),
	).items;
	const again = listedPairs.find((p) => p.person.displayName === `${MARK}-Again`)!;
	a.listedPair = { a: again.with.id, b: again.person.id };
	const pairs = listedPairs.filter((p) => p.person.displayName === `${MARK}-Third`);
	ok(
		await people((t, c) =>
			dismissDuplicatePair(t, c, { personId: pairs[0]!.person.id, withPersonId: pairs[0]!.with.id }),
		),
	);

	a.team = randomUUID();
	const role = randomUUID();
	await f.admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order)
		VALUES(${a.team},${plantA.id},${`${MARK} team`},'active',1)`);
	await f.admin.execute(sql`INSERT INTO team_role(id,plant_id,team_id,name,leadership,sort_order)
		VALUES(${role},${plantA.id},${a.team},${`${MARK} role`},false,1)`);
	await f.admin.execute(sql`INSERT INTO team_tenure(id,plant_id,role_id,person_id,started_on)
		VALUES(${randomUUID()},${plantA.id},${role},${avery.id},'2026-01-01')`);
	a.meeting = randomUUID();
	await f.admin.execute(sql`INSERT INTO meeting(id,plant_id,type,title,local_date,local_time,timezone,starts_at,
		resolver_version,status,attendance_revision)
		VALUES(${a.meeting},${plantA.id},'vision_meeting',${`${MARK} vision`},'2026-11-01','18:00','America/Chicago',
		'2026-11-01T23:00:00Z','1','completed',1)`);

	a.template = ok(
		await communicate((tx, ctx) =>
			communicationWriter.createTemplate(tx, ctx, {
				requestKey: key(),
				input: {
					name: `${MARK} template`,
					description: null,
					category: "announcement",
					meetingType: null,
					subject: `${MARK} template subject`,
					bodyHtml: `<p>${MARK} template body</p>`,
				},
			}),
		),
	).templateId;
	ok(
		await communicate((tx, ctx) =>
			communicationWriter.forkTemplate(tx, ctx, {
				requestKey: key(),
				input: { sourceKey: "vision-meeting-invitation" },
			}),
		),
	);
	a.draft = ok(
		await communicate((tx, ctx) =>
			communicationWriter.saveDraft(tx, ctx, {
				requestKey: key(),
				input: {
					subject: `${MARK} draft`,
					bodyHtml: `<p>${MARK} draft body</p>`,
					audience: { ...emptyAudience, personIds: [avery.id] },
				},
			}),
		),
	).communicationId;
	const sent = ok(
		await communicate((tx, ctx) =>
			communicationWriter.saveDraft(tx, ctx, {
				requestKey: key(),
				input: {
					subject: `${MARK} sent`,
					bodyHtml: `<p>${MARK} sent body</p>`,
					audience: { ...emptyAudience, personIds: [avery.id, blair.id] },
					meetingId: a.meeting,
				},
			}),
		),
	);
	a.sent = sent.communicationId;
	const scheduled = ok(
		await communicate((tx, ctx) =>
			communicationWriter.scheduleReviewed(tx, ctx, {
				requestKey: key(),
				expectedRevision: sent.revision,
				input: { communicationId: a.sent, scheduledAt: AT },
			}),
		),
	);
	ok(
		await communicationWriter.sendReviewed(
			f.db,
			ownerA.actor,
			{ requestKey: key(), expectedRevision: scheduled.revision, input: { communicationId: a.sent } },
			transport,
			keys,
		),
	);
	await f.admin.execute(sql`UPDATE mail SET sent_at = clock_timestamp() WHERE communication_id = ${a.sent}`);
	await f.admin.execute(sql`UPDATE person SET linked_account_id = ${ownerA.id} WHERE id = ${avery.id}`);
}

async function churchASecrets() {
	const tables = await rows<{ name: string; owners: string[] }>(sql`SELECT table_name AS name,
			array_agg(column_name::text) FILTER (WHERE column_name <> 'id') AS owners
		FROM information_schema.columns
		WHERE table_schema = current_schema() AND column_name IN ('id', 'plant_id', 'tenant_id')
		GROUP BY table_name HAVING bool_or(column_name = 'id') AND count(*) > 1`);
	const ids = new Set<string>([plantA.id, ownerA.id, a.importKey]);
	for (const table of tables) {
		const owned = sql.join(
			table.owners.map((column) => sql`${sql.identifier(column)} = ${plantA.id}::uuid`),
			sql` OR `,
		);
		for (const row of await rows<{ id: string }>(
			sql`SELECT id::text AS id FROM ${sql.identifier(table.name)} WHERE ${owned}`,
		))
			ids.add(row.id);
	}
	return [...ids, ownerA.email, MARK, MARK.toLowerCase()];
}

function cases(who: TenancyOwner) {
	const comms = <V,>(body: (tx: WriteTx) => Promise<V>) => gatedTransaction(f.db, body);
	const reads = <V,>(body: (tx: WriteTx, context: PeopleReadContext) => Promise<V>) =>
		gatedTransaction(f.db, (tx) => body(tx, new PeopleReadContext(who.actor)));
	const comm = casesFor("communication:communicationWriter.");
	const ppl = casesFor("people:");
	const unavailable = { refused: "unavailable" };
	return new Map<string, TenancyCase[1]>([
		tenancyCase(
			"meetings:meetingsReader.pageGuests",
			() => gatedTransaction(f.db, (t) => meetingsReader.pageGuests(t, who.actor, { meetingId: a.meeting })),
			unavailable,
		),
		comm(
			"readPreview",
			() =>
				comms((tx) => communicationWriter.readPreview(tx, who.actor, { bodyHtml: "<p>Hi</p>", meetingId: a.meeting })),
			{
				refused: "invalid_subject",
			},
		),
		comm(
			"readAudience",
			() =>
				comms((tx) =>
					communicationWriter.readAudience(tx, who.actor, {
						...emptyAudience,
						personIds: [a.avery],
						teamIds: [a.team],
					}),
				),
			{
				value: {
					resolvedDistinctPeople: 0,
					eligibleRecipients: 0,
					missingEmailExclusions: [],
					unsubscribedExclusions: [],
					childExclusions: [],
					blockedExclusions: [],
					guardianRoutes: [],
					duplicateAddressesRemoved: 0,
					eligibleEmails: [],
					searchResultLimit: 20,
					searchLimitTruncatesAudience: false,
					recipients: [],
					complete: true,
				},
			},
		),
		comm("readRecipients", () => comms((tx) => communicationWriter.readRecipients(tx, who.actor, { query: MARK })), {
			value: { people: [], limit: 20 },
		}),
		comm(
			"readMergeFields",
			() =>
				comms((tx) =>
					communicationWriter.readMergeFields(tx, who.actor, {
						bodyHtml: "<p>Hi {{name}}</p>",
						merge: { name: "Bea" },
					}),
				),
			{
				value: { bodyHtml: "<p>Hi Bea</p>", bodyText: "Hi Bea" },
				control: (value) => assert.deepEqual(value, { bodyHtml: "<p>Hi Bea</p>", bodyText: "Hi Bea" }),
			},
		),
		comm(
			"readMeetingTemplate",
			() => comms((tx) => communicationWriter.readMeetingTemplate(tx, who.actor, { meetingType: "vision_meeting" })),
			{
				partial: { origin: "system", sourceKey: "vision-meeting-invitation" },
			},
		),
		comm("get", () => comms((tx) => communicationWriter.get(tx, who.actor, { id: a.draft })), { refused: "not_found" }),
		comm("getDraft", () => comms((tx) => communicationWriter.getDraft(tx, who.actor, { id: a.draft })), {
			refused: "not_found",
		}),
		comm("listDrafts", () => comms((tx) => communicationWriter.listDrafts(tx, who.actor)), { value: { drafts: [] } }),
		comm("readChurchName", () => comms((tx) => communicationWriter.readChurchName(tx, who.actor)), {
			value: { churchName: "Synthetic plant", mailingAddress: MAILING_LINE },
		}),
		comm("listAudienceTeams", () => comms((tx) => communicationWriter.listAudienceTeams(tx, who.actor)), {
			value: { teams: [] },
		}),
		comm("listTemplates", () => comms((tx) => communicationWriter.listTemplates(tx, who.actor)), {
			check: (value) => assert.deepEqual(new Set(value.templates.map((t) => t.origin)), new Set(["system"])),
		}),
		comm("getTemplate", () => comms((tx) => communicationWriter.getTemplate(tx, who.actor, { id: a.template })), {
			refused: "not_found",
		}),
		comm("listForSelf", () => communicationWriter.listForSelf(f.db, who.actor, { address: ownerA.email }, keys), {
			refused: "access_denied",
		}),
		comm("listHistory", () => comms((tx) => communicationWriter.listHistory(tx, who.actor, { limit: 100 })), {
			partial: { items: [], visibleCount: 0, foreignRows: [], complete: true },
		}),
		comm("readHistoryRows", () => comms((tx) => communicationWriter.readHistoryRows(tx, who.actor, [a.sent])), {
			value: {},
			control: (value) => assert.ok(value[a.sent]),
		}),
		comm(
			"readHistoryMetrics",
			() => comms((tx) => communicationWriter.readHistoryMetrics(tx, who.actor, new Date().toISOString(), [a.sent])),
			{
				value: {
					messages: 0,
					sent: 0,
					delivered: 0,
					reachable: 0,
					opened: 0,
					bounced: 0,
					previousOpened: 0,
					previousDelivered: 0,
					audience: 0,
					missing: 0,
					latest: null,
					rows: {},
				},
				control: (value) => {
					assert.equal(value.latest?.id, a.sent);
					assert.ok(value.rows[a.sent]);
					assert.equal(value.audience, 2);
				},
			},
		),
		comm("getDetail", () => comms((tx) => communicationWriter.getDetail(tx, who.actor, { id: a.sent }, keys)), {
			refused: "not_found",
		}),
		comm(
			"getDeliveryTotals",
			() => comms((tx) => communicationWriter.getDeliveryTotals(tx, who.actor, { communicationId: a.sent })),
			{ refused: "not_found" },
		),
		comm(
			"listForPerson",
			() => comms((tx) => communicationWriter.listForPerson(tx, who.actor, { personId: a.avery, limit: 10 })),
			{ refused: "not_found" },
		),
		comm(
			"listForMeeting",
			() => comms((tx) => communicationWriter.listForMeeting(tx, who.actor, { meetingId: a.meeting })),
			{ refused: "not_found" },
		),
		comm(
			"listHistoryRecipients",
			() =>
				comms((tx) =>
					communicationWriter.listHistoryRecipients(tx, who.actor, { communicationId: a.sent, limit: 10 }, keys),
				),
			{
				refused: "not_found",
			},
		),
		comm(
			"listMeetingTracking",
			() => comms((tx) => communicationWriter.listMeetingTracking(tx, who.actor, { meetingId: a.meeting })),
			{ refused: "not_found" },
		),
		comm(
			"getExecutionResult",
			() => comms((tx) => communicationWriter.getExecutionResult(tx, who.actor, { communicationId: a.sent })),
			{
				refused: "not_found",
			},
		),
		comm(
			"listResendCandidates",
			() => comms((tx) => communicationWriter.listResendCandidates(tx, who.actor, { communicationId: a.sent })),
			{
				refused: "not_found",
			},
		),

		ppl(
			"directorySkillMatches",
			() =>
				reads((tx, ctx) =>
					plain(async () => {
						const result = await tx.execute<{ matches: unknown[] }>(
							sql`SELECT (${directorySkillMatches(ctx)}) AS matches`,
						);
						return result.rows[0]!.matches;
					}),
				),
			{ value: [], control: (matches) => assert.ok(matches.length > 0) },
		),
		ppl(
			"missingEmailCount",
			() =>
				reads((tx, ctx) =>
					plain(async () => {
						const result = await tx.execute<{ missing: number | null }>(
							sql`SELECT ${missingEmailCount(ctx)} AS missing`,
						);
						return result.rows[0]!.missing;
					}),
				),
			{ value: 0, control: (missing) => assert.ok(missing !== null && missing > 0) },
		),
		ppl("getAccountLink", () => reads((t, c) => getAccountLink(t, c, { personId: a.avery })), unavailable),
		ppl("peopleViewer", () => plain(() => peopleViewer(who.actor, null)), {
			partial: { accountId: ownerB.id, selected: plantB, role: "owner" },
		}),
		ppl("readColumnOrders", () => reads((t, c) => plain(() => readColumnOrders(t, c, ["prospect", "core_group"]))), {
			value: [
				{ column: "prospect", revision: "1", personIds: [], personRevisions: {} },
				{ column: "core_group", revision: "1", personIds: [], personRevisions: {} },
			],
		}),
		ppl("readPersonPage", () => reads((t, c) => readPersonPage(t, c, { personId: a.avery }, 50)), unavailable),
		ppl(
			"checkForDuplicates",
			() => reads((t, c) => checkForDuplicates(t, c, { displayName: `${MARK} Avery`, email: AVERY_EMAIL })),
			{ value: { items: [], completeness: "complete" } },
		),
		ppl("listDuplicatePairs", () => reads((t, c) => listDuplicatePairs(t, c)), {
			value: { items: [], completeness: "complete" },
		}),
		ppl("listedDuplicatePair", () => reads((t, c) => listedDuplicatePair(t, c, a.listedPair)), { value: null }),
		ppl("listDismissedDuplicatePairs", () => reads((t, c) => listDismissedDuplicatePairs(t, c)), {
			check: (value) => assert.deepEqual({ ...value, zone: "" }, { zone: "", items: [], completeness: "complete" }),
		}),
		ppl("searchPeople", () => reads((t, c) => searchPeople(t, c, MARK)), { value: [] }),
		ppl("readPersonPhotos", () => readPersonPhotos(f.db, new PeopleReadContext(who.actor), { personIds: [a.avery] }), {
			value: { photos: [] },
			control: (value) =>
				assert.deepEqual(value, {
					photos: [{ personId: a.avery, photo: { kind: "account", accountId: ownerA.id, versionId: a.avatar } }],
				}),
		}),
		ppl(
			"readDirectory",
			() =>
				reads((t, c) =>
					plain(async () => ({
						list: ok(await readDirectory(t, c, listPeopleRequest.parse({}))),
						board: ok(await readDirectory(t, c, listPeopleRequest.parse({ view: "pipeline" }))),
					})),
				),
			{
				check: ({ list, board }) => {
					for (const result of [list, board]) {
						assert.deepEqual(result.details, []);
						assert.deepEqual(result.summary, {
							stages: {},
							additions: 0,
							overdue: 0,
							noContact: 0,
							recentDays: 14,
							tags: [],
						});
					}
					assert.equal(list.kind, "list");
					assert.deepEqual(list.page.owner, plantB);
					assert.equal(list.page.total, 0);
					assert.deepEqual(list.page.items, []);
					assert.equal(board.kind, "pipeline");
					assert.deepEqual(board.pipeline.owner, plantB);
					for (const group of board.pipeline.groups) {
						assert.equal(group.total, 0);
						assert.deepEqual(group.cards, []);
					}
				},
				control: ({ list, board }) => {
					for (const result of [list, board]) {
						assert.ok(result.details.some((row) => row.id === a.avery));
						assert.ok(Object.keys(result.summary.stages).length > 0);
					}
				},
			},
		),
		ppl(
			"peopleReader.getPipelineData",
			() => reads((t, c) => peopleReader.getPipelineData(t, c, listPeopleRequest.parse({}))),
			{
				check: (value) => {
					assert.deepEqual(value.owner, plantB);
					assert.deepEqual(
						value.groups.filter((g) => g.total !== 0 || g.cards.length !== 0),
						[],
					);
				},
			},
		),
		ppl(
			"peopleReader.getStatusWarnings",
			() => reads((t, c) => peopleReader.getStatusWarnings(t, c, { personId: personId.parse(a.avery) })),
			unavailable,
		),
		ppl(
			"peopleReader.getPerson",
			() => reads((t, c) => peopleReader.getPerson(t, c, { personId: personId.parse(a.avery) })),
			unavailable,
		),
		ppl(
			"peopleReader.listPeople",
			() => reads((t, c) => peopleReader.listPeople(t, c, listPeopleRequest.parse({ search: MARK }))),
			{
				value: { owner: plantB, items: [], photos: [], next: null, completeness: "complete", total: 0 },
			},
		),
		ppl(
			"peopleReader.getActivities",
			() => reads((t, c) => peopleReader.getActivities(t, c, activityRequest.parse({ personId: a.avery }))),
			unavailable,
		),
		ppl("peopleReader.getOwnAccountPerson", () => reads((t, c) => peopleReader.getOwnAccountPerson(t, c, {})), {
			value: { status: "unlinked" },
		}),
		ppl(
			"peopleMerge.getMergeReview",
			() => reads((t, c) => peopleMerge.getMergeReview(t, c, { sourceId: a.avery, survivorId: a.blair })),
			unavailable,
		),
		ppl(
			"peopleMerge.mergedPersonDestination",
			() => reads((t, c) => peopleMerge.mergedPersonDestination(t, c, { personId: a.source })),
			unavailable,
		),
		ppl("peopleMerge.findDuplicates", () => reads((t, c) => peopleMerge.findDuplicates(t, c, { personId: a.avery })), {
			refused: "unavailable",
			control: null,
		}),
		ppl(
			"peopleUnmerge.previewUnmerge",
			() => reads((t, c) => peopleUnmerge.previewUnmerge(t, c, { mergeId: a.merge })),
			unavailable,
		),
		ppl(
			"recordCorrections.listRecordCorrections",
			() => reads((t, c) => recordCorrections.listRecordCorrections(t, c, { personId: a.avery })),
			unavailable,
		),
		ppl(
			"personFields.getPersonPhoto",
			() => reads((t, c) => personFields.getPersonPhoto(t, c, { personId: personId.parse(a.avery) })),
			{ refused: "unavailable", control: (value) => assert.deepEqual(value, { status: "absent" }) },
		),
		ppl("personFields.listTags", () => reads((t, c) => personFields.listTags(t, c, {})), { value: { items: [] } }),
		ppl(
			"personFields.getPersonTags",
			() => reads((t, c) => personFields.getPersonTags(t, c, { personId: a.avery })),
			unavailable,
		),
		ppl(
			"personFields.getPersonSkills",
			() => reads((t, c) => personFields.getPersonSkills(t, c, { personId: a.avery })),
			unavailable,
		),
		ppl("personFields.listHouseholds", () => reads((t, c) => personFields.listHouseholds(t, c, {})), {
			value: { items: [], next: null, total: 0 },
		}),
		ppl(
			"personFields.getHousehold",
			() => reads((t, c) => personFields.getHousehold(t, c, { personId: a.blair })),
			unavailable,
		),
		ppl(
			"personFields.getHouseholdMembers",
			() => reads((t, c) => personFields.getHouseholdMembers(t, c, { householdId: a.household })),
			unavailable,
		),
		ppl(
			"readPersonPhoto",
			() => readPersonPhoto(f.db, storage, new PeopleReadContext(who.actor), { personId: a.avery, versionId: key() }),
			{ refused: "unavailable", control: null },
		),
		ppl(
			"assessments.getAssessments",
			() => reads((t, c) => assessments.getAssessments(t, c, { personId: a.avery })),
			unavailable,
		),
		ppl(
			"interviews.getInterviews",
			() => reads((t, c) => interviews.getInterviews(t, c, { personId: a.avery })),
			unavailable,
		),
		ppl(
			"commitments.getCommitments",
			() => reads((t, c) => commitments.getCommitments(t, c, { personId: a.avery })),
			unavailable,
		),
		ppl(
			"getCommitmentDownload",
			() => getCommitmentDownload(f.db, storage, new PeopleReadContext(who.actor), { commitmentId: a.commitment }),
			{ refused: "unavailable", control: null },
		),
		ppl("previewStoredImport", () => previewStoredImport(f.db, storage, who.actor, { uploadId: key() }), {
			refused: "file_changed",
			control: null,
		}),
		ppl(
			"peopleCsv.previewImport",
			() =>
				reads((t, c) =>
					peopleCsv.previewImport(t, c, {
						file: new TextEncoder().encode(`first_name,email\r\n${MARK}-Avery,${AVERY_EMAIL}\r\n`),
					}),
				),
			{
				partial: { counts: { existingDuplicates: 0 }, rows: [{ row: 1, status: "valid", existingDuplicates: [] }] },
				echo: [`${MARK}-Avery`, AVERY_EMAIL],
			},
		),
		ppl(
			"peopleCsv.getImportReceipt",
			() => reads((t, c) => peopleCsv.getImportReceipt(t, c, { requestKey: a.importKey })),
			unavailable,
		),
		ppl("peopleCsv.getLatestImportReceipt", () => reads((t, c) => peopleCsv.getLatestImportReceipt(t, c)), {
			value: { status: "none" },
		}),
		ppl(
			"retryStoredImport",
			() => retryStoredImport(f.db, storage, who.actor, { requestKey: a.importKey }),
			unavailable,
		),
		ppl("peopleCsv.exportPeople", () => reads((t, c) => peopleCsv.exportPeople(t, c, {})), {
			partial: {
				text: "\ufefffirst_name,last_name,email,phone,street,city,state,postal_code,country,status,source,source_details,notes,tags,created_at\r\n",
				receipt: { matched: 0, returned: 0, completeness: "complete" },
			},
		}),
		ppl("peopleCsv.countExport", () => reads((t, c) => peopleCsv.countExport(t, c, {})), {
			partial: { receipt: { matched: 0, returned: 0, completeness: "complete" } },
			control: (value) => assert.ok(value.receipt.matched > 0),
		}),
		tenancyCase(
			"organizations:readPipelineConsents",
			() => plain(() => readPipelineConsents(f.db, who.actor, a.avery)),
			{ value: [], control: null },
		),
		tenancyCase("organizations:readPipelineBoard", () => plain(() => readPipelineBoard(f.db, who.actor, {})), {
			value: { status: "refused", refusal: { code: "unavailable" } },
			control: null,
		}),
		tenancyCase("organizations:readPipelineChoices", () => plain(() => readPipelineChoices(f.db, who.actor)), {
			value: { status: "refused", refusal: { code: "unavailable" } },
			control: null,
		}),
		tenancyCase(
			"organizations:readPipelinePersonRecord",
			() => plain(() => readPipelinePersonRecord(f.db, who.actor, { personId: a.avery })),
			{ value: { status: "refused", refusal: { code: "unavailable" } }, control: null },
		),
		tenancyCase("organizations:readPipelineExport", () => plain(() => readPipelineExport(f.db, who.actor)), {
			value: { status: "refused", refusal: { code: "unavailable" } },
			control: null,
		}),
		tenancyCase("organizations:readAnswerReviews", () => plain(() => readAnswerReviews(f.db, who.actor)), {
			value: { status: "refused", refusal: { code: "unavailable" } },
			control: null,
		}),
		tenancyCase(
			"organizations:readAnswerReview",
			() => plain(() => readAnswerReview(f.db, who.actor, { reviewId: a.avery })),
			{ value: { status: "refused", refusal: { code: "unavailable" } }, control: null },
		),
		tenancyCase(
			"organizations:previewPipelineImport",
			() =>
				plain(() =>
					previewPipelineImport(f.db, who.actor, {
						fileName: "applications.csv",
						file: new TextEncoder().encode("Full name\r\nAvery\r\n"),
						columns: null,
					}),
				),
			{ value: { status: "refused", refusal: { code: "unavailable" } }, control: null },
		),
		ppl("listOrganizationDuplicatePairs", () => reads((t, c) => listOrganizationDuplicatePairs(t, c)), {
			refused: "unavailable",
			control: null,
		}),
		...(
			[
				["readPrograms", () => readPrograms(f.db, who.actor)],
				["readProgram", () => readProgram(f.db, who.actor, { programId: a.avery })],
				["readEnrollment", () => readEnrollment(f.db, who.actor, { enrollmentId: a.avery })],
				["readVersionReview", () => readVersionReview(f.db, who.actor, { enrollmentId: a.avery })],
				[
					"readVersionReviews",
					() => readVersionReviews(f.db, who.actor, { programId: a.avery, enrollmentIds: [a.avery] }),
				],
				["searchReadings", () => searchReadings(f.db, who.actor, { q: "" })],
			] as const
		).map(([name, read]) =>
			tenancyCase(`organizations:${name}`, () => plain<unknown>(read), {
				value: { status: "refused", refusal: { code: "unavailable" } },
				control: null,
			}),
		),
		tenancyCase("organizations:readMyResidency", () => plain(() => readMyResidency(f.db, who.actor)), {
			value: { status: "ok", value: { status: "not_linked" } },
			control: null,
		}),
		tenancyCase(
			"organizations:readResidentReading",
			() => plain(() => readResidentReading(f.db, who.actor, { readingId: a.avery })),
			{ value: { status: "ok", value: { status: "unavailable" } }, control: null },
		),
		tenancyCase("organizations:readDiscoverySharing", () => plain(() => readDiscoverySharing(f.db, who.actor)), {
			value: {},
			control: null,
		}),
		tenancyCase("organizations:readSharedFoundations", () => plain(() => readSharedFoundations(f.db, who.actor)), {
			value: {},
			control: null,
		}),
		tenancyCase("organizations:readPipelineGoals", () => plain(() => readPipelineGoals(f.db, who.actor)), {
			value: { status: "refused", refusal: { code: "unavailable" } },
			control: null,
		}),
		...meetingsCases(t, who),
		...followUpsCases(t, who),
		...documentsCases(t, who),
		...teamsCases(t, who),
		...tasksCases(t, who),
		...phasesCases(t, who),
		...organizationsCases(t, who),
		...accessCases(t, who),
		...onboardingCases(t, who),
		...brandingCases(t, who),
		...settingsCases(t, who),
		...feedbackCases(t, who),
		...notificationsCases(t, who),
		...dashboardCases(t, who),
		...flagsCases(t, who),
	]);
}

before(async () => {
	f = await fixture();
	plantA = await f.workspace("plant", MAILING);
	plantB = await f.workspace("plant", MAILING);
	const seated = async (w: Workspace) => {
		const account = await f.account();
		await f.seat(account, w, "owner");
		return { ...account, actor: await f.actor(account.session) };
	};
	ownerA = await seated(plantA);
	ownerB = await seated(plantB);
	await seedChurchA();
	t = { f, a, MARK, key, ok, rows, occurredOn, personA, storage, plantA, ownerA };
	await seedMeetings(t);
	await seedFollowUps(t);
	await seedDocuments(t);
	await seedTeams(t);
	await seedTasks(t);
	await seedPhases(t);
	await seedOrganizations(t);
	await seedAccess(t);
	await seedOnboarding(t);
	await seedBranding(t);
	await seedSettings(t);
	await seedFeedback(t);
	await seedNotifications(t);
	await seedDashboard(t);
	await seedFlags(t);
});
after(() => f?.close());

test("INV-tenancy: a church cannot read another church's data through any read operation", async () => {
	const reads = discoverReads();
	const baseline: string[] = JSON.parse(readFileSync(baselinePath, "utf8"));
	const covered = cases(ownerB);
	assert.deepEqual(
		[...reads].filter((name) => !covered.has(name) && !baseline.includes(name)).sort(),
		[],
		"reads with no tenancy case: add a case, never a baseline entry",
	);
	assert.deepEqual(
		baseline.filter((name) => !reads.has(name) || covered.has(name)).sort(),
		[],
		"stale baseline entries: remove them",
	);
	assert.deepEqual(
		[...covered.keys()].filter((name) => !reads.has(name)).sort(),
		[],
		"cases for operations that are not reads",
	);

	const secrets = await churchASecrets();
	const found = (reply: unknown, echo: readonly string[] = []) => {
		const text = echo.reduce((t, own) => t.split(own).join(""), JSON.stringify(reply));
		return { text, leaked: secrets.filter((secret) => text.includes(secret)) };
	};
	const failures: string[] = [];
	for (const [name, { run, expected }] of covered) {
		const { reply, check } = await run();
		const { text, leaked } = found(reply, expected.echo);
		if (leaked.length) failures.push(`${name} returned church A data ${JSON.stringify(leaked)}: ${text.slice(0, 400)}`);
		else if ("refused" in expected) {
			if (reply.status !== "refused" || reply.error?.code !== expected.refused)
				failures.push(`${name} expected refusal ${expected.refused}: ${text.slice(0, 400)}`);
		} else {
			try {
				const value = ok(reply);
				if ("value" in expected) assert.deepEqual(value, expected.value);
				if ("partial" in expected) assert.partialDeepStrictEqual(value, expected.partial);
				check();
			} catch (error) {
				failures.push(`${name}: ${String(error).slice(0, 600)}`);
			}
		}
	}
	assert.deepEqual(failures, [], "church B read church A data or got another answer");
	assert.equal(storageCalls, 0, "a cross-church read reached private storage");

	const blind: string[] = [];
	for (const [name, { run, expected }] of cases(ownerA)) {
		if (expected.control === null) continue;
		const { reply, control } = await run();
		try {
			if (expected.control) control();
			else assert.notDeepEqual(found(ok(reply), expected.echo).leaked, []);
		} catch {
			blind.push(`${name}: ${JSON.stringify(reply).slice(0, 300)}`);
		}
	}
	assert.deepEqual(blind, [], "church A's own owner must see the seeded data, or the case proves nothing");
});

test("INV-tenancy: a deleted Church Document and its saved export answer another church as an unknown id", async () => {
	const before = storageCalls;
	const code = (reply: { status: string; error?: { code?: string } }) =>
		reply.status === "refused" ? reply.error?.code : reply.status;
	for (const c of deletedDocumentCases(t, ownerB)) {
		const [deleted, unknown] = [await c.deleted(), await c.unknown()];
		assert.equal(code(deleted), "unavailable", c.name);
		assert.equal(code(deleted), code(unknown), `${c.name} answers church B as an unknown id`);
	}
	const own = Object.fromEntries(
		await Promise.all(deletedDocumentCases(t, ownerA).map(async (c) => [c.name, code(await c.deleted())])),
	);
	assert.deepEqual(own, { readExportFile: "deleted", listExports: "deleted", readChurch: "unavailable" });
	assert.equal(storageCalls, before, "no read of private storage");
});

test("INV-tenancy: meetings.addGuests refuses another church's meeting and adds no Person of another church", async () => {
	const add = (input: object) =>
		withMeetingsWrite(f.db, ownerB.actor, (tx, c) => guestsWriter.addGuests(tx, c, { requestKey: key(), input }));
	const guests = (meetingId: string) =>
		rows(sql`SELECT person_id, removed_at FROM participation WHERE meeting_id=${meetingId} ORDER BY person_id`);
	const people = async () => (await rows<{ n: number }>(sql`SELECT count(*)::int AS n FROM person`))[0]!.n;
	const aGuests = await guests(a.vision);
	const before = await people();
	const onA = await add({ meetingId: a.vision, people: [a.avery, a.blair], contacts: [{ displayName: `${MARK} B` }] });
	assert.deepEqual([onA.status, onA.status === "refused" && onA.error.code], ["refused", "unavailable"]);
	const own = ok(
		await withMeetingsWrite(f.db, ownerB.actor, (tx, c) =>
			meetingsWriter.schedule(tx, c, {
				requestKey: key(),
				input: { type: "orientation", date: occurredOn, time: "18:00" },
			}),
		),
	).meeting;
	const onB = await add({ meetingId: own.id, people: [a.avery, a.blair] });
	assert.deepEqual([onB.status, onB.status === "refused" && onB.error.code], ["refused", "invalid_subject"]);
	assert.deepEqual(await guests(a.vision), aGuests);
	assert.deepEqual(await guests(own.id), []);
	assert.equal(await people(), before);
});
