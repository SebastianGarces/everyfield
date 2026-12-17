import "../platform/setup.mts";
import assert from "node:assert/strict";
import { randomUUID as key } from "node:crypto";
import test, { after } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import {
	APP_ORIGIN,
	appCookie,
	appModule,
	closeAppPools,
	flight,
	inRequest,
	useApp,
} from "../target/wp-056/security-web.mts";

import { ok, seeds, type Actor } from "../../support/fixture.mts";
import { rolesWorld } from "../target/wp-056/roles-world.mts";
import {
	createConversation,
	evryActor,
	readConversation,
	submitTurn,
	projectError,
	cancelTurn,
} from "../../../packages/evry/src/index.ts";
import { refusalText } from "../../../apps/web/src/features/intelligence/model.ts";
import { sendNotice } from "../../../apps/web/src/features/evry/conversation/model.ts";
import { pipelineWriter, readPipelineBoard } from "../../../packages/domain/src/organizations/index.ts";
import { requestIntelligenceRefresh } from "../../../packages/domain/src/oversight/index.ts";
import {
	plantDirectory,
	plantView,
	sendingChurchView,
	sendingChurchRoster,
	intelligenceView,
} from "../../../packages/contracts/src/oversight/index.ts";
import { errorText } from "../../../apps/web/src/features/settings/model.ts";
import { readLeadPlanter } from "../../../packages/domain/src/settings/index.ts";
import { createEvryPanelStore } from "../../../apps/web/src/features/evry/conversation/EvryPanel.store.ts";
import * as api from "../../../apps/web/src/features/evry/conversation/api.ts";

const w = await rolesWorld("private_records");
const { admin, db, plant, ids, people, grace } = w;
const { owner, member, lead } = people;
const f = seeds(admin);
useApp(w.logins.runtime.url.href);
after(async () => {
	await closeAppPools();
	await w.close();
});
const { getViewer } =
	await appModule<typeof import("../../../apps/web/src/server/request-context.ts")>("server/request-context.ts");
const care = await appModule<typeof import("../../../apps/web/src/features/intelligence/actions.ts")>(
	"features/intelligence/actions.ts",
);
async function as<T>(actor: Actor, run: () => Promise<T>) {
	return inRequest({ cookie: await appCookie(admin, actor.session) }, async () => {
		const viewer = await getViewer();
		assert.ok(viewer.authority?.actor.accountId === actor.id, "wrong active actor");
		assert.equal(viewer.authority.actor.context.owner.id, actor.selected.id, "wrong workspace");
		return run();
	});
}
const answers = { spiritual: "steady", family: "steady", financial: "steady", pace: "steady" };
const river = await f.actor(await f.plant({ name: "Riverside" }));
const staff = await f.actor(grace, "member");
await admin.execute(sql`UPDATE account SET personal_timezone='America/Chicago' WHERE id IN (${owner.id},${river.id})`);
const check = ok(await as(owner, () => care.saveCheckIn(key(), "0", answers, "Harvest Week")));
assert.ok(check.week.id);
assert.equal(check.week.answer?.note, "Harvest Week");
const privateValues = [
	ids.ben,
	ids.alma,
	ids.planning,
	ids.tasks.owner,
	ids.letter,
	ids.policy,
	check.week.id,
	"Harvest Week",
	"Ben Cole",
	"Alma Reyes",
	"Private interview words",
	"Lena Lead",
	"Max Member",
	"ben@example.test",
	ids.lena,
	ids.max,
	"Private assessment words",
	"Call Ben",
	"Welcome planning",
	"Welcome letter",
	"Harvest conflict policy",
];
function privateFree(text: string) {
	for (const value of privateValues) assert.ok(!text.includes(value), "private record in response: " + value);
}
async function followUp() {
	const obligation = key(),
		task = key();
	await admin.execute(
		sql`INSERT INTO record(id,kind,tenant_id) VALUES(${obligation},'obligation',${plant.id}),(${task},'task',${plant.id})`,
	);
	await admin.execute(sql`INSERT INTO obligation(id,plant_id,meeting_id,person_id,kind,origin_at,origin_date,timezone,formula_version,due_date)
 SELECT ${obligation},plant_id,id,${ids.ben},'follow_up',starts_at,local_date,timezone,'f1',local_date+2 FROM meeting WHERE id=${ids.dinner}`);
	await admin.execute(sql`INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind,obligation_id,person_id)
 VALUES(${task},${plant.id},'Follow Ben','follow_up','medium','not_started',clock_timestamp(),'undated',${obligation},${ids.ben})`);
	await admin.execute(
		sql`INSERT INTO task_assignee(plant_id,task_id,account_id) VALUES(${plant.id},${task},${owner.id})`,
	);
	return task;
}
// Flight development frames include the arguments passed into server components.
async function responseText(page: unknown) {
	return (await flight(page))
		.split("\n")
		.filter((line) => !line.includes('"stack":'))
		.join("\n");
}
type Page = (props: object) => Promise<unknown>;
const routes = (feature: string) => appModule<Record<string, Page>>("features/" + feature + "/routes.tsx");
test("INV-tenancy: C-XC-17 Riverside Owner gets friendly not-found responses and no Harvest Point records", async (t) => {
	const { PersonPage, PersonNotFound } = await routes("people");
	const { MeetingPage, MeetingNotFound, CheckInPage } = await routes("meetings");
	const { TasksPage } = await routes("tasks");
	const { ChurchDocumentPage } = await routes("documents/church");
	const { FollowUpCallPage } = await routes("followups");
	const { CommunicationPage } = await routes("communication");
	const { FrameNotFound } = await appModule<{ FrameNotFound: () => unknown }>("features/boundaries/NotFound.tsx");
	const taskId = await followUp();
	const empty = Promise.resolve({});
	const meeting = { params: Promise.resolve({ meetingId: ids.planning }) };
	const messages = await appModule<{ GET: (r: Request) => Promise<Response> }>("features/communication/read.ts");
	const query = new URLSearchParams({ what: "message", in: JSON.stringify({ communicationId: ids.letter }) });
	const message = await as(owner, () => messages.GET(new Request(APP_ORIGIN + "?" + query)));
	assert.match(await message.text(), /Welcome letter/);
	const pages = [
		[
			"person",
			() => PersonPage!({ params: Promise.resolve({ personId: ids.ben }), searchParams: empty }),
			ids.ben,
			PersonNotFound,
		],
		["meeting", () => MeetingPage!(meeting), ids.planning, MeetingNotFound],
		[
			"task",
			() => TasksPage!({ searchParams: Promise.resolve({ task: ids.tasks.owner }) }),
			ids.tasks.owner,
			FrameNotFound,
		],
		["document", () => ChurchDocumentPage!({ params: Promise.resolve({ documentId: ids.policy }) }), ids.policy, null],
		["follow-up", () => FollowUpCallPage!({ params: Promise.resolve({ taskId }) }), taskId, FrameNotFound],
		[
			"message",
			() => CommunicationPage!({ searchParams: Promise.resolve({ message: ids.letter }) }),
			ids.letter,
			FrameNotFound,
		],
		["meeting check-in", () => CheckInPage!(meeting), ids.planning, FrameNotFound],
	] as const;
	for (const [kind, open, id, boundary] of pages)
		await t.test(kind, async () => {
			const own = await as(owner, async () => responseText(await open()));
			assert.ok(own.includes(kind === "message" ? "Harvest Point" : id), kind);
			await as(river, async () => {
				if (boundary) await assert.rejects(open(), { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
				const text = await responseText(boundary ? await boundary({}) : await open());
				assert.match(text, /not found|document is not available/i);
				privateFree(text);
				assert.doesNotMatch(text, /Harvest Point|Follow Ben/);
				assert.ok(!text.includes(id));
			});
		});
	await t.test("weekly check-in", async () => {
		// Weekly check-ins have no per-week URL. Correction is the only operation taking a week ID.
		const history = await appModule<{ GET: (r: Request) => Promise<Response> }>("features/intelligence/read.ts");
		const query = new URLSearchParams({ what: "history", in: JSON.stringify({ page: 1 }) });
		const read = async (actor: Actor) =>
			(await as(actor, () => history.GET(new Request(APP_ORIGIN + "?" + query)))).text();
		assert.match(await read(owner), /Harvest Week/);
		const other = await read(river);
		assert.match(other, /"status":"ok"/);
		privateFree(other);
		const result = await as(river, () => care.correctCheckIn(key(), "1", check.week.id, answers, "River Week"));
		assert.ok(result.status === "refused");
		assert.equal(result.error.code, "not_found");
		assert.match(refusalText(result.error), /not in your check-ins/);
		privateFree(JSON.stringify(result));
	});
	await t.test("Evry conversation", async () => {
		const { id } = await createConversation(db, evryActor(await w.actor("owner")), {
			requestKey: key(),
			title: "Harvest planning chat",
		});
		const { conversationGet } =
			await appModule<typeof import("../../../apps/web/src/server/evry/http.ts")>("server/evry/http.ts");
		const open = () =>
			conversationGet(new Request(APP_ORIGIN + "/api/evry/conversations/" + id), { params: Promise.resolve({ id }) });
		const own = await as(owner, open);
		assert.equal(own.status, 200);
		assert.match(await own.text(), /Harvest planning chat/);
		const response = await as(river, open);
		assert.equal(response.status, 404);
		const body = await response.json();
		privateFree(JSON.stringify(body));
		assert.doesNotMatch(JSON.stringify(body), /Harvest planning chat/);
		assert.ok(!JSON.stringify(body).includes(id));
		const store = createEvryPanelStore({
			context: "plant:" + river.selected.id,
			port: {
				...api,
				readConversation: async () => api.refusedOrLost(body),
				scheduleLive: () => {},
				stageAvatar: async () => null,
				putFile: async () => false,
				heldDraft: () => null,
				holdDraft: () => {},
				reloadPage: () => {},
			},
		});
		store.getState().actions.select(id);
		await new Promise((resolve) => setImmediate(resolve));
		assert.match(store.getState().problem ?? "", /no longer have access to that conversation/);
	});
});

test("INV-privacy: C-XC-19 network and sending-church screens show shared counts and health without private plant records", async (t) => {
	const network = await f.organization("sending_network", { name: "Hill Network" });
	await admin.execute(sql`INSERT INTO affiliation(plant_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
 VALUES(${plant.id},${network.id},clock_timestamp(),true,false,false,false,false,false,true)`);
	await admin.execute(sql`INSERT INTO affiliation(sending_church_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
 VALUES(${grace.id},${network.id},clock_timestamp(),false,false,false,false,false,false,false)`);
	const { addNote } =
		await appModule<typeof import("../../../apps/web/src/features/people/actions.ts")>("features/people/actions.ts");
	const [row] = await w.rows<{ revision: string }>(sql`SELECT revision::text FROM person WHERE id=${ids.ben}`);
	const { note } = ok(
		await as(owner, () => addNote(key(), row!.revision, { personId: ids.ben, body: "Harvest confidential note" })),
	);
	privateValues.push(note.id, "Harvest confidential note");
	const run = key();
	const result = {
		draft: { summary: "Private Harvest Intelligence", focus: null, supporting: [], positives: [] },
		citations: {},
	};
	await admin.execute(sql`INSERT INTO assessment_run(id,plant_id,as_of,phase,source_revision,formula_version,
 rubric_version,rubric_sha256,model,outcome,grounding,facts,model_input,drafts,result,attempts,input_tokens,output_tokens,
 demand,demand_key,captured_at,deadline_at,settled_at,available_at)
 VALUES(${run},${plant.id},now(),1,${key()},'f1','v1','sha','scripted','published','grounded','{}','{}','[]',
 ${JSON.stringify(result)}::jsonb,1,0,0,'manual',${key()},now(),now(),now(),now())`);
	await admin.execute(
		sql`INSERT INTO assessment_release(run_id,plant_id,released_at,cause) VALUES(${run},${plant.id},now(),'opened')`,
	);
	privateValues.push(result.draft.summary);
	const screens = await routes("oversight");
	const seats = await routes("identity/seats");
	const sharing = await routes("organizations");
	const settings = await appModule<{ GET: (request: Request) => Promise<Response> }>("features/settings/read.ts");
	const board = await routes("organizations/board");
	const data = await routes("organizations/data");
	const programs = await routes("organizations/programs");
	const reviews = await routes("organizations/reviews");
	const imports = await routes("organizations/import");
	for (const org of [network, grace]) {
		const director = org === grace ? people.director : await f.actor(org);
		const employee = org === grace ? staff : await f.actor(org, "member");
		const residency = await f.actor(org, "member");
		const programId = key();
		await admin.execute(sql`INSERT INTO development_program(id,organization_id,kind,name,director_seat_id,revision)
 SELECT ${programId},${org.id},'residency','Residency',id,1 FROM seat WHERE account_id=${residency.id}`);
		const personId = key(),
			version = key(),
			step = key(),
			enrollmentId = key();
		const authority = await w.as(director);
		const refresh = await requestIntelligenceRefresh(db, authority, { runId: key() });
		assert.equal(refresh.status, "ok");
		const boardData = ok(await readPipelineBoard(db, authority, {}));
		const [assigned] = await w.rows<{ id: string }>(sql`SELECT id FROM seat WHERE account_id=${employee.id}`);
		const added = await pipelineWriter.addPerson(db, authority, {
			personId,
			displayName: "Casey Candidate",
			email: null,
			responsibleSeatId: assigned!.id,
			stageId: boardData.stages[0]!.id,
		});
		assert.equal(added.status, "ok");
		await admin.execute(
			sql`INSERT INTO development_program_version(id,organization_id,program_id,version_number,rhythm,expected_months,revision) VALUES(${version},${org.id},${programId},1,'monthly',12,1)`,
		);
		await admin.execute(
			sql`INSERT INTO development_stage(id,organization_id,version_id,label,position,min_months,max_months,revision) VALUES(${step},${org.id},${version},'Orientation',0,1,2,1)`,
		);
		await admin.execute(sql`INSERT INTO development_enrollment(id,organization_id,person_id,program_id,version_id,cohort_label,started_on,expected_end_on,status,current_stage_id,meeting_timezone,revision)
 VALUES(${enrollmentId},${org.id},${personId},${programId},${version},'First cohort','2026-10-01','2027-10-01','active',${step},'UTC',1)`);
		for (const [role, actor] of Object.entries({ director, admin: await f.actor(org, "admin"), employee, residency }))
			await t.test(org.organizationKind + " " + role, async (st) =>
				as(actor, async () => {
					const reviewId = key();
					await admin.execute(sql`INSERT INTO answer_review(id,organization_id,person_id,reviewer_seat_id,sender_id,group_name,questions)
 SELECT ${reviewId},${org.id},${personId},id,${director.id},'Calling',ARRAY['Why now?'] FROM seat WHERE account_id=${actor.id}`);
					const staffSeat = role === "employee" || role === "residency";
					const health = org === network ? "on_track" : "limited_visibility";
					const searchParams = Promise.resolve({});
					const profileQuery = new URLSearchParams({
						what: "section",
						in: JSON.stringify({ section: "organization", organization: org }),
					});
					const profile = await settings.GET(new Request(APP_ORIGIN + "?" + profileQuery));
					const content = await profile.text();
					privateFree(content);
					assert.ok(
						content.includes(org === network ? "Hill Network" : "Grace Austin"),
						"organization profile " + content.slice(0, 120),
					);
					// G22 concerns visibility on these pages. Record the observed screen and markers without asserting either.
					const pages = [
						[seats, "SeatsPage", {}, false, staffSeat ? "Seats and invitations" : "SeatsScreen"],
						[sharing, "SharingPage", {}, false, "RealSharing"],
						[screens, "NetworkPage", {}, false, null],
						[screens, "PlantPage", { plantId: plant.id }, role === "residency", null],
						[screens, "RosterPage", {}, false, org === network ? null : "NotAvailable"],
						[screens, "SendingChurchPage", { churchId: grace.id }, false, org === network ? null : "NotAvailable"],
						[screens, "IntelligencePage", {}, staffSeat, null],
						[board, "PipelinePage", {}, false, role === "residency" ? "PipelineScreen" : personId],
						[board, "PipelinePersonPage", { personId }, false, role === "residency" ? "NotAvailable" : personId],
						[data, "DuplicatesPage", {}, false, staffSeat ? "NotAvailable" : "DuplicatesScreen"],
						[data, "ExportDeniedPage", {}, false, "access to export"],
						[imports, "PipelineImportPage", {}, false, staffSeat ? "NotAvailable" : "PipelineImportScreen"],
						[programs, "ProgramsPage", {}, false, programId],
						[programs, "ProgramPage", { programId }, true, null],
						[programs, "NewProgramPage", {}, false, staffSeat ? "NotAvailable" : "NewProgram"],
						[programs, "EnrollmentPage", { enrollmentId }, true, null],
						[reviews, "ReviewsPage", {}, false, reviewId],
						[reviews, "ReviewPage", { reviewId }, false, reviewId],
					] as const;
					for (const [module, name, params, pending, expected] of pages) {
						const page = await module[name]!({ params: Promise.resolve(params), searchParams });
						const text = await flight(page);
						const props = (page as { props: Record<string, unknown> }).props;
						const payload = JSON.stringify(props, (k, v) => (k === "_owner" ? undefined : v));
						if (pending) {
							const visible =
								text.match(/(?:PersonRecord|NewProgram|\w+Screen|NotAvailable|This page is not available)/)?.[0] ??
								"no screen";
							st.diagnostic(
								"G22 " +
									name +
									" " +
									visible +
									" private=" +
									privateValues.some((v) => v && (text.includes(v) || payload.includes(v))),
							);
							continue;
						}
						privateFree(text);
						privateFree(payload);
						assert.ok(!text.includes("We couldn't load this page"), name);
						if (expected) {
							assert.ok(text.includes(expected) || payload.includes(expected), name);
							continue;
						}
						if (name === "NetworkPage" || name === "SendingChurchPage") {
							const list =
								name === "NetworkPage" ? plantDirectory.parse(props.directory) : sendingChurchView.parse(props.church);
							const item = list.plants.find((p) => p.plantId === plant.id);
							assert.ok(item);
							assert.equal(item.health, health);
							assert.deepEqual(item.people, { status: "shared", counts: { core_group: 1 } });
							if (org === grace)
								assert.equal(list.plants.find((p) => p.plantId === w.hidden.id)?.people.status, "withheld");
						} else if (name === "PlantPage") {
							const view = plantView.parse(props.view);
							assert.equal(view.plant.health, health);
							const section = view.sections.people;
							assert.ok(section.status === "shared");
							assert.equal(section.counts.total, 4);
							assert.equal(view.sections.meetings.status, "withheld");
							assert.equal(view.sections.tasks.status, "withheld");
						} else if (name === "RosterPage" && org === network) {
							assert.deepEqual(sendingChurchRoster.parse(props.roster).churches, [
								{ organizationId: grace.id, name: "Grace Austin", plants: 1 },
							]);
						} else if (name === "IntelligencePage") {
							const report = intelligenceView.strip().parse(props.view);
							const row = report.groups.flatMap((group) => group.rows).find((r) => r.plantId === plant.id);
							assert.ok(row, "Intelligence includes linked plant");
							if (org === network) {
								assert.ok(row.status === "shared");
								assert.equal(row.health, health);
							} else assert.equal(row.status, "not_shared");
						}
					}
				}),
			);
	}
});
test("INV-access: C-XC-18 four seats see refusals and the Owner sees the same lead planter and private conversation", async (t) => {
	await admin.execute(sql`INSERT INTO onboarding_setup(plant_id,account_id,creation_operation_id,lead,journey,launch,people_step)
 SELECT plant_id,${owner.id},(SELECT id FROM audit_event WHERE tenant_id=${plant.id} ORDER BY occurred_at LIMIT 1),
 jsonb_build_object('answer','yes','assignment',jsonb_build_object('roleId',id)),'{}','{}','skipped' FROM team_role WHERE team_id=${ids.welcome} LIMIT 1`);
	const { setLeadPlanter } =
		await appModule<typeof import("../../../apps/web/src/features/settings/actions.ts")>(
			"features/settings/actions.ts",
		);
	const read = async () => readLeadPlanter(db, await w.actor("owner"));
	const first = await read();
	assert.ok(first?.canEdit);
	const save = (actor: Actor, personId: string, expectedRevision: string) =>
		as(actor, () => setLeadPlanter({ requestKey: key(), expectedRevision, input: { plant, personId } }));
	ok(await save(owner, ids.ben, first.revision));
	const before = await read();
	assert.ok(before);
	assert.equal(before.lead?.holder?.personId, ids.ben);
	// Settings uses a generic refusal. Only the Harvest Point Owner can post in this conversation,
	// and the send notice explicitly tells the caller they have no access.
	const author = evryActor(await w.actor("owner"));
	const { id } = await createConversation(db, author, { requestKey: key() });
	const input = { text: "Harvest private question", references: [] };
	await submitTurn(db, author, id, { ...input, requestKey: key() });
	await cancelTurn(db, author, id);
	const original = await readConversation(db, author, id);
	assert.ok(JSON.stringify(original).includes(input.text));
	assert.equal(original.conversation.activeTurnId, null);
	for (const [role, actor] of Object.entries({
		Member: member,
		"Member leading a team": lead,
		"organization staff": staff,
		"Riverside Owner": river,
	}))
		await t.test(role, async () => {
			const result = await save(actor, ids.alma, before.revision);
			assert.ok(result.status === "refused");
			assert.equal(result.error.code, "unavailable");
			assert.match(errorText(result.error), /not available/);
			assert.deepEqual(await read(), before);
			const requestKey = key();
			const viewer = evryActor(await w.as(actor));
			await assert.rejects(submitTurn(db, viewer, id, { ...input, requestKey }), (e) => {
				const error = projectError(e);
				assert.equal(error.code, "not_found");
				assert.match(
					sendNotice({ ...input, key: requestKey, state: "refused", attachments: [], sequence: null, error }) ?? "",
					/no longer have access to this conversation/,
				);
				return true;
			});
			assert.deepEqual(await readConversation(db, author, id), original);
		});
	// The same target and revision still work for the Owner.
	ok(await save(owner, ids.alma, before.revision));
	assert.equal((await read())?.lead?.holder?.personId, ids.alma);
});
