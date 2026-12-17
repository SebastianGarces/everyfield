import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { pipelineImportPreview } from "../../../packages/contracts/src/organizations/import.ts";
import { sql } from "../../../packages/db/src/query.ts";
import { ACTOR_SPECS, GRACE_AUSTIN, PLANT, SEATS, seedHope } from "../../evry/evals/golden-church.mts";
import { linkResident, PEOPLE, seedPipeline, sessionOf } from "../../evry/evals/pipeline-church.mts";
import { fixture, ok } from "../../support/fixture.mts";
import {
	APP_ORIGIN,
	appCookie,
	appModule,
	closeAppPools,
	flight,
	html,
	inRequest,
	useApp,
} from "../target/wp-056/security-web.mts";

const f = await fixture({ prefix: "pipeline_transfer" });
const { admin } = f;
after(async () => {
	await closeAppPools();
	await f.close();
});

const path = "/organization/pipeline";
const seats = {
	OW: "Owner",
	AD: "Admin",
	ML: "Member who leads a team",
	MB: "Member",
	OM: "organization staff member",
	RD: "residency director",
	DS: "Discovery planter",
	RS: "linked resident",
	XT: "another church plant's Owner",
	SO: "signed-out visitor",
	TR: "feedback triager",
};
type Seat = keyof typeof seats;
type Post = (request: Request) => Promise<Response>;
let sessions: Record<Seat, string | null>;
let saveFields: object;
let exportRoute: () => Promise<Response>;
let importsRoute: { previewRoute: Post; saveRoute: Post };
type PageElement = Parameters<typeof html>[0] & { props: { children?: PageElement } };
let importsPage: { PipelineImportPage: () => Promise<PageElement> };
let deniedPage: { ExportDeniedPage: () => unknown };
let boardPage: { PipelinePage: (props: { searchParams: Promise<object> }) => Promise<Parameters<typeof html>[0]> };

function upload(step: "preview" | "save", fields: object) {
	const body = new FormData();
	body.set("file", new File(["Full name,Email address\nTaylor Finch,taylor@example.test\n"], "people.csv"));
	body.set("request", JSON.stringify(fields));
	return new Request(`${APP_ORIGIN}${path}/import/${step}`, { method: "POST", headers: { origin: APP_ORIGIN }, body });
}

before(async () => {
	await seedHope(admin);
	const { grace } = await seedPipeline(admin, f.pools.runtime);
	const team =
		await admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
		SELECT ${randomUUID()},${PLANT},'Welcome','active',100,id,'explicit' FROM person
		WHERE linked_account_id=${ACTOR_SPECS.member.account} AND plant_id=${PLANT} RETURNING id`);
	assert.equal(team.rows.length, 1);
	const discovery = await f.actor(null);
	const resident = await linkResident(admin, PEOPLE.casey, "Casey Lee");
	const residentSession = randomUUID();
	await admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${discovery.id}),(${resident})`);
	await admin.execute(sql`INSERT INTO auth_session(id,user_id,token,expires_at)
		SELECT ${residentSession},auth_user_id,${randomUUID()},clock_timestamp()+interval '1 hour' FROM account WHERE id=${resident}`);
	const triager = await f.actor(null);
	await admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);
	sessions = {
		OW: ACTOR_SPECS.owner.session,
		AD: ACTOR_SPECS.admin.session,
		ML: ACTOR_SPECS.member.session,
		MB: SEATS.ana.session,
		OM: sessionOf("ben"),
		RD: sessionOf("ana"),
		DS: discovery.session,
		RS: residentSession,
		XT: ACTOR_SPECS.other.session,
		SO: null,
		TR: triager.session,
	};
	// The standalone organizations runner uses Node without the census runner’s TSX loader.
	await import(createRequire(new URL("../../../packages/domain/package.json", import.meta.url)).resolve("tsx/esm"));
	useApp(f.logins.runtime.url.href);
	({ exportRoute } = await appModule<{ exportRoute: typeof exportRoute }>(
		"features/organizations/data/export-route.ts",
	));
	importsRoute = await appModule("features/organizations/import/import-route.ts");
	importsPage = await appModule("features/organizations/import/routes.tsx");
	deniedPage = await appModule("features/organizations/data/routes.tsx");
	boardPage = await appModule("features/organizations/board/routes.tsx");

	// Start with a real director preview so every seat submits a reviewed file.
	const cookie = await appCookie(admin, sessionOf("dana"));
	const response = await inRequest({ cookie }, () => importsRoute.previewRoute(upload("preview", { columns: null })));
	const preview = pipelineImportPreview.parse(ok(await response.json()));
	assert.equal(preview.counts.ready, 1);
	assert.ok(grace["Potential leader"]);
	saveFields = {
		fileDigest: preview.fileDigest,
		reviewDigest: preview.reviewDigest,
		columns: preview.columns.map((c) => c.choice),
		stageId: grace["Potential leader"],
		responsibleSeatId: null,
		duplicates: [],
	};
});

async function requestFor(seat: Seat) {
	const session = sessions[seat];
	return session === null ? {} : { cookie: await appCookie(admin, session) };
}
const people = async () =>
	(
		await admin.execute(
			sql`SELECT person_id FROM pipeline_person WHERE organization_id=${GRACE_AUSTIN} ORDER BY person_id`,
		)
	).rows;

// Render each distinct client screen once, even when several seats receive the same page.
const rendered = new Map<string, Promise<string>>();
function importScreen(page: PageElement) {
	while (page.props.children) page = page.props.children;
	const key = JSON.stringify([page.type.$$id, page.props]);
	const markup = rendered.get(key) ?? html(page, path + "/import");
	rendered.set(key, markup);
	return markup;
}

for (const seat of Object.keys(seats) as Seat[]) {
	test(`INV-pipeline: PIPE.06.${seat} ${seats[seat]} sees export denied and gets no download`, async () => {
		const request = await requestFor(seat);
		if (seat === "OM" || seat === "RD") {
			const board = await inRequest(request, () => boardPage.PipelinePage({ searchParams: Promise.resolve({}) }));
			const markup = await html(board, path);
			assert.match(markup, /Grace Austin/);
			assert.doesNotMatch(markup, />Export<|>Import<|href="[^"]*pipeline\/import"/);
		}
		const response = await inRequest(request, exportRoute);
		assert.equal(response.status, 303);
		assert.equal(response.headers.get("location"), path + "/export/denied");
		assert.equal(response.headers.get("content-disposition"), null);
		assert.equal(await response.text(), "");
		const denial = await inRequest(request, () => flight(deniedPage.ExportDeniedPage()));
		assert.match(denial, /You don’t have access to export the pipeline/);
	});
	test(`INV-pipeline: PIPE.07.${seat} ${seats[seat]} sees no import form and adds nobody`, async () => {
		const request = await requestFor(seat);
		const page = inRequest(request, () => importsPage.PipelineImportPage());
		if (seat === "SO") await assert.rejects(page, { digest: /NEXT_REDIRECT.*\/signin\?/ });
		else {
			const screen = await importScreen(await page);
			assert.match(screen, /This page is not available/);
			assert.doesNotMatch(screen, /type="file"|Import people/i);
		}
		const originalPeople = await people();
		const response = await inRequest(request, () =>
			importsRoute.saveRoute(upload("save", { ...saveFields, importId: randomUUID() })),
		);
		assert.deepEqual(await response.json(), { status: "refused", refusal: { code: "unavailable" } });
		assert.deepEqual(await people(), originalPeople);
	});
}

test("INV-pipeline: the organization director can download the pipeline CSV", async () => {
	const cookie = await appCookie(admin, sessionOf("dana"));
	const board = await inRequest({ cookie }, () => boardPage.PipelinePage({ searchParams: Promise.resolve({}) }));
	assert.match(await html(board, path), />Export</);
	const response = await inRequest({ cookie }, exportRoute);
	assert.equal(response.status, 200);
	assert.match(
		response.headers.get("content-disposition") ?? "",
		/^attachment; filename="pipeline-\d{4}-\d{2}-\d{2}\.csv"$/,
	);
	assert.match(response.headers.get("content-type") ?? "", /^text\/csv/);
	assert.match(await response.text(), /Casey Lee/);
});
