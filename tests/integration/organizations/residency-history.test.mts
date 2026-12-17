import "../platform/setup.mts";
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { sql } from "../../../packages/db/src/query.ts";
import {
	pipelineWriter,
	readPipelineBoard,
	readPipelinePersonRecord,
} from "../../../packages/domain/src/organizations/index.ts";
import { ok, seeds, type Actor } from "../../support/fixture.mts";
import { fixture } from "../identity/invitations-support.mts";
import {
	appCookie,
	appModule,
	closeAppPools,
	flight,
	html,
	inRequest,
	useApp,
} from "../target/wp-056/security-web.mts";

// The organizations suite runs under Node. Load TSX for the real page components.
await import(createRequire(new URL("../../../packages/domain/package.json", import.meta.url)).resolve("tsx/esm"));

type PageElement = Parameters<typeof html>[0] & { props: { children?: PageElement } };
type Page = (props: object) => Promise<PageElement>;
let f: Awaited<ReturnType<typeof fixture>>;
let page: Page;
let local: Awaited<ReturnType<typeof linkedResident>>;
let other: typeof local;
let viewers: Record<(typeof denied)[number][0], Actor>;

async function linkedResident(directorName: string, displayName: string) {
	const seed = seeds(f.admin);
	const organization = await seed.organization();
	const director = await seed.actor(organization, "owner", { user: { name: directorName } });
	const resident = await seed.actor(null, "owner", { user: { name: displayName } });
	const who = await f.actor(director.session);
	const personId = randomUUID();
	const board = ok(await readPipelineBoard(f.db, who, {}));
	ok(
		await pipelineWriter.addPerson(f.db, who, {
			personId,
			displayName,
			email: resident.email,
			responsibleSeatId: null,
			stageId: board.stages.find((s) => s.label === "Potential leader")!.id,
		}),
	);
	const record = async () => ok(await readPipelinePersonRecord(f.db, who, { personId }));
	const {
		invitation: { invitationId },
	} = await f.invitations.inviteResident(who, {
		requestKey: randomUUID(),
		expectedRevision: (await record()).organizationRevision,
		input: { organization, personId, recipientEmail: resident.email },
	});
	const accepted = await f.invitations.respondResident(resident.session, {
		requestKey: randomUUID(),
		expectedRevision: "1",
		input: {
			invitationId,
			proof: await f.proof(invitationId),
			decision: "accept",
			choices: { shareFoundations: false, shareMilestones: true },
		},
	});
	assert.equal(accepted.status, "accepted");
	const events = (await record()).history.filter((h) => h.kind.startsWith("residency_"));
	assert.deepEqual(
		events.map((h) => [h.kind, h.actor]),
		[
			["residency_linked", displayName],
			["residency_invited", directorName],
		],
	);
	return { organization, director, personId, events };
}

before(async () => {
	f = await fixture();
	useApp(f.runtimeUrl);
	page = (await appModule<{ PipelinePersonPage: Page }>("features/organizations/board/routes.tsx")).PipelinePersonPage;
	local = await linkedResident("Dana Hart", "Mo Reyes");
	other = await linkedResident("Pat Quinn", "Lee West");
	const seed = seeds(f.admin);
	const plant = await seed.plant();
	const lead = await seed.actor(plant, "member");
	const person = randomUUID();
	await f.admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
		commitment_state,pipeline_position,state,created_at,linked_account_id) VALUES(${person},${plant.id},${plant.id},'Team lead','other',
		'leader','adult','unknown',1,'live',clock_timestamp(),${lead.id})`);
	await f.admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
		VALUES(${randomUUID()},${plant.id},'Welcome','active',1,${person},'explicit')`);
	const discovery = await seed.actor(null);
	await f.admin.execute(sql`INSERT INTO discovery(id,account_id,revision,lead_answer,journey_answer,launch_answer)
		VALUES(${randomUUID()},${discovery.id},3,'yes','discerning','no_date')`);
	const triager = await seed.actor(null);
	await f.admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);
	viewers = {
		OW: await seed.actor(plant, "owner"),
		AD: await seed.actor(plant, "admin"),
		ML: lead,
		MB: await seed.actor(plant, "member"),
		OM: await seed.actor(local.organization, "member"),
		DS: discovery,
		XT: await seed.actor(await seed.plant(), "owner"),
		TR: triager,
	};
});
after(async () => {
	await closeAppPools();
	await f?.close();
});

const path = () => `/organization/pipeline/${local.personId}`;
const openRecord = () => page({ params: Promise.resolve({ personId: local.personId }) });
function noHistory(text: string) {
	assert.doesNotMatch(
		text,
		/residency_(linked|invited)|Linked their Everyfield account|Invited to link their Everyfield account|Mo Reyes|Dana Hart/,
	);
	for (const event of local.events) assert.ok(!text.includes(event.id));
}

const denied = [
	["OW", "Owner"],
	["AD", "Admin"],
	["ML", "Member who leads a team"],
	["MB", "Member who does not lead a team"],
	["OM", "organization staff member"],
	["DS", "Discovery planter"],
	["XT", "another church plant’s Owner"],
	["TR", "feedback triager"],
] as const;

// The page reuses one immutable denial element. Render each distinct response only once.
const messages = new WeakMap<PageElement, string>();
async function denialMessage(result: PageElement) {
	const cached = messages.get(result);
	if (cached) return cached;
	let panel = result;
	while (panel.props.children) panel = panel.props.children;
	const message = await html(panel, path());
	messages.set(result, message);
	return message;
}

for (const [id, role] of denied) {
	test(`INV-residency: RLNK.05.${id} ${role} sees an unavailable message and no link history`, async () => {
		const cookie = await appCookie(f.admin, viewers[id].session);
		const result = await inRequest({ cookie }, openRecord);
		noHistory(await flight(result));
		const message = await denialMessage(result);
		assert.match(message, /This page is not available/);
		noHistory(message);
	});
}

test("INV-residency: RLNK.05.SO signed-out visitor sees a sign-in prompt and no link history", async () => {
	await inRequest({}, async () => {
		await assert.rejects(openRecord(), {
			digest: `NEXT_REDIRECT;replace;/signin?returnTo=${encodeURIComponent(path())};307;`,
		});
		const { SignInPage } = await appModule<{ SignInPage: Page }>("features/identity/routes.tsx");
		const result = await SignInPage({ searchParams: Promise.resolve({ returnTo: path() }) });
		noHistory(await flight(result));
		const message = await html(result, "/signin");
		assert.match(message, /Sign in to continue\./);
		noHistory(message);
	});
});

test("INV-residency: organization director sees only their organization’s link history", async () => {
	const cookie = await appCookie(f.admin, local.director.session);
	const result = await inRequest({ cookie }, openRecord);
	const payload = await flight(result);
	for (const event of local.events) assert.ok(payload.includes(event.id));
	for (const event of other.events) assert.ok(!payload.includes(event.id));
	const history = await html(result, path());
	assert.match(history, /Linked their Everyfield account.*Mo Reyes/s);
	assert.match(history, /Invited to link their Everyfield account.*Dana Hart/s);
	assert.doesNotMatch(history, /Pat Quinn|Lee West/);
});
