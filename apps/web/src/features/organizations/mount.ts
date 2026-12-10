import { owner, type Owner } from "@everyfield/contracts/common";
import * as C from "@everyfield/contracts/organizations";
import type { Database } from "@everyfield/db/client";
import { liveAccess, type RequestActor, type WriteTx } from "@everyfield/domain/access";
import { createSeatService, readAccountContacts } from "@everyfield/domain/identity";
import { auditTransaction, gatedTransaction, WriteUnavailable } from "@everyfield/domain/operations";
import {
	associationText,
	connectionLink,
	createOrganizationAdapter,
	geographyReference,
	OrganizationRefusal,
	readAnswerableInvitation,
	readReceivedInvitations,
	readWithdrawnInvitation,
	refuse,
	residencyLinks,
	readSharingDisclosure,
	workspaceZone,
	type Kind,
	type OrganizationEffects,
	type Viewer,
} from "@everyfield/domain/organizations";
import { cache } from "react";
import "server-only";
import { z } from "zod";
import { serverConfig, type ServerConfig } from "../../server/config.ts";
import { database } from "../../server/database";
import {
	connectionRequestTemplate,
	createMailService,
	sendDiscoveryAssociationReceipt,
	MAIL_PASSES,
	runDueMail,
	supersedeDigests,
	type MailPass,
	type MailTransport,
} from "@everyfield/domain/jobs";
import { withMailDelay } from "../../server/switches.ts";
import { getViewer } from "../../server/request-context";
import type { refusalCode, replyOf } from "./model";

export type RefusalCode = z.infer<typeof refusalCode>;
export type Reply<T = unknown> = z.infer<ReturnType<typeof replyOf<z.ZodType<T>>>>;
export type Mount = ReturnType<typeof current>;

function organizationMail(v: ServerConfig, transport?: MailTransport) {
	return createMailService({
		db: database(v.IDENTITY_DATABASE_URL),
		encryptionKey: Buffer.from(v.IDENTITY_MAIL_KEY, "hex"),
		addressKey: Buffer.from(v.IDENTITY_ADDRESS_KEY, "hex"),
		from: v.IDENTITY_MAIL_FROM,
		origin: v.IDENTITY_ORIGIN,
		authorize: async (_tx, mail) =>
			new Set(
				mail
					.filter(
						(m) =>
							(m.purpose === "relationship_invitation" && m.recipient === null) ||
							(m.purpose === "discovery_receipt" &&
								m.recipient === m.tenant &&
								m.logicalKey.startsWith("association/")),
					)
					.map((m) => m.id),
			),
		transport,
	});
}

export function organizationMailPass(transport: MailTransport): MailPass {
	const v = serverConfig();
	const db = database(v.IDENTITY_DATABASE_URL),
		mail = organizationMail(v, transport);
	return (limit, until) => runDueMail(db, mail, MAIL_PASSES.organization, limit, until);
}

let mount: ReturnType<typeof create> | undefined;
function create(v: ServerConfig) {
	const db: Database = database(v.IDENTITY_DATABASE_URL);
	const mail = organizationMail(v);
	const effects: OrganizationEffects = {
		async invitation(tx, input, writes) {
			if (input.owner.kind === "global") refuse();
			const link = connectionLink(v.IDENTITY_ORIGIN, "/connections/respond", input.invitationId, input.proof);
			await mail.append(
				tx,
				{
					owner: input.owner,
					purpose: "relationship_invitation",
					logicalKey: `relationship/${input.invitationId}/${input.operationId}`,
					recipient: null,
					address: input.recipientEmail,
					content: connectionRequestTemplate({
						sender: input.inviterDescription,
						person: input.letter.person,
						kind: input.letter.kind,
						organization: input.letter.organization,
						url: link,
						expiresAt: input.expiresAt,
						zone: input.letter.zone,
					}),
					operation: input.operationId,
					notice: null,
					eligibleAt: new Date().toISOString(),
				},
				writes,
			);
		},
		invalidate: (_tx, input) => supersedeDigests(input.sourceId),
		async association(tx, event) {
			const text = associationText(event);
			await sendDiscoveryAssociationReceipt(tx, mail, {
				organization: event.organizationId,
				account: event.discoveryAccountId,
				occurrence: `${event.occurrence}/${event.revision}`,
				operation: event.operationId,
				content: {
					subject: text.subject,
					text: text.text,
					about: event.organizationName,
					action: { label: "Open connections", href: "/settings/sharing#connections" },
				},
				address: readAccountContacts,
				now: new Date().toISOString(),
				verifyOccurrence: async () => true,
			});
		},
	};
	const adapter = createOrganizationAdapter(effects, geographyReference);
	return { db, adapter, effects, seats: createSeatService(db), origin: v.IDENTITY_ORIGIN };
}
export function current() {
	mount ??= create(serverConfig());
	return mount;
}

export type { Viewer } from "@everyfield/domain/organizations";
const viewerKind = (selected: Owner, discovery: boolean): Kind =>
	selected.kind === "plant"
		? "plant"
		: selected.kind === "organization"
			? selected.organizationKind
			: discovery
				? "discovery"
				: "account";
export async function viewerOf(): Promise<
	| { kind: "signed_out" }
	| { kind: "unavailable" }
	| { kind: "viewer"; viewer: Viewer; mount: Mount; authority: RequestActor }
> {
	const s = await getViewer();
	if (s.status === "unauthenticated") return { kind: "signed_out" };
	if (s.status !== "active") return { kind: "unavailable" };
	const authority = s.authority;
	if (!authority) return { kind: "unavailable" };
	const actor = authority.actor;
	if (!actor) return { kind: "unavailable" };
	const context = actor.context;
	const selected = context.owner;
	return {
		kind: "viewer",
		mount: current(),
		authority,
		viewer: {
			kind: viewerKind(selected, s.discovery),
			session: s.sessionId,
			accountId: s.accountId,
			selected,
			canManage: context.kind === "seat" ? context.role !== "member" : s.discovery,
			access: liveAccess(authority),
		},
	};
}

export const workspaceZoneOf = (owner: { kind: "plant" | "organization"; id: string }) =>
	workspaceZone(current().db, owner);

export const ownResidencyLinks = cache(async () => {
	const who = await viewerOf();
	return who.kind === "viewer" ? residencyLinks(who.mount.db, who.viewer) : [];
});

export const residentOwner = (viewer: Viewer) => owner.parse({ kind: "account", id: viewer.accountId });

function refusalOf(e: unknown): Reply<never> {
	if (e instanceof z.ZodError) return { status: "refused", code: "invalid_input" };
	if (e instanceof OrganizationRefusal) return { status: "refused", code: e.code };
	if (e instanceof WriteUnavailable) return { status: "refused", code: "unavailable" };
	throw e;
}

export async function command<T>(
	m: Mount,
	authority: RequestActor,
	selected: Owner,
	body: (tx: WriteTx, session: Viewer["session"], selected: Owner) => Promise<T>,
): Promise<Reply<T>> {
	try {
		const value = await auditTransaction(m.db, async (tx) => {
			if (!(await authority.bind(tx, selected))) refuse();
			return body(tx, authority.session, selected);
		});
		return { status: "ok", value };
	} catch (e) {
		return refusalOf(e);
	}
}

export const sendCommand = async <T>(...args: Parameters<typeof command<T>>): Promise<Reply<T>> =>
	withMailDelay(await command(...args));

export async function query<T>(
	m: Mount,
	authority: RequestActor,
	selected: Owner,
	body: (tx: WriteTx, session: Viewer["session"], selected: Owner) => Promise<T>,
): Promise<Reply<T>> {
	try {
		return {
			status: "ok",
			value: await gatedTransaction(m.db, (tx) => {
				authority.observe(tx);
				return body(tx, authority.session, selected);
			}),
		};
	} catch (e) {
		return refusalOf(e);
	}
}

export function scopeOf(viewer: Viewer) {
	const s = viewer.selected;
	if (s.kind === "plant") return C.relationshipHistoryScope.parse({ plant: s });
	if (s.kind === "organization") return C.relationshipHistoryScope.parse({ organization: s });
	return C.relationshipHistoryScope.parse({ discoveryAccountId: viewer.accountId });
}

export async function disclosureFor(m: Mount, authority: RequestActor, viewer: Viewer, pair: unknown) {
	const reply = await query(m, authority, viewer.selected, (tx, s, o) => readSharingDisclosure(tx, s, o, pair));
	return reply.status === "ok" && !("status" in reply.value) ? reply.value : null;
}

export async function invitationFor(
	m: Mount,
	authority: RequestActor,
	viewer: Viewer,
	invitationId: string,
	proof: string,
) {
	const reply = await query(m, authority, viewer.selected, (tx, s, o) =>
		readAnswerableInvitation(tx, s, o, { invitationId, proof }),
	);
	return reply.status === "ok" && reply.value.status !== "unavailable" ? reply.value : null;
}

export const withdrawnInvitationFor = (invitationId: string, proof: string) =>
	readWithdrawnInvitation(current().db, { invitationId, proof });

export async function receivedFor(m: Mount, authority: RequestActor, viewer: Viewer) {
	if (viewer.selected.kind !== "organization" || !viewer.canManage) return [];
	const reply = await query(m, authority, viewer.selected, (tx, s, o) => readReceivedInvitations(tx, s, o));
	return reply.status === "ok" ? reply.value : [];
}

export {
	createOrganizationCode,
	readOrganizationCodes,
	revokeOrganizationCode,
} from "@everyfield/domain/organizations";
export {
	idsIn,
	namesFor,
	readHistory,
	readSentInvitations,
	readPipelineConsents,
	readDiscoverySharing,
	readPlantSharing,
	readSharedFoundations,
	residencyLinks,
	subjectFacts,
	targetsFor,
} from "@everyfield/domain/organizations";
