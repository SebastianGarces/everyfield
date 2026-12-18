import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import test, { after } from "node:test";
import type { Outcome } from "../../../packages/contracts/src/common/values.ts";
import { sql } from "../../../packages/db/src/query.ts";
import { ok, type Actor } from "../../support/fixture.mts";
import { pinSchemaClock } from "../../support/test-database.mts";
import { sendingWorld } from "../organizations/sending-world.mts";
import {
	appCookie,
	appModule,
	closeAppPools,
	flight,
	html,
	inRequest,
	useApp,
} from "../target/wp-056/security-web.mts";

const w = await sendingWorld("person_edits");
after(async () => {
	await closeAppPools();
	await w.close();
});

const { O, A, D, R, seats } = await w.scene("owner");
const resident = await w.place(A, "Casey Lee");
await w.link(O, resident, R);
await w.enroll(A, await w.residency(A, seats.D, D), resident);
await pinSchemaClock(w.admin, w.schema, "database");
const lead = await w.actor(w.tenant, "member");
await w.admin.execute(sql`WITH leader AS (
	INSERT INTO person(tenant_id,plant_id,display_name,linked_account_id,source,stage,adult_classification,
		commitment_state,pipeline_position,state,created_at)
	VALUES(${w.tenant.id},${w.tenant.id},'Lena Lead',${lead.id},'other','leader','adult','unknown',0,'live',now()) RETURNING id)
	INSERT INTO team(plant_id,name,state,sort_order,leader_source,leader_person_id)
	SELECT ${w.tenant.id},'Welcome','active',1,'explicit',id FROM leader`);
const triager = await w.actor();
await w.admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);

await import(createRequire(new URL("../../../packages/domain/package.json", import.meta.url)).resolve("tsx/esm"));
useApp(w.logins.runtime.url.href);
const actions = await appModule<{
	createPerson(key: string, input: object): Promise<Outcome<{ personId: string }>>;
	updatePerson(key: string, revision: string, id: string, patch: object): Promise<Outcome<unknown>>;
	changeStatus(key: string, revision: string, input: object): Promise<Outcome<unknown>>;
}>("features/people/actions.ts");
const { PersonPage } = await appModule<{ PersonPage(props: object): Promise<unknown> }>("features/people/routes.tsx");
const request = async (actor?: Actor) => (actor ? { cookie: await appCookie(w.admin, actor.session) } : {});
const owner = await request(w.actors.owner);
async function create(displayName: string) {
	return ok(await inRequest(owner, () => actions.createPerson(randomUUID(), { displayName, stage: "prospect" })))
		.personId;
}
const stored = (id: string) =>
	w.one<{ revision: string; display_name: string; stage: string }>(
		sql`SELECT *,revision::text AS revision FROM person WHERE id=${id}`,
	);
const page = (req: { cookie?: string }, personId: string) =>
	inRequest(req, () =>
		PersonPage({
			params: Promise.resolve({ personId }),
			searchParams: Promise.resolve({}),
		}),
	);

const denied = [
	["ML", "Member leading a team", lead],
	["MB", "Member", w.actors.member],
	["OD", "organization director", A],
	["OM", "organization staff member", await w.actor(O, "member")],
	["RD", "residency director", D],
	["DS", "Discovery planter", await w.actor()],
	["RS", "linked resident", R],
	["XT", "another plant's Owner", await w.actor(await w.plant())],
	["SO", "signed-out visitor", undefined],
	["TR", "feedback triager", triager],
] as const;

const changes = [
	{
		row: "03",
		action: "edit details",
		control: "Edit profile",
		field: "display_name",
		value: "Robin Reyes",
		shown: "Robin Reyes",
		save: (id: string, rev: string) => actions.updatePerson(randomUUID(), rev, id, { displayName: "Robin Reyes" }),
	},
	{
		row: "04",
		action: "change stage",
		control: "Change stage",
		field: "stage",
		value: "attendee",
		shown: "Attendee",
		save: (id: string, rev: string) =>
			actions.changeStatus(randomUUID(), rev, {
				personId: id,
				stage: "attendee",
				reason: "Attended Sunday",
				handoffs: [],
			}),
	},
] as const;

const id = await create("Robin Cole");
for (const [suffix, name, actor] of denied) {
	test(`INV-people: ${name} has read-only or no access to the person`, async (t) => {
		const req = await request(actor);
		const path = `/people/${id}`;
		let visible = "";
		if (suffix === "SO") {
			await assert.rejects(page(req, id), {
				digest: `NEXT_REDIRECT;replace;/signin?returnTo=${encodeURIComponent(path)};307;`,
			});
		} else if (suffix === "XT") {
			await assert.rejects(page(req, id), { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
		} else {
			const element = await page(req, id);
			if (suffix === "ML" || suffix === "MB") {
				visible = await html(element as never, path);
				assert.match(visible, /Robin Cole/);
			} else {
				visible = await inRequest(req, () => flight(element));
				assert.match(visible, /People is not part of your seat/);
			}
		}
		for (const change of changes) {
			await t.test(`INV-people: PERS.${change.row}.${suffix} ${name} cannot ${change.action}`, async () => {
				assert.equal(visible.includes(change.control), false);
				const before = await stored(id);
				const result = await inRequest(req, () => change.save(id, before.revision));
				assert.deepEqual(result, {
					status: "refused",
					code: ["ML", "MB", "XT"].includes(suffix) ? "unavailable" : "access_denied",
				});
				assert.deepEqual(await stored(id), before);
			});
		}
	});
}

for (const [name, actor] of [
	["Owner", w.actors.owner],
	["Admin", w.actors.admin],
] as const) {
	for (const change of changes) {
		test(`INV-people: ${name} can ${change.action} and sees the saved change`, async () => {
			const req = await request(actor);
			const person = await create(`${name} ${change.row} Cole`);
			const before = await stored(person);
			assert.notEqual(before[change.field], change.value);
			const result = await inRequest(req, () => change.save(person, before.revision));
			assert.equal(result.status, "ok");
			assert.equal((await stored(person))[change.field], change.value);
			const visible = await html((await page(req, person)) as never, `/people/${person}`);
			assert.ok(visible.includes(change.control));
			assert.ok(visible.includes(change.shown));
		});
	}
}
