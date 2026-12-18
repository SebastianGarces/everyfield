import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import { owner, accountId } from "../../../packages/contracts/src/common/index.ts";
import type { SettingsReply } from "../../../packages/contracts/src/settings/server.ts";
import { createOnboardingProducer } from "../../../packages/domain/src/onboarding/index.ts";
import { createOrganizationAdapter } from "../../../packages/domain/src/organizations/index.ts";
import { enqueueJob } from "../../../packages/domain/src/jobs/queue.ts";
import {
	sectionOperations,
	timezoneOperations,
	type SettingsEffects,
} from "../../../packages/domain/src/settings/index.ts";
import { errorText, offeredSections, sectionRequest } from "../../../apps/web/src/features/settings/model.ts";
import { ok, refusedWith, type Actor } from "../../support/fixture.mts";
import { sendingWorld } from "../organizations/sending-world.mts";

const { refusedProfile } = await import("./plant-render.mts");
const w = await sendingWorld("plantaccess");
const { appCookie, appModule, closeAppPools, html, inRequest, useApp } =
	await import("../target/wp-056/security-web.mts");
useApp(w.logins.runtime.url.href);
after(async () => {
	await closeAppPools();
	await w.close();
});
const { getViewer } = await import("../../../apps/web/src/server/request-context.ts");
const { readSection, settingsViewerOf } = await import("../../../apps/web/src/features/settings/server.ts");
type SearchPage = (props: { searchParams: Promise<Record<string, string>> }) => Promise<Parameters<typeof html>[0]>;
const { OnboardingPage } = await appModule<{ OnboardingPage: SearchPage }>("features/onboarding/routes.tsx");
const { HomePage } = await appModule<{ HomePage: SearchPage }>("features/identity/routes.tsx");
const { SettingsSectionPage } = await appModule<{
	SettingsSectionPage(props: { params: Promise<{ section: string }> }): Promise<unknown>;
}>("features/settings/dialog-routes.tsx");
const { admin, db, tenant: plant, actors } = w;
const other = await w.plant({ name: "South Church", onboarding_completed_at: sql`clock_timestamp()` });
await admin.execute(
	sql`UPDATE plant SET name='North Church', onboarding_completed_at=clock_timestamp() WHERE id=${plant.id}`,
);
const XT = await w.actor(other);
const ML = await w.actor(plant, "member");
const leader = randomUUID();
await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
commitment_state,pipeline_position,state,created_at,linked_account_id) VALUES(${leader},${plant.id},${plant.id},'Team Lead',
'other','leader','adult','unknown','2','live',clock_timestamp(),${ML.id})`);
await admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
VALUES(${randomUUID()},${plant.id},'Worship','active',3,${leader},'explicit')`);
const { O, B, D: RD, R: RS, A, seats } = await w.scene("owner");
await w.residency(A, seats.D, RD);
await w.link(O, await w.place(A, "Casey Lee", { stage: "resident", email: RS.email }), RS);
const DS = await w.actor(null);
for (const a of [DS, RS])
	await admin.execute(sql`INSERT INTO discovery(id,account_id,revision,lead_answer,journey_answer,launch_answer)
VALUES(${randomUUID()},${a.id},3,'yes','discerning','no_date')`);
const TR = await w.actor(null);
await admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${TR.id},'feedback_triage')`);
await admin.execute(sql`INSERT INTO affiliation(plant_id,organization_id,accepted_at,share_people,share_meetings,
share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
VALUES(${plant.id},${B.id},clock_timestamp(),true,true,true,true,true,true,true)`);
const OD = await w.actor(B, "owner"),
	OM = await w.actor(B, "member");
const managers = [
	["OW", "Owner", actors.owner],
	["AD", "Admin", actors.admin],
] as const;
const observers = [
	["ML", "Member leading a team", ML],
	["MB", "Member", actors.member],
	["OD", "organization director", OD],
	["OM", "organization staff Member", OM],
] as const;
const residencyDirector = ["RD", "residency director", RD] as const;
const foreign = ["XT", "other plant Owner", XT] as const;
const outsiders = [
	residencyDirector,
	foreign,
	["DS", "Discovery planter", DS],
	["RS", "linked resident", RS],
	["TR", "feedback triager", TR],
	["SO", "signed-out visitor", null],
] as const;
const command = (input: object, expectedRevision: string) => ({ input, expectedRevision, requestKey: randomUUID() });
const onboarding = createOnboardingProducer({
	relationships: async () => assert.fail(),
	enqueue: async () => assert.fail(),
});
const cookies = new Map<Actor, string>();
for (const [, , actor] of [...managers, ...observers, ...outsiders]) {
	if (actor) cookies.set(actor, await appCookie(admin, actor.session));
}
await admin.execute(
	sql`UPDATE auth_session SET expires_at=greatest(expires_at, pg_catalog.clock_timestamp()+interval '30 days')`,
);
function requestAs<T>(actor: Actor | null, run: () => Promise<T>) {
	if (!actor) return inRequest({}, run);
	const cookie = cookies.get(actor);
	assert.ok(cookie);
	return inRequest({ cookie }, run);
}
const signedOut = await requestAs(null, getViewer);
assert.equal(signedOut.status, "unauthenticated");
const visitor = await w.actor(null);
await admin.execute(sql`DELETE FROM auth_session WHERE id=${visitor.session}`);
async function viewerFor(a: Actor) {
	const viewer = await requestAs(a === visitor ? null : a, getViewer);
	assert.equal(viewer.status, a === visitor ? "unauthenticated" : "active");
	return settingsViewerOf(viewer);
}
const openProfile = await viewerFor(actors.owner);
assert.ok(openProfile && openProfile.context === "plant");
for (const [id, label, a] of [...managers, ...observers, residencyDirector, foreign]) {
	test(`INV-tenancy: PLNT.01.${id} ${label} keeps the original seat and home without creating a plant`, async () => {
		const plants = () => w.rows(sql`SELECT id FROM plant ORDER BY id`);
		const before = await plants();
		const onboardingPage = () => OnboardingPage({ searchParams: Promise.resolve({ start: "church" }) });
		if (a.selected.kind === "organization") {
			await assert.rejects(requestAs(a, onboardingPage), { digest: "NEXT_REDIRECT;replace;/network;307;" });
		} else {
			const page = await requestAs(a, onboardingPage);
			assert.match(await html(page, "/onboarding"), /<a href="\/home"[^>]*>Go to your church<\/a>/);
			await assert.rejects(
				requestAs(a, () => HomePage({ searchParams: Promise.resolve({}) })),
				{
					digest: "NEXT_REDIRECT;replace;/overview;307;",
				},
			);
		}
		const result = await w.tx((tx) =>
			onboarding.createPlant(
				tx,
				{ session: a.session, selected: { kind: "account", id: accountId.parse(a.id) } },
				command({ name: "New Church", timeZone: "America/Chicago", confirmed: true }, "1"),
			),
		);
		refusedWith({ details: {} })(result, "active_seat_conflict");
		assert.deepEqual(await plants(), before);
		const authority = await w.authority(a);
		assert.deepEqual(authority.actor.context.owner, a.selected);
	});
}

const effects: SettingsEffects = {
	replan: (tx, i) =>
		enqueueJob(tx, {
			tenant: i.owner.id,
			kind: "digest",
			subject: i.owner.id,
			key: `settings/${i.kind}/${i.operationId}/${i.revision}`,
			revision: i.revision,
			eligibleAt: new Date().toISOString(),
		}),
};
const organizationEffects = { invitation: async () => assert.fail(), invalidate: () => assert.fail() };
const sections = sectionOperations({
	effects,
	organizationEffects,
	organizations: createOrganizationAdapter(organizationEffects, {
		candidates: () => sql`SELECT NULL::uuid WHERE false`,
	}),
});
const zones = timezoneOperations(effects);
const request = { section: "plant", plant };
async function profile(a: Actor, target = plant) {
	const value = ok(await sections.getOwnSection(db, await w.authority(a), { section: "plant", plant: target }));
	assert.equal(value.section, "plant");
	return value;
}
for (const [id, label, a] of outsiders) {
	test(`INV-privacy: PLNT.02.${id} ${label} request from an open target profile displays a refusal without details`, async () => {
		const open = requestAs(a, () => SettingsSectionPage({ params: Promise.resolve({ section: "church" }) }));
		if (a) await open;
		else await assert.rejects(open, { digest: "NEXT_REDIRECT;replace;/signin?returnTo=%2Fsettings%2Fchurch;307;" });
		const current = await viewerFor(a ?? visitor);
		if (a === XT) {
			assert.ok(current);
			assert.deepEqual(sectionRequest(current, "church"), { section: "plant", plant: other });
			assert.equal((await profile(XT, other)).values.profile.name, "South Church");
		} else if (current) assert.equal(sectionRequest(current, "church"), null);
		else assert.equal(a, null);
		const result = a
			? await sections.getOwnSection(db, await w.authority(a), request)
			: await readSection(signedOut, request);
		assert.equal(result.status, "refused");
		refusedWith({ details: {} })(result, a ? "unavailable" : "access_denied");
		assert.ok(!("value" in result));
		assert.doesNotMatch(JSON.stringify(result), /North Church|America\/Chicago/);
		const text = await refusedProfile(openProfile, async (input) => {
			assert.deepEqual(input, request);
			return result;
		});
		assert.match(text, a ? /This is not available right now/ : /You no longer have access/);
		assert.doesNotMatch(text, /North Church|America\/Chicago/);
	});
}
const context = (a: Actor) => ({ session: a.session, selected: owner.parse(plant) });
const rename = (a: Actor, name: string, revision: string) =>
	w.tx((tx) => sections.updatePlantProfile(tx, context(a), command({ plant, patch: { name } }, revision)));
const preview = (a: Actor, timeZone: string) =>
	w.tx((tx) => zones.previewPlantTimezone(tx, context(a), { plant, timeZone }));
const changeZone = (a: Actor, timeZone: string, previewId: string, revision: string) =>
	w.tx((tx) => zones.setPlantTimezone(tx, context(a), command({ plant, timeZone, previewId }, revision)));
function deny(reply: SettingsReply<unknown>) {
	assert.equal(reply.status, "refused");
	refusedWith({ details: {} })(reply);
	assert.equal(errorText(reply.error), "This is not available right now.");
}
for (const [id, label, actor] of [...observers, ...outsiders]) {
	test(`INV-tenancy: PLNT.03.${id} ${label} cannot change profile or time zone`, async () => {
		const a = actor ?? visitor;
		const before = await profile(actors.owner);
		const viewer = await viewerFor(a);
		if (viewer && offeredSections(viewer, []).includes("church"))
			assert.notDeepEqual(sectionRequest(viewer, "church"), request);
		deny(await rename(a, "Changed", before.revision));
		assert.deepEqual(await profile(actors.owner), before);
		const zone = "America/New_York";
		deny(await preview(a, zone));
		const p = ok(await preview(actors.owner, zone));
		deny(await changeZone(a, zone, p.previewId, before.revision));
		assert.deepEqual(await profile(actors.owner), before);
	});
}
for (const [id, label, a] of managers) {
	test(`INV-tenancy: ${label} saves and rereads the profile and time zone`, async () => {
		const name = label + " Church",
			zone = id === "OW" ? "America/New_York" : "America/Denver";
		const before = await profile(a);
		ok(await rename(a, name, before.revision));
		const saved = await profile(a);
		assert.equal(saved.values.profile.name, name);
		const p = ok(await preview(a, zone));
		assert.equal(ok(await changeZone(a, zone, p.previewId, saved.revision)).status, "changed");
		const current = await profile(a);
		assert.equal(current.values.profile.name, name);
		assert.equal(current.values.timeZone, zone);
	});
}
