import "server-only";
import { asLogId, logLine } from "@everyfield/domain/log";
import { nextCookies } from "better-auth/next-js";
import { after } from "next/server";
import { createHmac } from "node:crypto";
import { endEmailChangeProofOnSessionChange } from "../email-change-proof.ts";
import { answerWithLinkProof } from "../link-proof.ts";
import { database } from "../database";
import { serverConfig, serverEnv, signupMode, type ServerConfig } from "../config.ts";
import {
	authorizeAccountMail,
	createIdentityService,
	trustedIdentityIp,
	type IdentityConfig,
} from "@everyfield/domain/identity";
import { invitationService } from "../invitations";
import { createMailService, MAIL_PASSES, runDueMail, type MailPass, type MailTransport } from "@everyfield/domain/jobs";
import { trustsVercelForwardedFor } from "@everyfield/db/deployment";
import { loggedRoute, mutatingRoute } from "../platform/boundary.ts";

function identityMail(v: ServerConfig, transport?: MailTransport) {
	const addressKey = Buffer.from(v.IDENTITY_ADDRESS_KEY, "hex");
	return createMailService({
		db: database(v.IDENTITY_DATABASE_URL),
		encryptionKey: Buffer.from(v.IDENTITY_MAIL_KEY, "hex"),
		addressKey,
		from: v.IDENTITY_MAIL_FROM,
		origin: v.IDENTITY_ORIGIN,
		authorize: (tx, mail) =>
			authorizeAccountMail(tx, mail, (email) => createHmac("sha256", addressKey).update(email).digest("hex")),
		transport,
	});
}

function identityMailQueue(v: ServerConfig): IdentityConfig["enqueueMail"] {
	const mail = identityMail(v);
	return (tx, m) =>
		mail.enqueue(tx, {
			owner: { kind: "account", id: m.accountId },
			purpose: m.purpose,
			logicalKey: m.logicalKey,
			recipient: m.accountId,
			address: m.address,
			content: { subject: m.subject, text: m.text, html: m.html },
			operation: null,
			notice: null,
			eligibleAt: new Date().toISOString(),
		});
}

export const identityMailEnqueue = (): IdentityConfig["enqueueMail"] => identityMailQueue(serverConfig());

export function identityMailPass(transport: MailTransport): MailPass {
	const v = serverConfig();
	const db = database(v.IDENTITY_DATABASE_URL),
		mail = identityMail(v, transport);
	return (limit, until) => runDueMail(db, mail, MAIL_PASSES.identity, limit, until);
}

let service: ReturnType<typeof createIdentityService> | undefined;
function identityMount() {
	if (!service) {
		const v = serverConfig(),
			db = database(v.IDENTITY_DATABASE_URL),
			authDb = database(v.IDENTITY_AUTH_DATABASE_URL),
			admissionDb = db;
		service = createIdentityService({
			db,
			authDb,
			admissionDb,
			plugins: [nextCookies()],
			scheduleDelivery: after,
			origin: v.IDENTITY_ORIGIN,
			secret: v.IDENTITY_SECRET,
			trustedIp: (request) => trustedIdentityIp(request, trustsVercelForwardedFor(serverEnv())),
			enqueueMail: identityMailQueue(v),
			diagnostic: (value) => logLine({ component: "identity", ...value, correlationId: asLogId(value.correlationId) }),
			invitations: invitationService(),
			signup: signupMode(),
		});
	}
	return service;
}

export const identityHandler = loggedRoute((request: Request): Promise<Response> => identityMount().handle(request));

export const readVerificationLink = (proof: string) => identityMount().readVerificationLink(proof);

export const resolveInvitationCode = (code: string, request: { headers: Pick<Headers, "get"> }) =>
	identityMount().resolveCode(code, trustedIdentityIp(request, trustsVercelForwardedFor(serverEnv())));

export const earlyAccessInvitations = () => identityMount().earlyAccess;

export function requestAuth() {
	return identityMount().auth;
}

export const identityWrite = mutatingRoute(async (request: Request) =>
	endEmailChangeProofOnSessionChange(request, await answerWithLinkProof(request, identityHandler)),
);
