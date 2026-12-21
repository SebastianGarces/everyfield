import "../../support/check-local.mts";
import test from "node:test";
import assert from "node:assert/strict";
import seed from "../../../docs/reference/wiki/seed.json" with { type: "json" };
import { FOUNDATION_ARTICLES } from "../../../apps/web/src/features/onboarding/foundations.ts";
import { articlePath } from "../../../packages/contracts/src/wiki/tree.ts";
import { readCatalog } from "../../../packages/evry/src/catalog/catalog.ts";
import type { EvryActor } from "../../../packages/evry/src/context/actor.ts";
import { compileContext, DISCOVERY_START, MEMBER_START } from "../../../packages/evry/src/context/compile.ts";
import { PHASE_GUIDANCE } from "../../../packages/evry/src/adapters/launch/reads/phase-guidance.ts";
import { foundationStart } from "../../../packages/evry/src/adapters/onboarding/reads/index.ts";

const id = "0f8fad5b-d9cb-469f-a165-70867728950e";
const FOCUS_RULE =
	"When the user asks what to focus on, first read launch.readCountdown and open with its countdown, saying daysLeft as it gives it, then its facts.phaseGuidance as written, links included. That is the guidance for this church's current phase: never give another phase's guidance. Then answer with what the Overview, Meetings, People, Tasks and follow-up reads returned, say where each item came from, rank no one, name any read that failed, and never list a zero count. When the tasks, meetings and follow-ups reads all returned none, say once, in one plain sentence, that there are no open tasks, meetings or follow-ups yet. End with this line as it is:";

function system(actor: Partial<EvryActor>) {
	const full = { accountId: id, ...actor } as EvryActor;
	return compileContext({
		actor: full,
		catalog: readCatalog(full),
		history: [],
		text: "What should I focus on this week?",
		references: [],
		now: new Date("2026-12-09T15:00:00Z"),
		zone: "America/Chicago",
		state: null,
	}).system;
}
const church = (role: "owner" | "admin" | "member") =>
	system({ owner: { kind: "plant", id }, contextKind: "plant", role } as Partial<EvryActor>);
const account = (discovery: boolean) =>
	system({ owner: { kind: "account", id }, contextKind: "account", role: null, discovery } as Partial<EvryActor>);

test("Every seat of a church plant is told to open a focus answer with the countdown and its own phase's guidance, and never to list zero counts", () => {
	for (const role of ["owner", "admin", "member"] as const) assert.ok(church(role).includes(FOCUS_RULE), role);
});

test("Only a Member of a church plant gets the rule for what a Member can do, and only a Discovery account gets the rule for where to start", () => {
	assert.ok(church("member").includes(MEMBER_START));
	for (const role of ["owner", "admin"] as const) assert.ok(!church(role).includes(MEMBER_START), role);
	assert.ok(account(true).includes(DISCOVERY_START));
	assert.ok(!account(false).includes(DISCOVERY_START));
	for (const role of ["owner", "admin", "member"] as const) assert.ok(!church(role).includes(DISCOVERY_START), role);
});

const published = new Set<string>(
	(seed.articles as { slug: string; status: string; church_id: string | null }[])
		.filter((a) => a.status === "published" && a.church_id === null)
		.map((a) => articlePath(a.slug)),
);
test("Each phase's guidance links only to published Wiki articles, Pre-launch names the promotion plan and preview services, and no other phase is told to lock a promotion plan", () => {
	assert.equal(PHASE_GUIDANCE.length, 7);
	for (const [phase, text] of PHASE_GUIDANCE.entries()) {
		const links = [...text.matchAll(/\]\((\/wiki\/[^)]+)\)/g)].map((m) => m[1]!);
		assert.ok(links.length >= 2, `phase ${phase}`);
		for (const link of links) assert.ok(published.has(link), `phase ${phase} links ${link}`);
		if (phase !== 4) assert.doesNotMatch(text, /promotion plan|preview services/i, `phase ${phase}`);
	}
	assert.ok(PHASE_GUIDANCE[4]!.includes("[promotion plan](/wiki/pre-launch/the-promotion-plan)"));
	assert.ok(PHASE_GUIDANCE[4]!.includes("[preview services](/wiki/pre-launch/pre-launch-services)"));
});

const foundation = (n: number) => FOUNDATION_ARTICLES[n - 1]!;
const homeLink = (n: number) => `[${foundation(n).title}](${articlePath(foundation(n).slug)})`;
test("A Discovery planter who has read no Foundation is pointed to Foundation 1 with the link the Discovery home uses, and why it comes first", () => {
	assert.equal(foundation(1).title, "Is Church Planting Your Calling?");
	assert.equal(
		foundationStart(new Set()),
		`Start with Foundation 1, ${homeLink(1)}. It comes first because it helps you weigh honestly whether God is calling you to plant a church before you plan anything else.`,
	);
});

test("A Discovery planter who has read the first two Foundations is pointed to Foundation 3, and one who has read all six to Tasks and starting a church", () => {
	assert.equal(
		foundationStart(new Set([foundation(1).id, foundation(2).id])),
		`You've read Foundations 1 and 2. Next is Foundation 3, ${homeLink(3)}: the Foundations build on each other, so take them in order.`,
	);
	assert.equal(
		foundationStart(new Set(FOUNDATION_ARTICLES.map((a) => a.id))),
		"You've read all 6 Foundations. Next, work through the starter steps in [Tasks](/tasks), and start your church when you're ready: I can help you start it from your Discovery space.",
	);
});
