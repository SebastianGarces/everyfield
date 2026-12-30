import { sql, type SQL } from "@everyfield/db/query";
import { carriedChoices, DISCOVERY_CHATS_STAY, journeyAnswer } from "@everyfield/contracts/onboarding";
import type { OnboardingWriteContext } from "@everyfield/contracts/onboarding/server";
import type { PeopleContext } from "@everyfield/contracts/people";
import { pendingCodeLink } from "@everyfield/domain/organizations";
import { z } from "zod";
import {
	firstSharing,
	staffAudience,
	phaseText,
	SHARING_CATEGORIES,
	type SharingCategory,
} from "../../../catalog/labels.ts";
import type { EvryActor } from "../../../context/actor.ts";
import type { ReviewedWrite } from "../../../proposals/types.ts";
import { accountContext, change, nativeWrite, notes, plantOwner, settled, target } from "../../native.ts";
import { JOURNEY_TEXT, LEAD_TEXT, linkKind, onboardingEntry } from "../reads/index.ts";

const setup = (actor: EvryActor) =>
	sql`FROM plant pl JOIN onboarding_setup os ON os.plant_id=pl.id LEFT JOIN launch l ON l.plant_id=pl.id
		WHERE pl.id=${actor.owner.id}::uuid AND os.account_id=${actor.accountId}::uuid`;
const church = target("church", sql`pl.id`, sql`pl.name`);
const seatless = (actor: EvryActor) =>
	sql`FROM account a CROSS JOIN LATERAL seat_identity(a.id) n WHERE a.id=${actor.accountId}::uuid
		AND NOT EXISTS(SELECT FROM seat s WHERE s.account_id=a.id AND s.ended_at IS NULL)
		AND NOT EXISTS(SELECT FROM onboarding_setup x WHERE x.account_id=a.id)`;
const you = sql`jsonb_build_object('kind','account','id',a.id,'label',n.display_name)`;
const onboardingContext = (context: PeopleContext) => context as OnboardingWriteContext;

const journeyText = sql`CASE WHEN os.journey->>'status'<>'saved' THEN NULL
	ELSE (${JSON.stringify(JOURNEY_TEXT)}::jsonb)->>(os.journey->'value'->>'answer') END`;
const answerText = (j: z.infer<typeof journeyAnswer>) =>
	j.answer === "existing" ? `Declared ${phaseText(j.phase)}` : JOURNEY_TEXT[j.answer];
const launchArg = sql`CASE WHEN os.launch->>'status'<>'saved' THEN '{"answer":"skip"}'::jsonb
	WHEN os.launch->'value'->>'answer'='planned' AND l.target_date IS NOT NULL AND l.status<>'completed'
		THEN jsonb_build_object('answer','planned','date',l.target_date::text,'expectedScheduleRevision',l.revision::text)
	WHEN os.launch->'value'->>'answer'='planned' THEN '{"answer":"no_date"}'::jsonb
	ELSE os.launch->'value' END`;

export const declareJourney = nativeWrite({
	operation: "onboarding.declareJourney",
	description:
		"Propose the setup answer for where this church is today: an existing phase it was already in when it joined (declared once, it can't be changed in setup), or not sure yet, still discerning, or skip. Nothing changes until the user approves the exact review.",
	input: z.strictObject({ journey: journeyAnswer }),
	allowed: plantOwner,
	review(actor, value) {
		const lines =
			value.journey.answer === "existing"
				? [
						`This records ${phaseText(value.journey.phase)} as where the church already was when it joined Everyfield. It can't be changed in setup afterwards.`,
					]
				: ["The church stays in the phase it is in now. Nothing is declared."];
		return sql`SELECT jsonb_build_object('target',${church},'changes',jsonb_build_array(
				jsonb_build_object('field','whereYouAre','before',to_jsonb(${journeyText}),'after',${answerText(value.journey)}::text))
				||CASE WHEN os.launch->>'status'<>'saved' THEN jsonb_build_array(${change("launchDate", sql`'null'::jsonb`, "Skipped")}) ELSE '[]'::jsonb END,
				'notes',${notes(lines)}||CASE WHEN os.launch->>'status'<>'saved'
					THEN '["Your launch date is saved as skipped. Add a date in the launch plan when you have one."]'::jsonb
					ELSE '["Your launch date stays as it is."]'::jsonb END) AS review,
			jsonb_build_object('expectedRevision',pl.revision::text,'input',jsonb_build_object('journey',${JSON.stringify(value.journey)}::jsonb,'launch',${launchArg})) AS args
			${setup(actor)} AND coalesce(os.journey->'value'->>'answer','')<>'existing'`;
	},
	async run(tx, context, request, { ports }) {
		const r = settled(await ports.onboarding.declareJourney(tx, onboardingContext(context), request));
		return { revision: r.revision };
	},
});

const DEFAULT_LEAD = { roleName: "Lead pastor", teamName: "Leadership" } as const;
const name = z.string().trim().min(1).max(200);
const leadText = sql`(${JSON.stringify(LEAD_TEXT)}::jsonb)->>(os.lead->>'answer')`;

export const answerLead = nativeWrite({
	operation: "identity.answerLeadOnboarding",
	description:
		"Propose the setup answer to whether the user leads this church: yes (a lead role, Lead pastor by default, in a new team, Leadership by default, assigned to them), no (someone else leads) or skip. Once a lead role is assigned it can't be answered again. Nothing changes until the user approves the exact review.",
	input: z.discriminatedUnion("answer", [
		z.strictObject({ answer: z.literal("yes"), roleName: name.optional(), teamName: name.optional() }),
		z.strictObject({ answer: z.literal("no") }),
		z.strictObject({ answer: z.literal("skip") }),
	]),
	allowed: plantOwner,
	review(actor, value) {
		const role = value.answer === "yes" ? (value.roleName ?? DEFAULT_LEAD.roleName) : null;
		const team = value.answer === "yes" ? (value.teamName ?? DEFAULT_LEAD.teamName) : null;
		const input =
			value.answer === "yes"
				? {
						answer: "yes",
						assignment: { kind: "minimal_role", roleName: role, container: { kind: "minimal", name: team } },
						seniorPastor: false,
					}
				: { answer: value.answer };
		const lines =
			value.answer === "yes"
				? [
						`We create the ${role} role in a new ${team} team and assign it to you. Nothing else is added, and no one gets new access.`,
						"You stay the Owner either way.",
					]
				: [
						value.answer === "no"
							? "No role is assigned. Add your lead from your team list later."
							: "No role is assigned. You can answer this later in setup.",
					];
		const extra = role
			? sql`,${change("role", sql`'null'::jsonb`, role)},${change("team", sql`'null'::jsonb`, team)}`
			: sql``;
		return sql`SELECT jsonb_build_object('target',${church},'changes',jsonb_build_array(
				jsonb_build_object('field','lead','before',to_jsonb(${leadText}),'after',${LEAD_TEXT[value.answer]}::text)${extra}),
				'notes',${notes(lines)}) AS review,
			jsonb_build_object('expectedRevision',pl.revision::text,'input',${JSON.stringify(input)}::jsonb) AS args
			${setup(actor)} AND os.lead->>'answer'<>'yes'`;
	},
	async run(tx, context, request, { ports }) {
		const r = settled(await ports.onboarding.answerLead(tx, onboardingContext(context), request));
		return { revision: r.revision };
	},
});

export const complete = nativeWrite({
	operation: "onboarding.complete",
	description:
		"Propose finishing setup of this church. It saves where setup ended and fills in nothing that is missing; afterwards Home opens the church. Setup finishes once. Nothing changes until the user approves the exact review.",
	input: z.strictObject({}),
	allowed: plantOwner,
	review(actor) {
		return sql`SELECT jsonb_build_object('target',${church},'changes',jsonb_build_array(${change("setup", sql`'"Not finished"'::jsonb`, "Finished")}),
				'notes',${notes([
					"Finishing saves where setup ended. Nothing missing is filled in for you, and you can add it at any time.",
					"After this, Home opens your church instead of setup.",
				])}) AS review,
			jsonb_build_object('expectedRevision',pl.revision::text,'input','{}'::jsonb) AS args
			${setup(actor)} AND pl.onboarding_completed_at IS NULL`;
	},
	async run(tx, context, request, { ports }) {
		const r = settled(await ports.onboarding.complete(tx, onboardingContext(context), request));
		return { revision: r.revision };
	},
});

const place = name.optional();
const basics = { name, city: place, stateProvince: place, country: place };
type Basics = { name: string; city?: string; stateProvince?: string; country?: string };
const ZONE_NEEDED =
	"Your church needs a time zone, and your browser did not give one Everyfield supports. Open setup to choose it and start your church there. Nothing changes here.";
const saying = (refusal: string | null) => sql`${JSON.stringify(refusal ? { refusal } : {})}::jsonb`;
function plantBasics(actor: EvryActor, value: Basics) {
	const zone = actor.browserZone;
	const place = {
		city: value.city ?? null,
		stateProvince: value.stateProvince ?? null,
		country: value.country ?? null,
	};
	const any = place.city || place.stateProvince || place.country;
	const changes: SQL[] = [change("church", sql`'null'::jsonb`, value.name)];
	for (const field of ["city", "stateProvince", "country"] as const)
		if (value[field]) changes.push(change(field, sql`'null'::jsonb`, value[field]));
	if (zone) changes.push(change("timeZone", sql`'null'::jsonb`, zone));
	return {
		input: {
			name: value.name,
			...(any ? { locality: place } : {}),
			...(zone ? { timeZone: zone } : {}),
			confirmed: true,
		},
		refusal: zone ? null : ZONE_NEEDED,
		changes: sql`jsonb_build_array(${sql.join(changes, sql`,`)})`,
	};
}
const NEXT_STEPS =
	"Setup then goes on with: where you are, your launch date and your team. Ask me where you are in setup, or open setup.";

const notForDiscovery = <I>(write: ReviewedWrite<I>): ReviewedWrite<I> => ({
	...write,
	offered: (actor) => !actor.discovery,
});

export const createPlant = notForDiscovery(
	nativeWrite({
		operation: "onboarding.createPlant",
		description:
			"Propose starting a new church in Everyfield with the user as its Owner: its name and, if given, its city, state or province and country. Only an account with no church seat can start one. Nothing changes until the user approves the exact review.",
		input: z.strictObject(basics),
		allowed: accountContext,
		async review(actor, value, { db }) {
			const b = plantBasics(actor, value);
			const link = await pendingCodeLink(db, actor.accountId);
			const discovery =
				"You have a Discovery space, so it becomes your church instead. Ask me to turn your Discovery space into a church.";
			return sql`SELECT jsonb_build_object('target',${you},'changes',${b.changes},
				'notes',${notes([
					`You become the Owner of ${value.name}. It starts in ${phaseText(1)}, from today.`,
					...(link
						? [`Your church connects to ${link.organizationName}.`, staffAudience(link.organizationName), firstSharing]
						: []),
					NEXT_STEPS,
				])})
				||CASE WHEN EXISTS(SELECT FROM discovery d WHERE d.account_id=a.id AND d.converted_at IS NULL)
					THEN ${saying(discovery)} ELSE ${saying(b.refusal)} END AS review,
			jsonb_build_object('expectedRevision',a.revision::text,'input',${JSON.stringify(b.input)}::jsonb) AS args
			${seatless(actor)}`;
		},
		async run(tx, context, request, { ports }) {
			const r = settled(await ports.onboarding.createPlant(tx, onboardingContext(context), request));
			return { receiptId: r.plant.id, revision: r.revision };
		},
	}),
);

export const createDiscovery = notForDiscovery(
	nativeWrite({
		operation: "discovery.create",
		description:
			"Propose a private Discovery space for the user to explore church planting first: the foundation articles at their own pace, with no church and nothing shared. Everyfield emails a receipt. Nothing changes until the user approves the exact review.",
		input: z.strictObject({}),
		allowed: accountContext,
		review(actor) {
			return sql`SELECT jsonb_build_object('target',${you},'changes',jsonb_build_array(${change("discovery", sql`'null'::jsonb`, "Discovery space")}),
				'notes',${notes([
					"A private space to read the foundations at your own pace. No church is created and nothing is shared.",
					"Everyfield emails you a receipt. You can turn it into a church whenever you are ready.",
				])}) AS review,
			jsonb_build_object('expectedRevision',a.revision::text,'input','{}'::jsonb) AS args
			${seatless(actor)} AND NOT EXISTS(SELECT FROM discovery d WHERE d.account_id=a.id)`;
		},
		async run(tx, context, request, { ports }) {
			const r = settled(await ports.onboarding.createDiscovery(tx, onboardingContext(context), request));
			return { receiptId: r.profile.discoveryId, revision: r.profile.revision };
		},
	}),
);

type Choices = Record<SharingCategory, boolean>;
const sharedNow = (choices: Choices) => SHARING_CATEGORIES.filter((k) => choices[k]);
const SEAT =
	"Your sending church or network can cover your church's seat. If you plant on your own, you can pay for your seat yourself.";

export const convertToPlant = nativeWrite({
	operation: "discovery.convertToPlant",
	description:
		"Propose turning the user's Discovery space into a church with the user as its Owner: its name and, if given, its city, state or province and country. Every sending church or network the space is linked to (discovery.getProfile) stays linked to the church and shares nothing new. List a link's organizationId in end only when the user clearly asked to end that link. The user can also choose on the review card. Nothing changes until the user approves the exact review.",
	input: z.strictObject({ ...basics, end: z.array(z.uuid()).max(100).optional() }),
	allowed: accountContext,
	async review(actor, value, { db, native }) {
		if (!native) return null;
		const entry = await onboardingEntry(db, actor, native);
		if (entry.kind !== "discovery") return null;
		const profile = entry.profile as {
			discoveryId: string;
			revision: string;
			relationships: {
				relationshipId: string;
				organization: { kind: "organization"; id: string; organizationKind: string };
				revision: string;
				consentRevision: string;
				choices: Choices;
				fromCode: boolean;
			}[];
		};
		const end = new Set(value.end ?? []);
		const links = profile.relationships.map((r) => ({
			r,
			carries: !end.has(r.organization.id),
			carried: carriedChoices(r),
		}));
		const unknown = [...end].some((id) => !profile.relationships.some((r) => r.organization.id === id));
		const relationships = links
			.filter((l) => l.carries)
			.map(({ r, carried }) => ({
				relationshipId: r.relationshipId,
				organization: r.organization,
				expectedRelationshipRevision: r.revision,
				expectedConsentRevision: r.consentRevision,
				choices: carried,
			}));
		const ended = links
			.filter((l) => !l.carries)
			.map(({ r }) => ({
				relationshipId: r.relationshipId,
				organization: r.organization,
				expectedRelationshipRevision: r.revision,
			}));
		const b = plantBasics(actor, value);
		const rows = JSON.stringify(
			links.map((l) => ({
				id: l.r.organization.id,
				kind: linkKind(l.r.organization.organizationKind),
				now: sharedNow(l.r.choices),
				carries: l.carries,
				share: l.carries ? sharedNow(l.carried) : [],
			})),
		);
		const linkChanges = sql`(SELECT coalesce(jsonb_agg(jsonb_build_object('field','link:'||x.id,
				'before',jsonb_build_object('organization',o.name,'kind',x.kind,'share',x.now),
				'after',jsonb_build_object('carries',x.carries,'share',x.share)) ORDER BY o.name,o.id),'[]'::jsonb)
			FROM jsonb_to_recordset(${rows}::jsonb) x(id uuid,kind text,now jsonb,carries boolean,share jsonb) JOIN organization o ON o.id=x.id)`;
		const refusal = unknown
			? "That organization is not linked to your Discovery space, so its link can't end. Nothing changes."
			: b.refusal;
		return sql`SELECT jsonb_build_object('target',${you},'changes',${b.changes}||${linkChanges},
				'notes',${notes([
					`Your Discovery space becomes ${value.name}, in ${phaseText(1)}. You become its Owner, and your documents and reading stay yours.`,
					...(relationships.length
						? [
								"All staff at each organization you keep connected will see what you share with it. You can change this in Sharing and privacy.",
							]
						: []),
					DISCOVERY_CHATS_STAY,
					SEAT,
					NEXT_STEPS,
				])})||${saying(refusal)} AS review,
			jsonb_build_object('expectedRevision',d.revision::text,'input',${JSON.stringify({ ...b.input, discoveryId: profile.discoveryId, relationships, ended })}::jsonb) AS args
			FROM discovery d JOIN account a ON a.id=d.account_id CROSS JOIN LATERAL seat_identity(a.id) n
			WHERE d.id=${profile.discoveryId}::uuid AND a.id=${actor.accountId}::uuid AND d.converted_at IS NULL
				AND d.revision=${profile.revision}::bigint AND NOT EXISTS(SELECT FROM seat s WHERE s.account_id=a.id AND s.ended_at IS NULL)`;
	},
	async run(tx, context, request, { ports }) {
		const r = settled(await ports.onboarding.convertDiscovery(tx, onboardingContext(context), request));
		return { receiptId: r.plant.id, revision: r.revision };
	},
});

export const ONBOARDING_COMMANDS = {
	"onboarding.declareJourney": declareJourney,
	"identity.answerLeadOnboarding": answerLead,
	"onboarding.complete": complete,
	"onboarding.createPlant": createPlant,
	"discovery.create": createDiscovery,
	"discovery.convertToPlant": convertToPlant,
} as const;
