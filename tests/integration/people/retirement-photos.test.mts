import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import test, { after } from "node:test";
import { sessionId } from "../../../packages/contracts/src/common/values.ts";
import { sql } from "../../../packages/db/src/query.ts";
import {
	PeopleReadContext,
	peopleWriter,
	personFields,
	readPersonPhoto,
	uploadPersonPhoto,
	withPeopleWrite,
} from "../../../packages/domain/src/people/index.ts";
import { png } from "../../evry/runtime/bucket.mts";
import { type Actor, ok, refused } from "../../support/fixture.mts";
import { pinSchemaClock } from "../../support/test-database.mts";
import { sendingWorld } from "../organizations/sending-world.mts";
import { church, memoryStorage, noReminders, plantPerson, reads } from "./people-support.mts";

await import(createRequire(new URL("../../../packages/domain/package.json", import.meta.url)).resolve("tsx/esm"));
const { appCookie, appModule, closeAppPools, flight, html, inRequest, useApp } =
	await import("../target/wp-056/security-web.mts");
const f = await sendingWorld("people_retire_photo");
after(async () => {
	await closeAppPools();
	await f.close();
});
useApp(f.logins.runtime.url.href);
type PersonRoute = (props: object) => Promise<unknown>;
const { PersonPage } = await appModule<{ PersonPage: PersonRoute }>("features/people/routes.tsx");
const { db, admin, tenant, tx } = f;
await pinSchemaClock(admin, f.schema, "database");
await admin.execute(sql`UPDATE auth_session SET expires_at=clock_timestamp()+interval '1 day'`);
const owner = await f.authority(f.actors.owner);
const context = new PeopleReadContext(owner);
const storage = memoryStorage();
const create = async (displayName: string) =>
	ok(
		await withPeopleWrite(db, owner, (t, c) =>
			peopleWriter.createPerson(t, c, { requestKey: randomUUID(), input: { displayName } }),
		),
	).person;

async function viewers() {
	const leader = await f.actor(tenant, "member");
	const person = await create("Team leader");
	await admin.execute(sql`UPDATE person SET linked_account_id=${leader.id} WHERE id=${person.id}`);
	await admin.execute(sql`INSERT INTO team(plant_id,name,state,sort_order,leader_person_id,leader_source)
		VALUES(${tenant.id},'Hosts','active',1,${person.id},'explicit')`);
	const { O, lead, A, D, R, seats } = await f.scene("member");
	const program = await f.residency(lead, seats.D, D);
	const resident = await f.place(lead, "Resident");
	await f.link(O, resident, R);
	await f.enroll(lead, program, resident);
	const triager = await f.actor(null);
	await admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);
	return [
		["ML", "Member leading a team", leader],
		["MB", "Member", f.actors.member],
		["OD", "organization director", lead],
		["OM", "organization staff member", A],
		["RD", "residency director", D],
		["DS", "Discovery planter", await f.actor(null)],
		["RS", "linked resident", R],
		["XT", "another plant's Owner", await f.actor(await f.plant())],
		["SO", "signed-out visitor", null],
		["TR", "feedback triager", triager],
	] as const;
}

async function upload(personId: string) {
	const { uploadId } = ok(
		await withPeopleWrite(db, owner, (t, c) =>
			personFields.requestPersonPhotoUpload(t, c, {
				requestKey: randomUUID(),
				personId,
				mime: "image/png",
				byteLength: png.length,
			}),
		),
	);
	ok(await uploadPersonPhoto(db, storage, context, { uploadId, bytes: png }));
	return uploadId;
}

const active = await create("Active person");
const bare = await create("No photo");
const pictured = await create("Existing photo");
const versionId = await upload(pictured.id);
const saved = ok(
	await withPeopleWrite(db, owner, (t, c) =>
		personFields.setPersonPhoto(t, c, {
			requestKey: randomUUID(),
			expectedRevision: pictured.revision,
			input: { personId: pictured.id, uploadId: versionId },
		}),
	),
);
const photo = async (personId: string) => ok(await tx((t) => personFields.getPersonPhoto(t, context, { personId })));
const current = async () => plantPerson(await tx((t) => reads.getPerson(t, context, { personId: active.id })));

async function page(viewer: Actor | null, person: typeof active, expectLock = false) {
	const request = viewer ? { cookie: await appCookie(admin, viewer.session) } : {};
	return inRequest(request, async () => {
		const element = await PersonPage({
			params: Promise.resolve({ personId: person.id }),
			searchParams: Promise.resolve({}),
		});
		if (expectLock) {
			const content = await flight(element);
			assert.ok(content.includes("People is not part of your seat"));
			return content;
		}
		assert.ok(element && typeof element === "object" && "type" in element && "props" in element);
		const { type, props } = element;
		assert.ok(typeof type === "function" && "$$id" in type && typeof type.$$id === "string");
		assert.ok(props && typeof props === "object" && "photosEnabled" in props);
		const content = await html(
			{ type: { $$id: type.$$id }, props: { ...props, photosEnabled: true } },
			`/people/${person.id}`,
			{ inlineMenus: true },
		);
		assert.ok(content.includes(person.displayName));
		return content;
	});
}

const cases = await viewers();
const retire = /Retire person/;
const add = /Upload a photo/;
const remove = /Remove photo/;
test("INV-people: the Owner sees retirement, add photo and existing photo actions", async () => {
	assert.match(await page(f.actors.owner, active), retire);
	assert.match(await page(f.actors.owner, bare), add);
	assert.match(await page(f.actors.owner, pictured), remove);
});

for (const [code, name, viewer] of cases) {
	const session = viewer?.session ?? sessionId.parse(randomUUID());
	const target = { session, selected: church(tenant.id) };

	async function noControls(person: typeof active, control: RegExp) {
		const result = page(viewer, person, viewer !== null && code !== "XT" && code !== "ML" && code !== "MB");
		if (!viewer)
			return assert.rejects(result, { digest: `NEXT_REDIRECT;replace;/signin?returnTo=%2Fpeople%2F${person.id};307;` });
		if (code === "XT") return assert.rejects(result, /NEXT_HTTP_ERROR_FALLBACK;404/);
		const content = await result;
		assert.doesNotMatch(content, control);
		assert.doesNotMatch(content, /aria-label="(?:More actions|(?:Add|Change) photo of )/);
	}

	test(`INV-people: PERS.05.${code} ${name} cannot retire an active person`, async () => {
		await noControls(active, retire);
		const before = await current();
		assert.equal(before.lifecycle.state, "live");
		const { reviewRevision } = ok(await tx((t) => reads.getStatusWarnings(t, context, { personId: active.id })));
		refused(
			await tx((t) =>
				peopleWriter.retirePerson(
					t,
					target,
					{
						requestKey: randomUUID(),
						expectedRevision: before.revision,
						input: { personId: active.id, reason: "Moved away", reviewRevision, handoffs: [] },
					},
					noReminders,
				),
			),
		);
		assert.deepEqual(await current(), before);
	});

	test(`INV-people: PERS.07.${code} ${name} cannot set a photo`, async () => {
		await noControls(bare, add);
		const before = await photo(bare.id);
		assert.deepEqual(before, { status: "absent" });
		const uploadId = await upload(bare.id);
		refused(
			await tx((t) =>
				personFields.setPersonPhoto(t, target, {
					requestKey: randomUUID(),
					expectedRevision: bare.revision,
					input: { personId: bare.id, uploadId },
				}),
			),
		);
		assert.deepEqual(await photo(bare.id), before);
	});

	test(`INV-people: PERS.07.${code} ${name} cannot remove an existing photo`, async () => {
		await noControls(pictured, remove);
		const original = { personId: pictured.id, versionId };
		assert.deepEqual(await photo(pictured.id), { status: "available", ...original });
		refused(
			await tx((t) =>
				personFields.removePersonPhoto(t, target, {
					requestKey: randomUUID(),
					expectedRevision: saved.personRevision,
					input: { personId: pictured.id },
				}),
			),
		);
		assert.deepEqual(await photo(pictured.id), { status: "available", ...original });
		assert.deepEqual(Buffer.from(ok(await readPersonPhoto(db, storage, context, original)).bytes), png);
	});
}
