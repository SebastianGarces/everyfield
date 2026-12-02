import "../platform/setup.mts";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import { organizationStepKey, UP_NEXT_WEEKLY, type ListedStep } from "../../../packages/contracts/src/tasks/index.ts";
import type { OriginalArticle } from "../../../packages/contracts/src/wiki/index.ts";
import { setSharingRequest } from "../../../packages/contracts/src/organizations/index.ts";
import { createOrganizationAdapter } from "../../../packages/domain/src/organizations/index.ts";
import { supersedeDigests } from "../../../packages/domain/src/jobs/digest.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { RequestActor } from "../../../packages/domain/src/access/index.ts";
import {
	createTaskWriter,
	createTemplateReader,
	createUpNextReader,
	releaseUpNext,
	withTaskWrite,
} from "../../../packages/domain/src/tasks/index.ts";
import { stepsOfPhase } from "../../../packages/domain/src/tasks/upnext.ts";
import type { Actor } from "../../support/fixture.mts";
import { ok } from "../../support/fixture.mts";
import { wikiWorld } from "./case-world.mts";

type World = Awaited<ReturnType<typeof wikiWorld>>;
let w: World;
let section: string;
const templates = createTemplateReader();
const upNext = createUpNextReader({ criteria: async () => ({}) });
const tasks = createTaskWriter({ reminders: async () => {} });
const organizations = createOrganizationAdapter(
	{
		invitation: async () => {
			throw Error("No invitation in these cases");
		},
		invalidate: (_tx: unknown, v: { sourceId: string }) => supersedeDigests(v.sourceId),
	},
	{ candidates: () => sql`SELECT NULL::uuid WHERE false` },
);

before(async () => {
	w = await wikiWorld("orgnew");
	section = (
		await w.one<{ id: string }>(sql`SELECT id FROM reference_item WHERE kind='section' AND canonical_key='section-1'`)
	).id;
});
after(() => w?.close());

const OWN_PHASE = 4;
type Org = World["N1"];
async function organization(kind: "sending_church" | "sending_network", name: string) {
	const o = await w.f.organization(kind, { name, timezone: "America/Chicago" });
	return {
		...o,
		editor: await w.f.actor(o, "admin"),
		owner: await w.f.actor(o, "owner"),
		member: await w.f.actor(o, "member"),
	};
}
const fields = (over: Partial<OriginalArticle> = {}): OriginalArticle => ({
	title: "Planting with a coach",
	phase: OWN_PHASE,
	sectionId: section,
	excerpt: "How our network pairs every planter with a coach",
	...over,
});
const step = (org: { id: string }, suffix: string, title: string): ListedStep => ({
	key: organizationStepKey(org.id, suffix),
	title,
	description: "",
	reason: "A coach has seen many first years",
	subtasks: [],
});
async function write(
	org: { id: string },
	who: Actor,
	mode: "add" | "edit" | "publish",
	input: { articleId: string; article?: OriginalArticle; body?: string; steps?: ListedStep[] },
	expected: string,
) {
	const run =
		mode === "publish"
			? w.api.publishOrganizationArticle
			: mode === "edit"
				? w.api.editOrganizationArticle
				: w.api.addOrganizationArticle;
	return run(
		w.db,
		await w.actor(who),
		w.cmd(
			{
				organizationId: org.id,
				body: "Every planter in our network meets a coach every week.",
				steps: [],
				article: fields(),
				...input,
			},
			expected,
		),
	);
}
const own = async (who: Actor, slug?: string) =>
	w.api.listOrganizationArticles(w.db, await w.actor(who), slug ? { slug } : {});
const nav = async (who: Actor) =>
	ok(await w.api.navigation(w.db, await w.actor(who), {})).groups.flatMap((g) => g.articles);
const found = async (who: Actor, query: string) => {
	const reply = ok(await w.api.search(w.db, await w.actor(who), { query }, null));
	return reply.status === "results" ? reply.results.map((r) => r.articleId) : [];
};
const stepsFor = async (who: Actor, articleId: string, organizationId: string) =>
	ok(
		await templates.readArticleSteps(w.db, await w.actor(who), {
			articleId,
			source: { kind: "organization", organizationId },
		}),
	);
async function plant(affiliations: { org: { id: string }; share: boolean; invited?: boolean }[], phase = OWN_PHASE) {
	const P = await w.f.plant({ name: "Riverside", timezone: "America/Chicago", phase });
	const links = new Map<string, string>();
	for (const { org, share, invited } of affiliations) {
		const invitation = invited ? randomUUID() : null;
		if (invitation)
			await w.admin
				.execute(sql`INSERT INTO invitation(id,tenant_id,purpose,recipient_email,token_hash,state,created_at,revision)
				VALUES(${invitation},${org.id},'plant_network',${`${invitation}@example.test`},${randomUUID()},'accepted',clock_timestamp(),1)`);
		const id = randomUUID();
		await w.admin
			.execute(sql`INSERT INTO affiliation(id,plant_id,organization_id,accepted_at,invitation_id,share_people,share_meetings,
			share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
			VALUES(${id},${P.id},${org.id},clock_timestamp()-interval '10 minutes',${invitation},true,false,true,false,${share},false,false)`);
		links.set(org.id, id);
	}
	return {
		P,
		A: await w.f.actor(P, "owner"),
		admin: await w.f.actor(P, "admin"),
		member: await w.f.actor(P, "member"),
		link: (org: { id: string }) => links.get(org.id)!,
	};
}
const revisions = async (org: { id: string }) =>
	(await w.one(sql`SELECT count(*)::int AS n FROM article_revision WHERE tenant_id=${org.id}`)).n;

test("an Owner or Admin writes, saves and reopens a draft of a brand-new article that no church plant can find", async () => {
	const org = await organization("sending_network", "Harvest Network");
	const reader = await plant([{ org, share: true }]);
	const articleId = randomUUID();
	const tasks1 = [step(org, "a1b2c3d4", "Book a first call with your coach")];

	const saved = ok(await write(org, org.editor, "add", { articleId, steps: tasks1 }, "0"));
	assert.equal(saved.errorCode, null);
	assert.equal(saved.state, "draft");
	assert.equal(saved.publishedRevision, null);

	const listed = ok(await own(org.owner));
	assert.equal(listed.canWrite, true);
	const row = listed.articles.find((a) => a.articleId === articleId)!;
	assert.deepEqual(
		{ ...row, slug: undefined },
		{
			articleId,
			slug: undefined,
			title: "Planting with a coach",
			phase: OWN_PHASE,
			state: "draft",
			original: true,
		},
	);
	assert.match(row.slug, new RegExp(`^section-1/planting-with-a-coach-${articleId.slice(0, 8)}$`));
	assert.ok(listed.sections.some((s) => s.id === section && s.key === "section-1"));
	const reopened = ok(await own(org.owner, row.slug)).editing!;
	assert.deepEqual(
		{ ...reopened, revision: reopened.revision },
		{
			articleId,
			slug: row.slug,
			title: "Planting with a coach",
			phase: OWN_PHASE,
			sectionId: section,
			excerpt: "How our network pairs every planter with a coach",
			body: "Every planter in our network meets a coach every week.",
			steps: tasks1,
			revision: "1",
			state: "draft",
		},
	);

	const kept = ok(
		await write(org, org.owner, "edit", { articleId, article: fields({ title: "Coaching every planter" }) }, "1"),
	);
	assert.equal(kept.state, "draft");
	assert.equal(ok(await own(org.owner, row.slug)).editing?.title, "Coaching every planter");
	assert.equal(ok(await own(org.owner, row.slug)).editing?.slug, row.slug, "the address stays the same");

	for (const who of [reader.A, reader.member, org.member]) {
		assert.equal((await w.view(who, articleId)).article, null);
		assert.equal(
			(await nav(who)).some((a) => a.articleId === articleId),
			false,
		);
		assert.deepEqual(await found(who, "coaching"), []);
	}
	assert.equal(await stepsFor(reader.A, articleId, org.id), null);
	assert.equal(
		ok(await own(org.member)).articles.some((a) => a.articleId === articleId),
		false,
		"a Member sees no draft",
	);
	assert.equal(ok(await own(org.member)).canWrite, false);
	assert.equal(ok(await own(org.member, row.slug)).editing, null);
});

test("a Member, a church plant account and a Discovery account cannot create, save or publish an organization article", async () => {
	const org = await organization("sending_church", "Grace Church");
	const reader = await plant([{ org, share: true }]);
	const discovery = await w.f.actor(null);
	const articleId = randomUUID();
	const before = await revisions(org);
	for (const who of [org.member, reader.A, discovery])
		for (const mode of ["add", "publish"] as const) {
			const reply = await write(org, who, mode, { articleId }, "0");
			assert.ok(
				(reply.status === "ok" && reply.value.errorCode === "editorial_access_denied") || reply.status === "refused",
				`${mode} must be refused`,
			);
		}
	ok(await write(org, org.editor, "add", { articleId }, "0"));
	for (const who of [org.member, reader.A, discovery]) {
		const reply = await write(org, who, "edit", { articleId }, "1");
		assert.ok(reply.status === "refused" || reply.value.errorCode === "editorial_access_denied");
	}
	assert.equal(await revisions(org), before + 1, "only the Admin's draft was written");
	for (const who of [reader.A, discovery]) assert.equal((await own(who)).status, "refused");
	const other = await organization("sending_church", "Other Church");
	const foreign = await write(other, other.editor, "add", { articleId }, "0");
	assert.equal(foreign.status, "refused", "another organization cannot take this article");
});

test("publish refuses a missing title, phase or body and accepts an article with no suggested tasks", async () => {
	const org = await organization("sending_network", "Valley Network");
	const articleId = randomUUID();
	const before = await revisions(org);
	for (const input of [{ article: fields({ title: "  " }) }, { article: fields({ phase: null }) }, { body: "   " }]) {
		const reply = await write(org, org.editor, "publish", { articleId, ...input }, "0");
		assert.deepEqual(reply.status === "refused" ? reply.error.code : reply, "invalid_input");
	}
	assert.equal(await revisions(org), before);
	const draft = ok(await write(org, org.editor, "add", { articleId, article: fields({ phase: null }), body: "" }, "0"));
	assert.equal(draft.state, "draft", "a draft may still miss its phase and body");
	const published = ok(await write(org, org.editor, "publish", { articleId, steps: [] }, "1"));
	assert.equal(published.state, "published");
	assert.equal(published.publishedRevision, 2);
});

test("a sharing church plant reads the published article under the organization's Source with its tasks, and an edit republishes", async () => {
	const org = await organization("sending_network", "Harvest Fields Network");
	const reader = await plant([{ org, share: true }]);
	const hidden = await plant([{ org, share: false }]);
	const stranger = await plant([]);
	const articleId = randomUUID();
	const first = [step(org, "c0ffee01", "Book a first call with your coach")];
	ok(await write(org, org.editor, "publish", { articleId, steps: first }, "0"));

	for (const who of [reader.A, reader.member]) {
		const shown = (await w.view(who, articleId)).article!;
		assert.equal(shown.title, "Planting with a coach");
		assert.equal(shown.sourceId, org.id);
		assert.equal(shown.sourceKind, "network");
		assert.equal(shown.originalBy, "Harvest Fields Network");
		assert.equal(shown.excerpt, "How our network pairs every planter with a coach");
		assert.equal(shown.sectionKey, "section-1");
		assert.equal(shown.phase, OWN_PHASE);
		assert.equal(shown.body, "Every planter in our network meets a coach every week.");
		const listed = (await nav(who)).find((a) => a.articleId === articleId);
		assert.equal(listed?.originalBy, "Harvest Fields Network");
		assert.deepEqual(await found(who, "coach"), [articleId]);
		assert.deepEqual(await stepsFor(who, articleId, org.id), {
			source: { kind: "organization", organizationId: org.id, name: "Harvest Fields Network" },
			steps: [{ key: first[0]!.key, title: first[0]!.title, reason: first[0]!.reason, subtasks: [] }],
		});
	}
	const everyfieldOnly = ok(
		await w.api.getArticle(w.db, await w.actor(reader.A), { articleId, source: { kind: "global" } }),
	);
	assert.equal(everyfieldOnly.article, null, "Everyfield's Source has no copy of it");

	for (const who of [hidden.A, hidden.member, stranger.A]) {
		assert.equal((await w.view(who, articleId)).article, null);
		assert.equal(
			ok(
				await w.api.getArticle(w.db, await w.actor(who), {
					articleId,
					source: { kind: "organization", organizationId: org.id },
				}),
			).article,
			null,
		);
		assert.equal(
			(await nav(who)).some((a) => a.articleId === articleId),
			false,
		);
		assert.deepEqual(await found(who, "coach"), []);
		assert.equal(await stepsFor(who, articleId, org.id), null);
	}

	const slug = ok(await own(org.editor)).articles.find((a) => a.articleId === articleId)!.slug;
	const second = [step(org, "c0ffee01", "Meet your coach in the first month")];
	ok(
		await write(
			org,
			org.owner,
			"publish",
			{
				articleId,
				article: fields({ title: "Coaching in the first year" }),
				body: "Meet your coach every other week.",
				steps: second,
			},
			"1",
		),
	);
	const updated = (await w.view(reader.A, articleId)).article!;
	assert.equal(updated.title, "Coaching in the first year");
	assert.equal(updated.body, "Meet your coach every other week.");
	assert.equal(updated.slug, slug);
	assert.equal((await stepsFor(reader.A, articleId, org.id))?.steps[0]?.title, "Meet your coach in the first month");
	assert.equal((await w.view(hidden.A, articleId)).article, null);
});

test("the article's steps reach Up next only for sharing plants in its phase, under the same weekly limit", async () => {
	const org = await organization("sending_church", "Cornerstone Church");
	const articleId = randomUUID();
	const steps = [step(org, "dd000001", "Meet your coach"), step(org, "dd000002", "Pick a weekly coaching slot")];
	ok(await write(org, org.editor, "publish", { articleId, steps }, "0"));

	const settle = async (c: Awaited<ReturnType<typeof plant>>, phase: number, recent: number) => {
		const everyfield = stepsOfPhase(phase).map((s) => s.key);
		await w.admin
			.execute(sql`INSERT INTO up_next_step(plant_id,step_key,phase,cause,release_number,after_move,released_at,
			answer,answered_at,answered_phase)
			SELECT ${c.P.id}::uuid,k,${phase},'phase',0,false,clock_timestamp()-interval '30 days','declined',
			clock_timestamp()-interval '30 days',${phase}
			FROM unnest(${sql.param(everyfield)}::text[]) k ON CONFLICT DO NOTHING`);
		const filler = stepsOfPhase(phase === 0 ? 1 : 0)
			.map((s) => s.key)
			.slice(0, recent);
		await w.admin
			.execute(sql`INSERT INTO up_next_step(plant_id,step_key,phase,cause,release_number,after_move,released_at,
			answer,answered_at,answered_phase)
			SELECT ${c.P.id}::uuid,k,${phase},'phase',0,false,clock_timestamp()-interval '1 day','declined',
			clock_timestamp()-interval '1 day',${phase}
			FROM unnest(${sql.param(filler)}::text[]) k ON CONFLICT DO NOTHING`);
		await w.db.transaction((tx) => releaseUpNext(tx, c.P.id));
		return ok(await upNext.readUpNext(w.db, await w.actor(c.A))).steps.map((s) => ({
			key: s.key,
			source: s.article?.source.kind === "organization" ? s.article.source.name : null,
		}));
	};

	const inPhase = await plant([{ org, share: true }]);
	assert.deepEqual(await settle(inPhase, OWN_PHASE, UP_NEXT_WEEKLY - 1), [
		{ key: steps[0]!.key, source: "Cornerstone Church" },
	]);
	const otherPhase = await plant([{ org, share: true }], 2);
	assert.deepEqual(await settle(otherPhase, 2, 0), []);
	const notSharing = await plant([{ org, share: false }]);
	assert.deepEqual(await settle(notSharing, OWN_PHASE, 0), []);

	const roomy = await plant([{ org, share: true }]);
	assert.deepEqual(await settle(roomy, OWN_PHASE, 0), [
		{ key: steps[0]!.key, source: "Cornerstone Church" },
		{ key: steps[1]!.key, source: "Cornerstone Church" },
	]);
	const answer = async (stepKey: string, choice: "add" | "later" | "declined") =>
		withTaskWrite(w.db, await w.actor(roomy.A), (tx, ctx) =>
			tasks.answerUpNext(tx, ctx, { requestKey: randomUUID(), input: { stepKey, answer: choice } }),
		);
	const added = ok(await answer(steps[0]!.key, "add"));
	assert.equal(added.task?.title, "Meet your coach");
	const stored = await w.one<{ step_organization_id: string | null }>(
		sql`SELECT step_organization_id FROM task WHERE plant_id=${roomy.P.id} AND step_key=${steps[0]!.key}`,
	);
	assert.equal(stored.step_organization_id, org.id);
	ok(await answer(steps[1]!.key, "later"));
	assert.deepEqual(ok(await upNext.readUpNext(w.db, await w.actor(roomy.A))).steps, []);
});

async function setWiki(who: Actor, c: Awaited<ReturnType<typeof plant>>, org: Org, revision: string, consent: string) {
	const actor = await w.actor(who);
	return gatedTransaction(w.db, async (tx) => {
		assert.ok(await RequestActor.claimWrite(tx, who.session, actor.actor.context.owner));
		return organizations["privacy.setSharing"](
			tx,
			who.session,
			actor.actor.context.owner,
			setSharingRequest.parse({
				requestKey: randomUUID(),
				expectedRevision: revision,
				input: {
					plant: { kind: "plant", id: c.P.id },
					organization: { kind: "organization", id: org.id, organizationKind: org.organizationKind },
					relationshipId: c.link(org),
					expectedConsentRevision: consent,
					category: "wiki",
					enabled: true,
				},
			}),
		);
	});
}
const promptsOf = async (who: Actor) => ok(await w.api.readSharingPrompts(w.db, await w.actor(who))).prompts;
const dismiss = async (who: Actor, org: { id: string }) =>
	w.api.dismissSharingPrompt(w.db, await w.actor(who), { organizationId: org.id });

test("an invited church plant with Wiki sharing off sees the prompt until it dismisses it or turns sharing on", async () => {
	const org = await organization("sending_network", "Summit Network");
	const empty = await organization("sending_church", "Quiet Church");
	const c = await plant([
		{ org, share: false, invited: true },
		{ org: empty, share: false, invited: true },
	]);
	assert.deepEqual(await promptsOf(c.A), [], "no prompt while the organization has nothing of its own");
	const articleId = randomUUID();
	ok(await write(org, org.editor, "add", { articleId }, "0"));
	assert.deepEqual(await promptsOf(c.A), [], "a draft is not something of its own yet");
	ok(await write(org, org.editor, "publish", { articleId }, "1"));

	const expected = {
		organizationId: org.id,
		organizationKind: "sending_network",
		name: "Summit Network",
		relationshipId: c.link(org),
		revision: "1",
		consentRevision: "1",
	};
	assert.deepEqual(await promptsOf(c.A), [expected]);
	assert.deepEqual(await promptsOf(c.admin), [expected]);
	assert.deepEqual(await promptsOf(c.member), [], "a Member gets no prompt");

	assert.deepEqual(ok(await dismiss(c.A, org)), { outcome: "changed" });
	assert.deepEqual(ok(await dismiss(c.A, org)), { outcome: "noop" });
	assert.deepEqual(await promptsOf(c.A), [], "the dismissal holds for that person");
	assert.deepEqual(await promptsOf(c.admin), [expected], "a co-Admin still sees it");
	assert.equal((await dismiss(c.member, org)).status, "refused");
	const flags = sql`SELECT share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings
		FROM affiliation WHERE id=${c.link(org)}`;
	const before = await w.one<Record<string, boolean>>(flags);
	assert.equal(before.share_wiki, false, "nothing changes until they turn it on");
	assert.equal((await w.view(c.admin, articleId)).article, null);

	assert.deepEqual(await setWiki(c.admin, c, org, "1", "1"), { status: "committed" });
	assert.deepEqual(await w.one(flags), { ...before, share_wiki: true }, "only Wiki sharing changes");
	assert.deepEqual(await promptsOf(c.admin), []);
	assert.equal((await w.view(c.admin, articleId)).article?.originalBy, "Summit Network");
});

test("no prompt when Wiki sharing is already on or the connection was not made by invitation", async () => {
	const org = await organization("sending_church", "Hillside Church");
	ok(await write(org, org.editor, "publish", { articleId: randomUUID() }, "0"));
	const sharing = await plant([{ org, share: true, invited: true }]);
	const direct = await plant([{ org, share: false }]);
	assert.deepEqual(await promptsOf(sharing.A), []);
	assert.deepEqual(await promptsOf(direct.A), []);
	assert.deepEqual(await promptsOf(org.editor), [], "an organization seat gets no prompt");
});
