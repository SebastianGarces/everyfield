import type { OrganizationAdapter } from "@everyfield/contracts/organizations";
import { revision as revisionValue, type Owner, nextRevision } from "@everyfield/contracts/common";
import * as q from "@everyfield/contracts/settings";
import type { SettingsProducer, SettingsReply } from "@everyfield/contracts/settings/server";
import { and, eq, sql } from "@everyfield/db/query";
import * as t from "@everyfield/db/tables";
import "server-only";
import { z } from "zod";
import { liveRead, type RequestActor, type WriteTx } from "../access/session.ts";
import {
	active,
	administrator,
	choices,
	loadAffiliation,
	loadAffiliations,
	pairOf,
	OrganizationRefusal,
	type Actor,
	type OrganizationEffects,
	type Reader,
} from "../organizations/core.ts";
import { preferenceUpsert, readPreferences } from "../notifications/preferences.ts";
import { applyOrganizationProfile, profileValue } from "../organizations/profile.ts";
import { applySharingMutation } from "../organizations/sharing.ts";
import {
	actor,
	appendEvent,
	auditChange,
	begin,
	canonical,
	deny,
	finish,
	parse,
	pendingEmailColumn,
	pendingEmailOf,
	preference,
	principalOf,
	recover,
	reply,
	revision,
	sameOwner,
	type Context,
	type Tx,
	type WriteContext,
	type SettingsWrite,
} from "./core.ts";
export interface SettingsEffects {
	replan(
		tx: Tx,
		input: {
			owner: Context["selected"];
			revision: string;
			operationId: string;
			kind: "plant_timezone" | "personal_timezone" | "digest";
		},
	): Promise<string>;
}
export interface SectionDependencies {
	organizations: OrganizationAdapter<WriteTx>;
	organizationEffects: OrganizationEffects;
	effects: SettingsEffects;
	suppression(db: Reader, email: string): Promise<"clear" | "suppressed" | "unavailable">;
}
export type Principal = { display_name: string; email: string; verified: boolean };
export type SectionViewer = { authority: RequestActor; principal: Principal };
type Viewer = { actor: Actor; principal: Principal; session: string };
function accountValue(a: {
	account: typeof t.account.$inferSelect;
	principal: Principal;
	pendingEmail: q.PendingEmailChange | null;
}) {
	return q.sectionResult.parse({
		section: "account",
		accountId: a.account.id,
		revision: a.account.revision,
		name: a.principal.display_name,
		email: a.principal.email,
		avatar: a.account.avatar_object_id
			? { status: "available", avatar: { accountId: a.account.id, versionId: a.account.avatar_object_id } }
			: { status: "absent" },
		personalTimezone: preference(a.account),
		pendingEmail: a.pendingEmail,
	});
}
export function readSignupAccount(db: Reader, session: string, principal: Principal) {
	return recover(async () => {
		const [account] = await db
			.select()
			.from(t.account)
			.where(
				and(
					sql`${t.account.id}=(SELECT i.account_id FROM live_session(${session}::uuid) i WHERE i.registration_state='pending_domain')`,
					sql`NOT EXISTS(SELECT FROM lifecycle_witness w WHERE w.kind='account' AND w.opaque_subject_id=${t.account.id} AND w.state<>'cancelled')`,
				),
			);
		if (!account) deny("unavailable");
		return { status: "ok" as const, value: accountValue({ account, principal, pendingEmail: null }) };
	});
}
function live(v: Viewer, owner: Owner) {
	const c = v.actor.context;
	if (owner.kind === "account") return liveRead({ session: v.session, owner });
	return c.kind === "seat"
		? liveRead({ session: v.session, owner, seatId: c.seatId, role: c.role })
		: sql<boolean>`false`;
}
const own = (v: Viewer): Owner => ({ kind: "account", id: v.actor.accountId });
function administeredPlant(v: Viewer, plant: Owner) {
	const c = v.actor.context;
	if (c.kind !== "seat" || c.role === "member" || c.owner.kind !== "plant" || !sameOwner(c.owner, plant))
		deny("unavailable");
	return live(v, plant);
}
function plantValue(r: typeof t.plant.$inferSelect, p: Extract<q.GetSectionRequest, { section: "plant" }>["plant"]) {
	return q.sectionResult.parse({
		section: "plant",
		plant: p,
		revision: r.revision,
		values: {
			profile: {
				name: r.name,
				street: r.street,
				description: r.description,
				city: r.city,
				stateProvince: r.state_province,
				country: r.country,
			},
			timeZone: r.timezone,
			inactivity: { warningDays: r.warning_days, alertDays: r.alert_days },
			digest:
				r.digest_cadence === "off"
					? { cadence: "off" }
					: r.digest_cadence === "daily"
						? { cadence: "daily", hour: r.digest_hour }
						: { cadence: "weekly", weekday: r.digest_weekday, hour: r.digest_hour },
		},
	});
}
async function notifications(db: Reader, deps: SectionDependencies, v: Viewer) {
	const read = await readPreferences(db, v);
	if (!read) deny("unavailable");
	const suppression = await deps.suppression(db, v.principal.email);
	return {
		stored: read.stored,
		result: q.sectionResult.parse({
			section: "notifications",
			accountId: read.accountId,
			revision: read.revision,
			values: { ...read.values, suppression },
		}),
	};
}
export function sectionOperations(deps: SectionDependencies): Operations {
	async function read(db: Reader, v: Viewer, r: q.GetSectionRequest): Promise<q.SectionResult> {
		const owner = v.actor.context.owner;
		switch (r.section) {
			case "account": {
				const [row] = await db
					.select({ account: t.account, pending: pendingEmailColumn(sql`${t.account.id}`) })
					.from(t.account)
					.where(and(eq(t.account.id, v.actor.accountId), live(v, own(v))));
				if (!row) deny("unavailable");
				return accountValue({
					account: row.account,
					principal: v.principal,
					pendingEmail: pendingEmailOf(row.pending),
				});
			}
			case "notifications":
				return (await notifications(db, deps, v)).result;
			case "plant": {
				const [row] = await db
					.select()
					.from(t.plant)
					.where(and(eq(t.plant.id, r.plant.id), administeredPlant(v, r.plant)));
				if (!row) deny("unavailable");
				return plantValue(row, r.plant);
			}
			case "teams": {
				const [team] = await db
					.select()
					.from(t.team)
					.where(and(eq(t.team.id, r.teamId), eq(t.team.plant_id, r.plant.id), administeredPlant(v, r.plant)));
				if (!team) deny("unavailable");
				return q.sectionResult.parse({
					section: "teams",
					plant: r.plant,
					teamId: team.id,
					revision: team.revision,
					name: team.name,
				});
			}
			case "organization": {
				if (!sameOwner(owner, r.organization)) deny("unavailable");
				const [row] = await db
					.select()
					.from(t.organization)
					.where(and(eq(t.organization.id, r.organization.id), live(v, owner)));
				if (!row) deny("unavailable");
				return {
					section: "organization",
					values: profileValue({ ...row, revision: revisionValue.parse(row.revision) }, r.organization),
				};
			}
			case "affiliations": {
				const side = sameOwner(owner, r.organization)
					? "organization"
					: sameOwner(owner, r.plant)
						? "plant"
						: deny("unavailable");
				const [a] = await loadAffiliations(
					db,
					and(
						eq(t.affiliation.plant_id, r.plant.id),
						eq(t.affiliation.organization_id, r.organization.id),
						live(v, owner),
					) ?? sql`false`,
				);
				if (!a || !active(a) || !sameOwner(pairOf(a).organization, r.organization)) deny("unavailable");
				const base = {
					plant: r.plant,
					organization: r.organization,
					organizationDisplayName: a.organization_name,
					activeAffiliation: true,
				};
				return q.sectionResult.parse({
					section: "affiliations",
					values:
						side === "organization"
							? { view: "organization", ...base, availability: choices(a) }
							: administrator(v.actor)
								? { view: "plant_administration", ...base, consentRevision: a.consent_revision, choices: choices(a) }
								: { view: "plant_member", ...base },
				});
			}
		}
	}
	async function save(
		tx: Tx,
		ctx: WriteContext,
		raw: unknown,
		name: SettingsWrite = "settings.saveSection",
		church?: z.infer<typeof q.saveChurchRequest>,
	) {
		const v: q.SaveSectionRequest = church ? churchSection(church) : parse(q.saveSectionRequest, raw);
		const a = await actor(tx, ctx, "command");
		const viewer = { actor: a.identity, principal: a.principal, session: ctx.session };
		const i = v.input;
		if (i.section === "account" || i.section === "notifications") {
			if (ctx.selected.kind !== "account" || ctx.selected.id !== a.account.id) deny("unavailable");
		} else if (i.section === "organization") {
			if (
				!sameOwner(ctx.selected, i.organization) ||
				a.identity.context.kind !== "seat" ||
				a.identity.context.role === "member"
			)
				deny("unavailable");
		} else if (
			!sameOwner(ctx.selected, i.plant) ||
			ctx.selected.kind !== "plant" ||
			a.identity.context.kind !== "seat" ||
			a.identity.context.role === "member" ||
			!a.plant
		)
			deny("unavailable");
		const c = await begin(tx, ctx, a.account.id, name, church ?? v);
		if (c.kind === "replay") {
			const old = q.savedSectionResult.parse(c.value);
			const current = await read(tx, viewer, requestFor(i));
			return q.savedSectionResult.parse({ ...old, current });
		}
		let changed = false;
		let current: q.SectionResult;
		const events: string[] = [];
		let diff: { before: Record<string, unknown>; after: Record<string, unknown> } | null = null;
		switch (i.section) {
			case "account": {
				revision(v.expectedRevision, a.account.revision);
				changed = i.name !== a.principal.display_name;
				if (changed) {
					c.writes.push(
						sql`WITH changed_name AS MATERIALIZED (SELECT settings_update_name(${ctx.session}::uuid,${i.name})) UPDATE account SET revision=revision+1 FROM changed_name WHERE id=${a.account.id}::uuid`,
					);
				}
				diff = { before: { name: a.principal.display_name }, after: { name: i.name } };
				current = accountValue({
					...a,
					account: { ...a.account, revision: changed ? nextRevision(a.account.revision) : a.account.revision },
					principal: { ...a.principal, display_name: i.name },
					pendingEmail: pendingEmailOf(
						(await tx.execute(sql`SELECT ${pendingEmailColumn(sql`${a.account.id}::uuid`)} AS pending`)).rows[0]
							?.pending,
					),
				});
				break;
			}
			case "notifications": {
				revision(v.expectedRevision, a.account.revision);
				const loaded = await notifications(tx, deps, viewer);
				current = loaded.result;
				if (current.section !== "notifications") deny("unavailable");
				const patch = i.patch;
				const values = current.values;
				const category =
					patch.kind === "channel"
						? patch.choice.category
						: patch.kind === "planter_cadence"
							? "planter_digest"
							: "oversight_digest";
				if (!current.values.choices.some((c) => c.category === category)) deny("unavailable");
				if (patch.kind === "channel") {
					const choice = patch.choice;
					const existing = loaded.stored.find((r) => r.category === category && r.channel === choice.channel);
					changed = !existing || existing.enabled !== choice.enabled;
					if (changed)
						c.writes.push(
							preferenceUpsert(
								a.account.id,
								[{ category, channel: choice.channel, enabled: choice.enabled, cadence: null }],
								false,
								sql`true`,
							),
						);
				} else {
					const storedCadence = loaded.stored.find((r) => r.category === category && r.cadence)?.cadence ?? null;
					changed = storedCadence !== patch.cadence;
					if (changed)
						c.writes.push(
							preferenceUpsert(
								a.account.id,
								(["email", "in_app"] as const).map((channel) => ({
									category,
									channel,
									enabled: choiceOf(values.choices, category, channel).enabled,
									cadence: patch.cadence,
								})),
								true,
								sql`true`,
							),
						);
				}
				if (changed)
					c.writes.push(
						tx
							.update(t.account)
							.set({ revision: sql`${t.account.revision}+1` })
							.where(eq(t.account.id, a.account.id)),
					);
				const field = patch.kind === "channel" ? `${category}.${patch.choice.channel}` : `${category}.cadence`;
				diff = { before: { [field]: false }, after: { [field]: changed } };
				current = q.sectionResult.parse({
					...current,
					revision: changed ? nextRevision(a.account.revision) : a.account.revision,
					values: {
						...values,
						choices:
							patch.kind === "channel"
								? values.choices.map((choice) =>
										choice.category === patch.choice.category && choice.channel === patch.choice.channel
											? patch.choice
											: choice,
									)
								: values.choices,
						planterCadence: patch.kind === "planter_cadence" ? patch.cadence : values.planterCadence,
						oversightCadence: patch.kind === "oversight_cadence" ? patch.cadence : values.oversightCadence,
					},
				});
				break;
			}
			case "plant": {
				if (!a.plant) deny("unavailable");
				const p = { plant: a.plant };
				revision(v.expectedRevision, p.plant.revision);
				const old = plantValue(p.plant, i.plant);
				if (old.section !== "plant") deny("unavailable");
				const patch: Partial<typeof t.plant.$inferInsert> = Object.assign(
					{},
					...(church ? church.input.changes : [i.change]).map(plantPatch),
				);
				const next = plantValue(
					{
						...p.plant,
						...patch,
						revision: nextRevision(p.plant.revision),
						material_revision: nextRevision(p.plant.material_revision),
					},
					i.plant,
				);
				if (next.section !== "plant") deny("unavailable");
				diff = { before: plantFields(old), after: plantFields(next) };
				changed = canonical(diff.before) !== canonical(diff.after);
				if (changed) {
					c.writes.push(
						tx
							.update(t.plant)
							.set({
								...patch,
								revision: sql`${t.plant.revision}+1`,
								material_revision: sql`${t.plant.material_revision}+1`,
							})
							.where(eq(t.plant.id, i.plant.id)),
					);
					if (canonical(old.values.digest) !== canonical(next.values.digest))
						await deps.effects.replan(tx, {
							owner: i.plant,
							revision: next.revision,
							operationId: c.id,
							kind: "digest",
						});
				}
				current = changed ? next : old;
				break;
			}
			case "teams": {
				const [team] = await tx
					.select()
					.from(t.team)
					.where(and(eq(t.team.id, i.teamId), eq(t.team.plant_id, i.plant.id)))
					.for("update");
				if (!team) deny("unavailable");
				revision(v.expectedRevision, team.revision);
				changed = team.name !== i.name;
				diff = { before: { name: team.name }, after: { name: i.name } };
				if (changed)
					c.writes.push(
						tx
							.update(t.team)
							.set({ name: i.name, revision: sql`${t.team.revision}+1` })
							.where(eq(t.team.id, i.teamId)),
					);
				current = q.sectionResult.parse({
					section: "teams",
					plant: i.plant,
					teamId: i.teamId,
					revision: changed ? nextRevision(team.revision) : team.revision,
					name: i.name,
				});
				break;
			}
			case "organization": {
				try {
					const effect = await applyOrganizationProfile(
						tx,
						c,
						i.organization.id,
						i.patch,
						v.expectedRevision,
						a.organization ?? undefined,
					);
					changed = effect.changed;
					current = { section: "organization", values: effect.current };
					events.push(...effect.events);
				} catch (e) {
					if (e instanceof OrganizationRefusal && e.code === "stale_revision") deny("conflict");
					throw e;
				}
				break;
			}
			case "affiliations": {
				const row = await loadAffiliation(tx, i.relationshipId, true);
				if (!row || row.plant_id !== i.plant.id || !sameOwner(pairOf(row).organization, i.organization) || !active(row))
					deny("unavailable");
				revision(v.expectedRevision, row.revision);
				revision(i.expectedConsentRevision, row.consent_revision);
				const effect = await applySharingMutation(
					tx,
					row,
					c,
					q.applyAffiliationPatch(choices(row), i.patch),
					deps.organizationEffects,
				);
				changed = effect.changed;
				current = {
					section: "affiliations",
					values: {
						view: "plant_administration",
						plant: i.plant,
						organization: i.organization,
						organizationDisplayName: row.organization_name,
						activeAffiliation: true,
						consentRevision: effect.current.consent_revision,
						choices: choices(effect.current),
					},
				} satisfies z.output<typeof q.sectionResult>;
				events.push(...effect.events);
				break;
			}
		}
		if (changed && diff) {
			const id = await appendEvent(
				tx,
				c,
				i.section === "teams" ? i.teamId : ctx.selected.id,
				"preference",
				i.section === "plant" ? "plant.profile_changed" : "settings.changed",
				v.expectedRevision,
				nextRevision(v.expectedRevision),
			);
			auditChange(c, id, i.section, diff.before, diff.after);
			events.push(id);
		}
		return finish(tx, c, q.savedSectionResult, () => ({ current }));
	}
	const operations: Operations = {
		getOwnSection: (db, authority, raw) =>
			recover(async () =>
				operations.getSection(db, { authority, principal: await principalOf(db, authority.session) }, raw),
			),
		getSection: (db, viewer, raw) =>
			recover(async () => {
				if (!viewer.principal.verified) deny("unavailable");
				const value = await read(
					db,
					{ actor: viewer.authority.actor, principal: viewer.principal, session: viewer.authority.session },
					parse(q.getSectionRequest, raw),
				);
				return { status: "ok", value };
			}),
		saveSection: (tx, ctx, raw) => reply(tx, (s) => save(s, ctx, raw)),
		saveChurch: (tx, ctx, raw) =>
			reply(tx, (s) => save(s, ctx, null, "settings.saveChurch", parse(q.saveChurchRequest, raw))),
		updatePlantProfile: (tx, ctx, raw) =>
			reply(tx, (s) => {
				const v = parse(q.updatePlantProfileRequest, raw);
				return save(
					s,
					ctx,
					{
						...v,
						input: { section: "plant", plant: v.input.plant, change: { kind: "profile", patch: v.input.patch } },
					},
					"plant.updateProfile",
				);
			}),
		setDigestSchedule: (tx, ctx, raw) =>
			reply(tx, (s) => {
				const v = parse(q.setDigestScheduleRequest, raw);
				return save(
					s,
					ctx,
					{
						...v,
						input: { section: "plant", plant: v.input.plant, change: { kind: "digest", value: v.input.schedule } },
					},
					"plant.setDigestSchedule",
				);
			}),
	};
	return operations;
}
type Operations = Pick<
	SettingsProducer<Tx>,
	"saveSection" | "saveChurch" | "updatePlantProfile" | "setDigestSchedule"
> & {
	getSection(db: Reader, viewer: SectionViewer, raw: unknown): Promise<SettingsReply<q.SectionResult>>;
	getOwnSection(db: Reader, authority: RequestActor, raw: unknown): Promise<SettingsReply<q.SectionResult>>;
};
function churchSection(church: z.infer<typeof q.saveChurchRequest>): q.SaveSectionRequest {
	const [change] = church.input.changes;
	if (!change) deny("invalid_input");
	return {
		requestKey: church.requestKey,
		expectedRevision: church.expectedRevision,
		input: { section: "plant", plant: church.input.plant, change },
	};
}
type NotificationsValues = Extract<q.SectionResult, { section: "notifications" }>["values"];
function choiceOf(
	choices: NotificationsValues["choices"],
	category: NotificationsValues["choices"][number]["category"],
	channel: NotificationsValues["choices"][number]["channel"],
) {
	const choice = choices.find((r) => r.category === category && r.channel === channel);
	if (!choice) throw Error(`No ${channel} choice for ${category}`);
	return choice;
}
function plantPatch(change: q.PlantChange): Partial<typeof t.plant.$inferInsert> {
	switch (change.kind) {
		case "profile": {
			const v = change.patch;
			return {
				...(v.name !== undefined ? { name: v.name } : {}),
				...(v.street !== undefined ? { street: v.street } : {}),
				...(v.description !== undefined ? { description: v.description } : {}),
				...(v.city !== undefined ? { city: v.city } : {}),
				...(v.stateProvince !== undefined ? { state_province: v.stateProvince } : {}),
				...(v.country !== undefined ? { country: v.country } : {}),
			};
		}
		case "inactivity":
			return { warning_days: change.value.warningDays, alert_days: change.value.alertDays };
		case "digest": {
			const s = change.value;
			return {
				digest_cadence: s.cadence,
				...(s.cadence !== "off" ? { digest_hour: s.hour } : {}),
				...(s.cadence === "weekly" ? { digest_weekday: s.weekday } : {}),
			};
		}
	}
}
function plantFields(section: Extract<q.SectionResult, { section: "plant" }>): Record<string, unknown> {
	const v = section.values;
	return { ...v.profile, warningDays: v.inactivity.warningDays, alertDays: v.inactivity.alertDays, digest: v.digest };
}
function requestFor(i: q.SaveSectionRequest["input"]): q.GetSectionRequest {
	switch (i.section) {
		case "account":
			return { section: "account" };
		case "notifications":
			return { section: "notifications" };
		case "plant":
			return { section: "plant", plant: i.plant };
		case "teams":
			return { section: "teams", plant: i.plant, teamId: i.teamId };
		case "organization":
			return { section: "organization", organization: i.organization };
		case "affiliations":
			return { section: "affiliations", plant: i.plant, organization: i.organization };
	}
}
