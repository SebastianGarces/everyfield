import {
	sendOnboardingRelationships,
	createMailService,
	MAIL_PASSES,
	runDueMail,
	type MailPass,
	type MailTransport,
} from "@everyfield/domain/jobs";
import "server-only";
import { z } from "zod";
import { serverConfig, type ServerConfig } from "../../server/config.ts";
import type { Database } from "@everyfield/db/client";
import { database } from "../../server/database";
import * as c from "@everyfield/contracts/onboarding";
import type { OnboardingWriteContext } from "@everyfield/contracts/onboarding/server";
import {
	createOnboardingProducer,
	readDiscoverySteps,
	readOnboardingEntry,
	withOnboardingWrite,
} from "@everyfield/domain/onboarding";
import { nameOrganization, provisionOrganization } from "@everyfield/domain/identity";
import { pendingCodeLink } from "@everyfield/domain/organizations";
import { requestMailDelay } from "../../server/switches.ts";
import { getViewer, organizationSeatOf } from "../../server/request-context";
import type { WriteTx } from "@everyfield/domain/access";

export type Op =
	| "createPlant"
	| "createDiscovery"
	| "convertDiscovery"
	| "setDiscoveryStep"
	| "declareJourney"
	| "answerLead"
	| "complete";
type Reply = { status: "ok"; value: unknown } | { status: "refused"; error: z.infer<typeof c.onboardingError> };

function onboardingMail(v: ServerConfig, transport?: MailTransport) {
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
							m.recipient === m.tenant &&
							["notification", "discovery_receipt", "relationship_receipt"].includes(m.purpose),
					)
					.map((m) => m.id),
			),
		transport,
	});
}

export function onboardingMailPass(transport: MailTransport): MailPass {
	const v = serverConfig();
	const db = database(v.IDENTITY_DATABASE_URL),
		mail = onboardingMail(v, transport);
	return (limit, until) => runDueMail(db, mail, MAIL_PASSES.onboarding, limit, until);
}

let mount: ReturnType<typeof create> | undefined;
function create(v: ServerConfig) {
	const db: Database = database(v.IDENTITY_DATABASE_URL);
	const mail = onboardingMail(v);
	const producer = createOnboardingProducer({
		relationships: async (tx, inputs) => {
			await sendOnboardingRelationships(tx, inputs, mail);
		},
		async enqueue(tx, input, command) {
			await mail.append(
				tx,
				{
					owner: { kind: "account", id: input.accountId },
					purpose: input.kind === "discovery_created" ? "discovery_receipt" : "notification",
					logicalKey: `onboarding/${input.operationId}/${input.kind}`,
					recipient: input.accountId,
					address: input.address,
					content:
						input.kind === "discovery_created"
							? { subject: "Your Discovery space is ready", text: "You can read the foundations at your own pace." }
							: {
									subject: "Your church is set up",
									text: "Your church is in Everyfield. Setup continues where you left off.",
								},
					operation: input.operationId,
					notice: null,
					eligibleAt: new Date().toISOString(),
				},
				command.writes,
			);
		},
	});
	return { db, producer, origin: v.IDENTITY_ORIGIN };
}
export function onboardingMount() {
	mount ??= create(serverConfig());
	return mount;
}

export async function onboardingEntry(session: Awaited<ReturnType<typeof getViewer>>) {
	const m = onboardingMount();
	const entry = await readOnboardingEntry(m.db, m.producer, session, session.authority, session.verified);
	if (entry.kind !== "confirm_email" || session.status === "unauthenticated") return entry;
	return { ...entry, email: session.email, from: serverConfig().IDENTITY_MAIL_FROM, ...(await requestMailDelay()) };
}

export async function codeLinkFor(session: Awaited<ReturnType<typeof getViewer>>) {
	if (session.status === "unauthenticated") return null;
	return (await pendingCodeLink(onboardingMount().db, session.accountId))?.organizationName ?? null;
}

export async function provisionOrganizationFor(session: Awaited<ReturnType<typeof getViewer>>) {
	if (session.status !== "pending_domain" || !session.verified) return false;
	return (await provisionOrganization(onboardingMount().db, session.sessionId)) === "active";
}

export async function nameOrganizationFor(
	session: Awaited<ReturnType<typeof getViewer>>,
	input: unknown,
): Promise<"ok" | "invalid" | "unavailable"> {
	if (session.status === "unauthenticated" || !session.verified) return "unavailable";
	if (session.status !== "pending_domain") return organizationSeatOf(session.authority) ? "ok" : "unavailable";
	const named = await nameOrganization(onboardingMount().db, session.sessionId, input);
	return named === "invalid" ? "invalid" : named === "active" ? "ok" : "unavailable";
}

export type DiscoverySteps = z.infer<typeof c.discoverySteps>;
export async function discoverySteps(session: Awaited<ReturnType<typeof getViewer>>): Promise<DiscoverySteps | null> {
	if (!session.authority) return null;
	const m = onboardingMount();
	const read = await readDiscoverySteps(m.db, m.producer, session.authority);
	return read.status === "ok" ? read.value : null;
}

const refusal = (code: "unavailable" | "invalid_input"): Reply => ({
	status: "refused",
	error: c.onboardingError.parse({ code, details: {}, correlationId: crypto.randomUUID(), retry: "never" }),
});

export async function onboardingCommand(op: Op, input: unknown): Promise<Reply> {
	const m = onboardingMount();
	const s = await getViewer();
	if (s.status === "unauthenticated") return refusal("unavailable");
	const write = (selected: OnboardingWriteContext["selected"]): OnboardingWriteContext => ({
		session: s.sessionId,
		selected,
	});
	const account = write({ kind: "account", id: s.accountId });
	const p = m.producer;
	const run = (context: OnboardingWriteContext, body: (tx: WriteTx) => Promise<Reply>) =>
		withOnboardingWrite(m.db, s.authority ?? undefined, context, body);
	switch (op) {
		case "createPlant": {
			const q = c.createPlantRequest.safeParse(input);
			return q.success ? run(account, (tx) => p.createPlant(tx, account, q.data)) : refusal("invalid_input");
		}
		case "createDiscovery": {
			const q = c.createDiscoveryRequest.safeParse(input);
			return q.success ? run(account, (tx) => p.createDiscovery(tx, account, q.data)) : refusal("invalid_input");
		}
		case "convertDiscovery": {
			const q = c.convertDiscoveryRequest.safeParse(input);
			return q.success ? run(account, (tx) => p.convertDiscovery(tx, account, q.data)) : refusal("invalid_input");
		}
		case "setDiscoveryStep": {
			const q = c.setDiscoveryStepRequest.safeParse(input);
			return q.success ? run(account, (tx) => p.setDiscoveryStep(tx, account, q.data)) : refusal("invalid_input");
		}
	}
	const context = s.authority?.actor.context;
	if (context?.kind !== "seat" || context.owner.kind !== "plant") return refusal("unavailable");
	const plant = write(context.owner);
	switch (op) {
		case "declareJourney": {
			const q = c.declareJourneyRequest.safeParse(input);
			return q.success ? run(plant, (tx) => p.declareJourney(tx, plant, q.data)) : refusal("invalid_input");
		}
		case "answerLead": {
			const q = c.answerLeadRequest.safeParse(input);
			return q.success ? run(plant, (tx) => p.answerLead(tx, plant, q.data)) : refusal("invalid_input");
		}
		case "complete": {
			const q = c.completeOnboardingRequest.safeParse(input);
			return q.success ? run(plant, (tx) => p.complete(tx, plant, q.data)) : refusal("invalid_input");
		}
	}
}
