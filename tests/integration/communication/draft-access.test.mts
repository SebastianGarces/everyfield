import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after } from "node:test";
import { messagesAccess } from "../../../apps/web/src/features/communication/access.ts";
import { blankForm, draftPayload, formFrom } from "../../../apps/web/src/features/communication/composeModel.ts";
import { messagesLock } from "../../../apps/web/src/features/shell/messages-lock.ts";
import { sql } from "../../../packages/db/src/query.ts";
import { readViewer } from "../../../packages/domain/src/access/session.ts";
import { communicationWriter } from "../../../packages/domain/src/communication/index.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { peopleViewer } from "../../../packages/domain/src/people/index.ts";
import { fixture, ok, refused, type Actor } from "../../support/fixture.mts";
import { person } from "../access/support.mts";
import { readAs, writeAs } from "./communication-support.mts";

const f = await fixture({ prefix: "draftaccess" });
after(() => f.close());
const { admin, tenant, actors } = f;
const db = f.pools.runtime;

const lead = await f.actor(tenant, "member");
const recipient = await person(admin, tenant, lead.id);
await admin.execute(sql`UPDATE person SET email='lead@example.test' WHERE id=${recipient}`);
await admin.execute(sql`INSERT INTO team(plant_id,name,state,sort_order,leader_person_id,leader_source)
	VALUES(${tenant.id},'Welcome','active',1,${recipient},'explicit')`);

const org = await f.organization();
const director = await f.actor(org, "member");
await admin.execute(sql`INSERT INTO development_program(id,organization_id,kind,name,director_seat_id,revision)
	SELECT ${randomUUID()},${org.id},'residency','Training',id,1 FROM seat WHERE account_id=${director.id}`);
const discovery = await f.actor(null);
await admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${discovery.id})`);
const resident = await f.actor(null);
const record = await person(admin, org, resident.id);
const invite = randomUUID();
const affiliation = randomUUID();
await admin.execute(sql`INSERT INTO invitation(id,tenant_id,purpose,recipient_email,token_hash,state,created_at,accepted_account_id,resident_person_id)
	VALUES(${invite},${org.id},'residency_link',${resident.email},${randomUUID()},'accepted',now(),${resident.id},${record})`);
await admin.execute(sql`INSERT INTO affiliation(id,account_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
	VALUES(${affiliation},${resident.id},${org.id},now(),false,false,false,false,false,false,false)`);
await admin.execute(sql`INSERT INTO residency_link(id,organization_id,person_id,account_id,affiliation_id,invitation_id,accepted_at,consent_revision,share_foundations,share_milestones,revision)
	VALUES(${randomUUID()},${org.id},${record},${resident.id},${affiliation},${invite},now(),1,true,false,1)`);
const triager = await f.actor(null);
await admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);
const signedOut = await f.actor(null);
await admin.execute(sql`DELETE FROM auth_session WHERE id=${signedOut.session}`);

async function openMessages(who: Actor) {
	const session = await readViewer(db, who.session);
	if (session) assert.ok(session.authority);
	const lock = messagesLock(session?.authority?.actor.context.kind === "account" && session.discovery);
	if (lock) return lock;
	return messagesAccess({
		signedOut: !session,
		viewer: session?.authority ? peopleViewer(session.authority, session.person) : null,
		ok: true,
	});
}

const original = { subject: "Welcome", text: "Meet us on Sunday." };
const changed = { subject: "New time", text: "Meet us at noon." };
const audience = { groups: [], teamIds: [], personIds: [recipient] };
type Saved = { communicationId: string; revision: string };

function draftRequest(draft?: Saved) {
	const input = draftPayload({
		...blankForm(),
		audience,
		...(draft ? changed : original),
		communicationId: draft?.communicationId ?? null,
	});
	return { requestKey: randomUUID(), expectedRevision: draft?.revision, input };
}

function attemptTargetSave(who: Actor, draft?: Saved) {
	return gatedTransaction(db, (tx) =>
		communicationWriter.saveDraft(tx, { session: who.session, selected: target }, draftRequest(draft)),
	);
}

const owner = await openMessages(actors.owner);
assert.equal(owner.kind, "open");
const { authority, selected: target } = owner.viewer;
assert.equal(target.id, tenant.id);
const existing = ok(await writeAs(db, authority, "saveDraft", draftRequest()));
const drafts = async () => ok(await readAs(db, authority, "listDrafts")).drafts;
const reopen = async () => ok(await readAs(db, authority, "getDraft", { id: existing.communicationId }));

for (const [suffix, name, who, gate] of [
	["ML", "Member leading a team", lead, "member"],
	["MB", "Member", actors.member, "member"],
	["OD", "organization director", await f.actor(await f.organization("sending_network"), "admin"), "noPlant"],
	["OM", "organization staff member", await f.actor(org, "member"), "noPlant"],
	["RD", "residency director", director, "noPlant"],
	["DS", "Discovery planter", discovery, "discovery"],
	["RS", "linked resident", resident, "noPlant"],
	["XT", "another plant's Owner", await f.actor(await f.plant({ name: "Other Church" })), "open"],
	["SO", "signed-out visitor", signedOut, "signIn"],
	["TR", "feedback triager", triager, "noPlant"],
] as const) {
	async function checkAccess() {
		const access = await openMessages(who);
		assert.equal(access.kind, gate);
		if (access.kind === "discovery") assert.equal(access.title, "Messages opens when you start your church");
		if (access.kind === "member") assert.equal(access.title, "Your seat can't see Messages");
		if (access.kind === "noPlant") assert.equal(access.title, "Messages are not part of your seat");
		if (access.kind === "open") {
			const other = access.viewer.authority;
			assert.equal(ok(await readAs(db, other, "readChurchName")).churchName, "Other Church");
			assert.deepEqual(ok(await readAs(db, other, "listDrafts")).drafts, []);
			refused(await readAs(db, other, "getDraft", { id: existing.communicationId }), "not_found");
		}
	}
	const code = gate === "member" ? "access_denied" : "unavailable";
	test(`INV-messages: MSG.01.${suffix} ${name} cannot create a draft`, async () => {
		const before = await drafts();
		await checkAccess();
		refused(await attemptTargetSave(who), code);
		assert.deepEqual(await drafts(), before);
	});
	test(`INV-messages: MSG.03.${suffix} ${name} cannot edit a draft`, async () => {
		const before = await reopen();
		await checkAccess();
		refused(await attemptTargetSave(who, before), code);
		assert.deepEqual(await reopen(), before);
	});
}

for (const [name, who] of [
	["Owner", actors.owner],
	["Admin", actors.admin],
] as const) {
	test(`INV-messages: ${name} writes, reopens, edits and reopens the same draft`, async () => {
		const access = await openMessages(who);
		assert.equal(access.kind, "open");
		assert.equal(access.viewer.selected.id, target.id);
		const editor = access.viewer.authority;
		const { communicationId } = ok(await writeAs(db, editor, "saveDraft", draftRequest()));
		async function checkForm(expected: typeof original, revision: string) {
			const draft = ok(await readAs(db, editor, "getDraft", { id: communicationId }));
			assert.equal(draft.state, "draft");
			const form = formFrom({ ...draft, state: draft.state }, []);
			assert.deepEqual({ subject: form.subject, text: form.text }, expected);
			assert.deepEqual(form.audience, audience);
			assert.equal(form.communicationId, communicationId);
			assert.equal(form.revision, revision);
			return draft;
		}
		const draft = await checkForm(original, "1");
		ok(await writeAs(db, editor, "saveDraft", draftRequest(draft)));
		await checkForm(changed, "2");
	});
}
