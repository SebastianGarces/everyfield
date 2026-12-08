import { type AppAssetPath, lost, nextRevision } from "@everyfield/contracts/common";
import * as S from "@everyfield/contracts/settings";
import * as N from "@everyfield/contracts/settings/native";
import type { z } from "zod";
import { rowsInOrder } from "../sections/wikiOrder";
import { createReplies, type Replies } from "./replies";
import { createFixtureBrand, type BrandFault, type BrandOperation, type PreviewKit } from "../brand/fixtures";
import type {
	OrderRead,
	OrderRow,
	OrderSave,
	DeletionPort,
	DeletionStatus,
	Relationship,
	Reply,
	SectionResult,
	SettingsError,
	SettingsPort,
	SettingsViewer,
	TimezonePreference,
} from "../port";

export type PreviewPersona = "owner" | "admin" | "member" | "network";
export const PERSONAS: readonly PreviewPersona[] = ["owner", "admin", "member", "network"];
export const PERSONA_LABEL: Record<PreviewPersona, string> = {
	owner: "Owner",
	admin: "Admin",
	member: "Member",
	network: "Network admin",
};
export function parsePersona(value: string | null | undefined): PreviewPersona {
	return (PERSONAS as readonly string[]).includes(value ?? "") ? (value as PreviewPersona) : "owner";
}

const uuid = (n: number, group = 1) =>
	`${String(group).padStart(8, "0")}-0000-4000-8000-${String(n).padStart(12, "0")}`;
const PLANT = { kind: "plant" as const, id: uuid(1, 2) };
const NETWORK = { kind: "organization" as const, id: uuid(2, 2), organizationKind: "sending_network" as const };
const SENDING = { kind: "organization" as const, id: uuid(3, 2), organizationKind: "sending_church" as const };
const ACCOUNT: Record<PreviewPersona, string> = { owner: uuid(1), admin: uuid(2), member: uuid(3), network: uuid(4) };
const PEOPLE: Record<PreviewPersona, { name: string; email: string }> = {
	owner: { name: "Daniel Reyes", email: "daniel@harvestpoint.org" },
	admin: { name: "Ana Lee", email: "ana@harvestpoint.org" },
	member: { name: "Tom Baker", email: "tom@harvestpoint.org" },
	network: { name: "Rachel Kim", email: "rachel@austinsending.org" },
};

export function previewViewer(persona: PreviewPersona): SettingsViewer {
	if (persona === "network")
		return {
			context: "organization",
			accountId: ACCOUNT.network,
			organization: NETWORK,
			role: "admin",
		};
	return {
		context: "plant",
		accountId: ACCOUNT[persona],
		plant: PLANT,
		role: persona,
	};
}

export const PREVIEW_RELATIONSHIPS: [Relationship, Relationship] = [
	{ relationshipId: uuid(10, 3), revision: "4", organization: NETWORK, organizationName: "Austin Sending Network" },
	{ relationshipId: uuid(11, 3), revision: "2", organization: SENDING, organizationName: "Grace Fellowship" },
];

export type Operation =
	| "readRegion"
	| "suggestRegion"
	| "saveRegion"
	| "getSection"
	| "saveSection"
	| "previewPlantTimezone"
	| "setPlantTimezone"
	| "finalizeAvatar"
	| "requestEmailChange"
	| "changePassword"
	| "setPersonalTimezone"
	| "requestAccountDeletion"
	| "requestWorkspaceDeletion"
	| "requestOrganizationDeletion"
	| "getStatus"
	| "cancel"
	| "readWikiOrder"
	| "saveWikiOrder"
	| BrandOperation;
export type Fault = SettingsError["code"] | BrandFault | "mail_delayed";

type Store = {
	sections: Map<string, SectionResult>;
	previews: Map<string, { zone: string; expiresAt: number }>;
	avatars: Map<string, AppAssetPath>;
	staged: Map<string, Blob>;
};

const nowIso = (ms: number) => new Date(ms).toISOString();
let counter = 100;
const nextId = () => uuid(++counter, 9);

function initialSections(persona: PreviewPersona): Map<string, SectionResult> {
	const account = ACCOUNT[persona];
	const rows: SectionResult[] = [
		S.sectionResult.parse({
			section: "account",
			accountId: account,
			revision: "3",
			name: PEOPLE[persona].name,
			email: PEOPLE[persona].email,
			avatar: { status: "absent" },
			personalTimezone:
				persona === "owner"
					? { status: "confirmed", timeZone: "America/Chicago", revision: "2" }
					: { status: "unconfirmed" },
		}),
		S.sectionResult.parse({
			section: "notifications",
			accountId: account,
			revision: "3",
			values: {
				choices:
					persona === "network"
						? [
								{ category: "oversight_digest", channel: "email", enabled: true },
								{ category: "oversight_digest", channel: "in_app", enabled: true },
								{ category: "phase_milestone", channel: "in_app", enabled: true },
								{ category: "phase_milestone", channel: "email", enabled: false },
							]
						: [
								{ category: "task_due", channel: "in_app", enabled: true },
								{ category: "task_due", channel: "email", enabled: true },
								{ category: "task_overdue", channel: "in_app", enabled: true },
								{ category: "task_overdue", channel: "email", enabled: true },
								{ category: "meeting_reminder", channel: "in_app", enabled: true },
								{ category: "meeting_reminder", channel: "email", enabled: true },
								{ category: "meeting_announcement", channel: "in_app", enabled: true },
								{ category: "meeting_announcement", channel: "email", enabled: false },
								{ category: "planter_digest", channel: "in_app", enabled: true },
								{ category: "planter_digest", channel: "email", enabled: true },
								{ category: "relationship_milestone", channel: "in_app", enabled: true },
								{ category: "relationship_milestone", channel: "email", enabled: true },
								{ category: "sharing_milestone", channel: "in_app", enabled: true },
								{ category: "sharing_milestone", channel: "email", enabled: false },
								{ category: "wiki_upstream_review", channel: "in_app", enabled: false },
								{ category: "scheduled_email_unsubscribe", channel: "in_app", enabled: true },
							],
				planterCadence: persona === "network" ? null : "weekly",
				oversightCadence: persona === "network" ? "daily" : null,
				suppression: persona === "owner" ? "suppressed" : "clear",
			},
		}),
	];
	if (persona !== "network") {
		rows.push(
			S.sectionResult.parse({
				section: "plant",
				plant: PLANT,
				revision: "7",
				values: {
					profile: {
						name: "Harvest Point Church",
						street: "4100 Duval St",
						city: "Austin",
						stateProvince: "Texas",
						country: "United States",
						description: null,
					},
					timeZone: "America/Chicago",
					inactivity: { warningDays: 14, alertDays: 30 },
					digest: { cadence: "weekly", weekday: 0, hour: 16 },
				},
			}),
		);
		const admin = persona !== "member";
		for (const [r, choices] of [
			[
				PREVIEW_RELATIONSHIPS[0],
				{
					people: false,
					meetings: true,
					tasks: false,
					ministry_teams: false,
					wiki: true,
					activity: true,
					shared_findings: false,
				},
			],
			[
				PREVIEW_RELATIONSHIPS[1],
				{
					people: true,
					meetings: true,
					tasks: true,
					ministry_teams: true,
					wiki: true,
					activity: false,
					shared_findings: true,
				},
			],
		] as const) {
			const info = {
				plant: PLANT,
				organization: r.organization,
				organizationDisplayName: r.organizationName,
				activeAffiliation: true,
			};
			rows.push(
				S.sectionResult.parse({
					section: "affiliations",
					values: admin
						? { view: "plant_administration", ...info, consentRevision: "7", choices }
						: { view: "plant_member", ...info },
				}),
			);
		}
	} else {
		rows.push(
			S.sectionResult.parse({
				section: "organization",
				values: {
					status: "available",
					organization: NETWORK,
					revision: "9",
					profile: {
						name: "Austin Sending Network",
						city: "Austin",
						stateProvince: "Texas",
						country: "United States",
						description: "We send and support new churches across Central Texas.",
						contactEmail: "office@austinsending.org",
						contactPhone: null,
						statementOfFaith: null,
					},
					timeZone: "America/Chicago",
				},
			}),
		);
	}
	return new Map(rows.map((row) => [keyOf(row), row]));
}

function keyOf(row: SectionResult | z.input<typeof S.getSectionRequest>): string {
	switch (row.section) {
		case "account":
		case "notifications":
			return row.section;
		case "plant":
			return "plant";
		case "teams":
			return `teams:${row.teamId}`;
		case "organization":
			return "organization";
		case "affiliations":
			return `affiliations:${"values" in row && "organization" in row.values ? row.values.organization.id : (row as { organization: { id: string } }).organization.id}`;
	}
}

export type FixtureControls = {
	failNext: (op: Operation, fault: Fault) => void;
	calls: Record<string, number>;
	onChange: (listener: () => void) => () => void;
};

export type WikiScenario = "unordered" | "ordered" | "empty";
export function parseWikiScenario(value: string | null | undefined): WikiScenario {
	return value === "ordered" || value === "empty" ? value : "unordered";
}
const WIKI_CHURCHES = [
	{ id: SENDING.id, name: "Grace Fellowship" },
	{ id: uuid(4, 2), name: "Redeemer Church Austin" },
];
const WIKI_NETWORKS = [{ id: NETWORK.id, name: "Austin Sending Network" }];

export function createFixturePort(
	persona: PreviewPersona,
	{
		now = () => Date.now(),
		kit = "none",
		wiki = "unordered",
		faults: firstFaults = [],
		replies = createReplies(),
	}: {
		now?: () => number;
		kit?: PreviewKit;
		wiki?: WikiScenario;
		faults?: readonly (readonly [Operation, Fault, number?])[];
		replies?: Replies;
	} = {},
): { port: SettingsPort; controls: FixtureControls } {
	const store: Store = {
		sections: initialSections(persona),
		previews: new Map(),
		avatars: new Map(),
		staged: new Map(),
	};
	const faults = new Map<Operation, Fault>(firstFaults.map(([op, fault]) => [op, fault]));
	const skips = new Map<Operation, number>(firstFaults.map(([op, , skip]) => [op, skip ?? 0]));
	const calls: Record<string, number> = {};
	const listeners = new Set<() => void>();

	const wait = () => replies.arrive();
	const refuse = (code: SettingsError["code"]): { status: "refused"; error: SettingsError } => ({
		status: "refused",
		error: S.settingsError.parse({
			code,
			details: {},
			correlationId: nextId(),
			retry:
				code === "conflict" || code === "stale_preview"
					? "refresh"
					: code === "temporary"
						? "same_request"
						: code === "unknown"
							? "reconcile"
							: "never",
		}),
	});
	async function tick(op: Operation): Promise<Fault | null> {
		await wait();
		calls[op] = (calls[op] ?? 0) + 1;
		listeners.forEach((l) => l());
		const fault = faults.get(op);
		if (!fault) return null;
		const skip = skips.get(op) ?? 0;
		if (skip > 0) {
			skips.set(op, skip - 1);
			return null;
		}
		faults.delete(op);
		listeners.forEach((l) => l());
		if (fault === "offline") throw new TypeError("Failed to fetch");
		return fault;
	}
	async function enter(op: Operation): Promise<{ status: "refused"; error: SettingsError } | null> {
		const fault = await tick(op);
		return fault ? refuse(fault as SettingsError["code"]) : null;
	}
	const ok = <T>(schema: z.ZodType<T>, value: unknown): Reply<T> => ({ status: "ok", value: schema.parse(value) });

	const personalZone = (): TimezonePreference => {
		const row = store.sections.get("account");
		return row?.section === "account" ? row.personalTimezone : { status: "unconfirmed" };
	};
	const setAccountScope = (row: Extract<SectionResult, { section: "account" | "notifications" }>) => {
		store.sections.set(row.section, row);
		const other = store.sections.get(row.section === "account" ? "notifications" : "account");
		if (other?.section === "account" || other?.section === "notifications")
			store.sections.set(other.section, { ...other, revision: row.revision });
	};
	const canAdminPlant = persona === "owner" || persona === "admin";
	let wikiOrder: { revision: string; churches: OrderRow[]; networks: OrderRow[] } =
		wiki === "empty"
			? { revision: "0", churches: [], networks: [] }
			: wiki === "ordered"
				? { revision: "3", churches: [...WIKI_CHURCHES].reverse(), networks: WIKI_NETWORKS }
				: { revision: "0", churches: WIKI_CHURCHES, networks: WIKI_NETWORKS };

	let region: { revision: string; code: string | null } = { revision: "1", code: null };
	const AUSTIN = { code: "12420", title: "Austin-Round Rock-San Marcos, TX", type: "metro" as const };
	const leadPeople = (["owner", "admin", "member"] as const).map((p, i) => ({
		personId: uuid(i + 1, 5),
		name: PEOPLE[p].name,
	}));
	let lead = { revision: "1", holder: leadPeople[0] ?? null };
	const port: SettingsPort = {
		lead: {
			async read() {
				return {
					status: "ok",
					...S.leadPlanterRead.parse({
						revision: lead.revision,
						canEdit: persona === "owner",
						lead: { roleId: uuid(1, 6), holder: lead.holder },
						people: persona === "owner" ? leadPeople : [],
					}),
				};
			},
			async save(request) {
				if (persona !== "owner") return refuse("unavailable");
				if (request.expectedRevision !== lead.revision) return refuse("conflict");
				const holder = leadPeople.find((p) => p.personId === request.input.personId);
				if (!holder) return refuse("invalid_subject");
				lead = { revision: nextRevision(lead.revision), holder };
				return ok(S.leadPlanterResult, { plant: PLANT, revision: lead.revision, personId: holder.personId });
			},
		},
		region: {
			async read() {
				if (await tick("readRegion")) return lost;
				return {
					status: "ok",
					revision: region.revision,
					canEdit: canAdminPlant,
					locality: { city: "Round Rock", stateProvince: "TX", country: "US" },
					region: region.code ? AUSTIN : null,
					referenceVersionId: "00000000-0000-4000-8000-000000000023",
				};
			},
			async suggest(locality) {
				if (await tick("suggestRegion")) return null;
				return /round rock|austin/i.test(locality.city ?? "")
					? [{ regionItemId: "00000000-0000-4000-8000-000000012420", area: AUSTIN }]
					: [];
			},
			async save(input) {
				if (await tick("saveRegion")) return { status: "refused", code: "unavailable" };
				if (!canAdminPlant) return { status: "refused", code: "unavailable" };
				if (input.expectedRevision !== region.revision) return { status: "conflict" };
				region = { revision: nextRevision(region.revision), code: input.regionItemId ? AUSTIN.code : null };
				return { status: "ok" };
			},
		},
		wikiDefault: {
			read: async () => ({ status: "ok", view: null }),
			save: async () => ({ status: "denied" }),
		},
		wiki: {
			async read(): Promise<OrderRead> {
				const fault = await tick("readWikiOrder");
				if (fault) return lost;
				return canAdminPlant ? { status: "ok", ...wikiOrder } : { status: "denied" };
			},
			async save(_requestKey, expectedRevision, churches, networks): Promise<OrderSave> {
				const fault = await tick("saveWikiOrder");
				if (fault === "conflict") {
					wikiOrder = {
						...wikiOrder,
						revision: nextRevision(wikiOrder.revision),
						churches: [...wikiOrder.churches].reverse(),
					};
					return { status: "conflict", revision: wikiOrder.revision };
				}
				if (fault) return lost;
				if (!canAdminPlant) return { status: "denied" };
				if (expectedRevision !== wikiOrder.revision) return { status: "conflict", revision: wikiOrder.revision };
				wikiOrder = {
					revision: nextRevision(wikiOrder.revision),
					churches: rowsInOrder(wikiOrder.churches, churches),
					networks: rowsInOrder(wikiOrder.networks, networks),
				};
				return { status: "ok", revision: wikiOrder.revision };
			},
		},
		brand: createFixtureBrand({
			kit,
			churchName: "Harvest Point Church",
			canAdmin: canAdminPlant,
			tick: (op) => tick(op) as Promise<BrandFault | null>,
			nextId,
		}),
		async getSection(request) {
			const fault = await enter("getSection");
			if (fault) return fault;
			S.getSectionRequest.parse(request);
			if (request.section === "plant" && !canAdminPlant) return refuse("access_denied");
			const row = store.sections.get(keyOf(request));
			return row ? ok(S.sectionResult, row) : refuse("access_denied");
		},
		async saveSection(raw) {
			const fault = await enter("saveSection");
			if (fault) return fault;
			const request = S.saveSectionRequest.parse(raw);
			const input = request.input;
			const key = keyOf(input as z.input<typeof S.getSectionRequest>);
			const row = store.sections.get(key);
			if (!row) return refuse("access_denied");
			if ((input.section === "plant" || input.section === "teams") && !canAdminPlant) return refuse("access_denied");
			let next: SectionResult;
			switch (input.section) {
				case "account": {
					if (row.section !== "account") return refuse("invalid_input");
					if (row.revision !== request.expectedRevision) return refuse("conflict");
					next = { ...row, name: input.name, revision: nextRevision(row.revision) };
					break;
				}
				case "notifications": {
					if (row.section !== "notifications") return refuse("invalid_input");
					if (row.revision !== request.expectedRevision) return refuse("conflict");
					const p = input.patch;
					const values =
						p.kind === "channel"
							? {
									...row.values,
									choices: row.values.choices.map((c) =>
										c.category === p.choice.category && c.channel === p.choice.channel ? p.choice : c,
									),
								}
							: p.kind === "planter_cadence"
								? { ...row.values, planterCadence: p.cadence }
								: { ...row.values, oversightCadence: p.cadence };
					next = { ...row, values, revision: nextRevision(row.revision) };
					break;
				}
				case "plant": {
					if (row.section !== "plant") return refuse("invalid_input");
					if (row.revision !== request.expectedRevision) return refuse("conflict");
					const c = input.change;
					const values =
						c.kind === "profile"
							? { ...row.values, profile: { ...row.values.profile, ...c.patch } }
							: c.kind === "inactivity"
								? { ...row.values, inactivity: c.value }
								: { ...row.values, digest: c.value };
					next = { ...row, values, revision: nextRevision(row.revision) };
					break;
				}
				case "organization": {
					if (row.section !== "organization" || row.values.status !== "available") return refuse("access_denied");
					if (row.values.revision !== request.expectedRevision) return refuse("conflict");
					next = {
						...row,
						values: {
							...row.values,
							profile: { ...row.values.profile, ...input.patch },
							revision: nextRevision(row.values.revision),
						},
					};
					break;
				}
				case "affiliations": {
					if (row.section !== "affiliations" || "status" in row.values || row.values.view !== "plant_administration")
						return refuse("access_denied");
					const rel = PREVIEW_RELATIONSHIPS.find((r) => r.relationshipId === input.relationshipId);
					if (!rel || rel.revision !== request.expectedRevision) return refuse("conflict");
					if (row.values.consentRevision !== input.expectedConsentRevision) return refuse("conflict");
					next = {
						...row,
						values: {
							...row.values,
							consentRevision: nextRevision(row.values.consentRevision),
							choices: S.applyAffiliationPatch(row.values.choices, input.patch),
						},
					};
					break;
				}
				case "teams":
					return refuse("unavailable");
			}
			if (next.section === "account" || next.section === "notifications") setAccountScope(next);
			else store.sections.set(key, next);
			return ok(S.savedSectionResult, {
				current: next,
			});
		},
		async saveChurch(raw) {
			const request = S.saveChurchRequest.parse(raw);
			const [first, ...rest] = request.input.changes;
			if (!first) throw new Error("A church save has no change");
			let reply = await port.saveSection({
				requestKey: request.requestKey,
				expectedRevision: request.expectedRevision,
				input: { section: "plant", plant: request.input.plant, change: first },
			});
			for (const change of rest) {
				if (reply.status !== "ok" || reply.value.current.section !== "plant") break;
				reply = await port.saveSection({
					requestKey: `${request.requestKey}/${change.kind}`,
					expectedRevision: reply.value.current.revision,
					input: { section: "plant", plant: request.input.plant, change },
				});
			}
			return reply;
		},
		async previewPlantTimezone(request) {
			const fault = await enter("previewPlantTimezone");
			if (fault) return fault;
			const row = store.sections.get("plant");
			if (!row || row.section !== "plant" || !canAdminPlant) return refuse("access_denied");
			const previewId = nextId();
			const at = now();
			store.previews.set(previewId, { zone: request.timeZone, expiresAt: at + 10 * 60_000 });
			const shift = (base: number) => {
				const offset = (zone: string, ms: number) => {
					const local = new Date(new Date(ms).toLocaleString("en-US", { timeZone: zone }));
					const utc = new Date(new Date(ms).toLocaleString("en-US", { timeZone: "UTC" }));
					return local.getTime() - utc.getTime();
				};
				return base + offset(row.values.timeZone, base) - offset(request.timeZone, base);
			};
			const day = 86_400_000;
			const slots = (count: number, start: number) =>
				Array.from({ length: count }, (_, i) => {
					const before = Math.floor((at + start + i * 7 * day) / 3_600_000) * 3_600_000;
					return { id: nextId(), before: nowIso(before), after: nowIso(shift(before)) };
				});
			return ok(S.plantTimezonePreview, {
				previewId,
				plant: PLANT,
				expectedRevision: row.revision,
				asOf: nowIso(at),
				expiresAt: nowIso(at + 10 * 60_000),
				oldZone: row.values.timeZone,
				newZone: request.timeZone,
				meetings: [],
				tasks: [],
				digests: slots(2, 4 * day),
				reminders: slots(2, day),
				kept: (["meeting", "meeting", "message", "task"] as const).map((kind, i) => ({
					id: nextId(),
					kind,
					at: nowIso(Math.floor((at + (i + 2) * day) / 3_600_000) * 3_600_000),
				})),
				preservedTaskDates: [
					{ id: nextId(), date: new Date(at + 6 * day).toISOString().slice(0, 10) },
					{ id: nextId(), date: new Date(at + 13 * day).toISOString().slice(0, 10) },
				],
				completeness: "complete",
				warnings: [],
			});
		},
		async setPlantTimezone(raw) {
			const fault = await enter("setPlantTimezone");
			if (fault) return fault;
			const request = S.setPlantTimezoneRequest.parse(raw);
			const row = store.sections.get("plant");
			if (!row || row.section !== "plant") return refuse("access_denied");
			const preview = store.previews.get(request.input.previewId);
			if (!preview || preview.zone !== request.input.timeZone || preview.expiresAt <= now())
				return refuse("stale_preview");
			if (row.revision !== request.expectedRevision) return refuse("conflict");
			const revision = nextRevision(row.revision);
			store.sections.set("plant", {
				...row,
				revision,
				values: { ...row.values, timeZone: request.input.timeZone },
			});
			return ok(S.plantTimezoneResult, {
				status: "changed",
				plant: PLANT,
				timeZone: request.input.timeZone,
				revision,
				replanIntentId: nextId(),
			});
		},
		flows: {
			avatar: {
				async requestAvatarUpload(request) {
					await wait();
					S.requestAvatarUpload.parse(request);
					return ok(S.avatarUploadResult, { uploadId: nextId(), expiresAt: nowIso(now() + 15 * 60_000) });
				},
				async uploadAvatarBytes(target, file) {
					await wait();
					store.staged.set(target.versionId, file);
					return { status: "ok", value: null };
				},
				async finalizeAvatar(raw) {
					const fault = await enter("finalizeAvatar");
					if (fault) return fault;
					const request = S.finalizeAvatarRequest.parse(raw);
					const bytes = store.staged.get(request.input.uploadId);
					const row = store.sections.get("account");
					if (!bytes || !row || row.section !== "account") return refuse("invalid_input");
					const versionId = nextId();
					store.avatars.set(versionId, URL.createObjectURL(bytes) as AppAssetPath);
					const avatar = S.avatarResult.parse({
						status: "available",
						avatar: { accountId: ACCOUNT[persona], versionId },
					});
					setAccountScope({ ...row, avatar, revision: nextRevision(row.revision) });
					return { status: "ok", value: avatar };
				},
				async removeAvatar(raw) {
					await wait();
					S.removeAvatarRequest.parse(raw);
					const row = store.sections.get("account");
					if (!row || row.section !== "account") return refuse("invalid_input");
					const avatar = S.avatarResult.parse({ status: "absent" });
					setAccountScope({ ...row, avatar, revision: nextRevision(row.revision) });
					return { status: "ok", value: avatar };
				},
				avatarSrc(avatar) {
					return store.avatars.get(avatar.versionId) ?? S.avatarRoute(avatar);
				},
			},
			async requestEmailChange(request) {
				const fault = await tick("requestEmailChange");
				if (fault && fault !== "mail_delayed") return refuse(fault as SettingsError["code"]);
				const { newEmail } = N.requestEmailChange.parse(request);
				const pending = S.pendingEmailChange.parse({ requestId: nextId(), email: newEmail });
				const row = store.sections.get("account");
				if (row?.section === "account") store.sections.set("account", { ...row, pendingEmail: pending });
				return {
					status: "ok",
					value: { status: "verification_requested", pending, ...(fault ? { mailDelayed: true } : {}) },
				};
			},
			async changePassword(request) {
				const fault = await enter("changePassword");
				const correlationId = nextId();
				if (fault)
					return N.credentialOutcome.parse({
						status: fault.error.code === "unknown" ? "unknown" : "refused",
						correlationId,
					});
				N.changePasswordRequest.parse(request);
				if (request.currentPassword !== "correct horse" || request.newPassword === request.currentPassword)
					return N.credentialOutcome.parse({ status: "refused", correlationId });
				return N.credentialOutcome.parse({
					status: "succeeded",
					correlationId,
					accountId: ACCOUNT[persona],
					action: "password_changed",
					reporting: { status: "recorded", eventId: nextId(), mailIntentId: nextId() },
				});
			},
			async previewPersonalTimezone(request) {
				await wait();
				N.previewPersonalTimezoneRequest.parse(request);
				const previewId = nextId();
				const at = now();
				store.previews.set(previewId, { zone: request.timeZone, expiresAt: at + 10 * 60_000 });
				const preference = personalZone();
				return ok(N.personalTimezonePreview, {
					previewId,
					preference,
					expectedRevision: preference.status === "confirmed" ? preference.revision : "0",
					newZone: request.timeZone,
					asOf: nowIso(at),
					expiresAt: nowIso(at + 10 * 60_000),
				});
			},
			async setPersonalTimezone(raw) {
				const fault = await enter("setPersonalTimezone");
				if (fault) return fault;
				const request = N.setPersonalTimezoneRequest.parse(raw);
				const preview = store.previews.get(request.input.previewId);
				if (!preview || preview.zone !== request.input.timeZone || preview.expiresAt <= now())
					return refuse("stale_preview");
				const row = store.sections.get("account");
				if (!row || row.section !== "account") return refuse("access_denied");
				const current = row.personalTimezone.status === "confirmed" ? row.personalTimezone.revision : "0";
				if (current !== request.expectedRevision) return refuse("conflict");
				const preference = N.personalTimezoneResult.shape.preference.parse({
					status: "confirmed",
					timeZone: request.input.timeZone,
					revision: nextRevision(current),
				});
				setAccountScope({ ...row, personalTimezone: preference, revision: nextRevision(row.revision) });
				return ok(N.personalTimezoneResult, { preference });
			},
			async requestAccountDeletion(raw) {
				const fault = await enter("requestAccountDeletion");
				if (fault) return fault;
				S.requestAccountDeletion.parse(raw);
				if (persona === "owner") return refuse("manual_owner_exception_required");
				return ok(N.deletionStatus, pending({ kind: "account", id: ACCOUNT[persona] }, now()));
			},
			async requestWorkspaceDeletion(raw) {
				const fault = await enter("requestWorkspaceDeletion");
				if (fault) return fault;
				S.requestWorkspaceDeletion.parse(raw);
				if (persona !== "owner") return refuse("access_denied");
				return ok(N.deletionStatus, pending(PLANT, now()));
			},
			async requestOrganizationDeletion(raw) {
				const fault = await enter("requestOrganizationDeletion");
				if (fault) return fault;
				const { input } = S.requestOrganizationDeletion.parse(raw);
				if (persona !== "owner") return refuse("access_denied");
				return ok(N.deletionStatus, pending({ kind: "organization", id: input.organization.id }, now()));
			},
		},
	};

	return {
		port,
		controls: {
			failNext: (op, fault) => {
				faults.set(op, fault);
				listeners.forEach((l) => l());
			},
			calls,
			onChange: (listener) => {
				listeners.add(listener);
				return () => listeners.delete(listener);
			},
		},
	};
}

export const confirmFixtureEmail = (replies: Replies, proof: string) => async () => {
	await replies.arrive();
	N.confirmEmailChange.parse({ proof });
	const correlationId = nextId();
	if (proof === "valid")
		return N.credentialOutcome.parse({
			status: "succeeded",
			correlationId,
			accountId: ACCOUNT.admin,
			action: "email_changed",
			reporting: { status: "recorded", eventId: nextId(), mailIntentId: nextId() },
		});
	return N.credentialOutcome.parse({ status: proof === "unknown" ? "unknown" : "refused", correlationId });
};

function pending(subject: { kind: "account" | "plant" | "organization"; id: string }, at: number) {
	const requestedAt = new Date(Math.floor(at / 1000) * 1000);
	return {
		status: "pending_deletion",
		subject,
		requestId: nextId(),
		revision: "1",
		requestedAt: requestedAt.toISOString(),
		cancelUntil: new Date(requestedAt.getTime() + 30 * 86_400_000).toISOString(),
	};
}

export type DeletionScenario = "pending" | "late" | "skew" | "purging" | "purged" | "cancelled";
export const DELETION_SCENARIOS: readonly DeletionScenario[] = [
	"pending",
	"late",
	"skew",
	"purging",
	"purged",
	"cancelled",
];

export function createDeletionPort(
	subjectKind: "account" | "plant",
	scenario: DeletionScenario,
	{
		now = () => Date.now(),
		replies = createReplies(),
		signedOut = false,
	}: { now?: () => number; replies?: Replies; signedOut?: boolean } = {},
): DeletionPort {
	const subject = subjectKind === "account" ? { kind: "account" as const, id: ACCOUNT.admin } : PLANT;
	const day = 86_400_000;
	const at = now();
	const requestedAt =
		scenario === "late" || scenario === "purging" || scenario === "purged"
			? at - 31 * day
			: scenario === "skew"
				? at - 30 * day + 60_000
				: at - 3 * day;
	let status: DeletionStatus = N.deletionStatus.parse(
		scenario === "purging"
			? { ...pending(subject, requestedAt), status: "purging" }
			: scenario === "purged"
				? {
						...pending(subject, requestedAt),
						status: "purged",
						livePurgedAt: new Date(requestedAt + 30 * day + 3_600_000).toISOString(),
						copyExpiresAt: new Date(requestedAt + 37 * day).toISOString(),
					}
				: scenario === "cancelled"
					? {
							...pending(subject, requestedAt),
							status: "cancelled",
							cancelledAt: new Date(requestedAt + day).toISOString(),
						}
					: pending(subject, requestedAt),
	);
	const wait = () => replies.arrive();
	const refuse = (code: SettingsError["code"]): Reply<DeletionStatus> => ({
		status: "refused",
		error: S.settingsError.parse({
			code,
			details: {},
			correlationId: nextId(),
			retry: code === "conflict" ? "refresh" : "never",
		}),
	});
	let proven = !signedOut;
	return {
		async open(request) {
			await wait();
			N.openAccountDeletionRequest.parse(request);
			if (request.password !== "correct horse") return refuse("proof_invalid");
			proven = true;
			return { status: "ok", value: status };
		},
		async getStatus() {
			await wait();
			return proven ? { status: "ok", value: status } : refuse("proof_invalid");
		},
		async cancel(expectedRevision) {
			await wait();
			if (status.status !== "pending_deletion") return refuse("conflict");
			if (expectedRevision !== status.revision) return refuse("conflict");
			const serverNow = scenario === "skew" ? now() + 120_000 : now();
			if (serverNow >= Date.parse(status.cancelUntil)) return refuse("deadline_passed");
			status = N.deletionStatus.parse({
				...status,
				status: "cancelled",
				revision: "2",
				cancelledAt: new Date(now()).toISOString(),
			});
			return { status: "ok", value: status };
		},
	};
}
