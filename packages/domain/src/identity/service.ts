import {
	identityError,
	invalidSessionReturn,
	invitationCode,
	invitationCodeContext,
	LANDING_ROUTE,
	landingFor,
	passwordRecoveryRequest,
	passwordRecoveryResult,
	recoverPasswordRequest,
	registrationOptions,
	registrationRequest,
	registrationResult,
	registrationStatus,
	resumeRegistrationRequest,
	safeReturn,
	seatInvitationAcceptedResult,
	selfSessionRequest,
	sessionResult,
	signInRequest,
	startedOverResult,
	verifyEmailRequest,
	type InvitationCodeContext,
} from "@everyfield/contracts/identity";
import type { Database, Transaction } from "@everyfield/db/client";
import { and, eq, gt, sql } from "@everyfield/db/query";
import * as tables from "@everyfield/db/tables";
import type { BetterAuthPlugin } from "better-auth";
import { verifyPassword } from "better-auth/crypto";
import { createHash, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import "server-only";
import { z } from "zod";
import { mailDelay, readSwitches } from "../flags/index.ts";
import { logFailure } from "../log.ts";
import { protectedTemplate } from "../jobs/templates.ts";
import { readBoundedBody } from "../operations/body.ts";
import { identityAuth } from "./auth.ts";
import { attemptBudget, deny, identityRefusals, transaction } from "./budget.ts";
import { createEarlyAccess } from "./early-access.ts";
import { invitationRefusals } from "./invitation-core.ts";
import type { createInvitationService } from "./invitations.ts";
import { provisionOrganization } from "./organization.ts";
import {
	attachOrganizationCode,
	claimOrganizationCode,
	describeOrganizationCode,
	releaseOrganizationCode,
} from "../organizations/codes.ts";
import { lookupIdentityAccount, readIdentityAccount, readIdentitySession, userRow } from "./reads.ts";
import { verificationLinkOf } from "./verification-link.ts";

export type IdentityMail = {
	accountId: string;
	address: string;
	purpose: "password_reset" | "email_verification";
	logicalKey: string;
	subject: string;
	text: string;
	html?: string;
};
export type IdentityConfig = {
	db: Database;
	authDb: Database;
	admissionDb: Database;
	origin: string;
	secret: string;
	scheduleDelivery: (work: () => Promise<void>) => void;
	trustedIp: (request: Request) => string | null;
	enqueueMail: (tx: Transaction, mail: IdentityMail) => Promise<string>;
	diagnostic: (value: { correlationId: string; outcome: "unknown" | "reporting_pending" | "delivery_failed" }) => void;
	invitations?: ReturnType<typeof createInvitationService>;
	plugins?: BetterAuthPlugin[];
	signup: "invite_only" | "open";
};

const headers = {
	"Cache-Control": "private, no-store",
	"Referrer-Policy": "no-referrer",
	"X-Content-Type-Options": "nosniff",
};
const json = (value: unknown, status = 200) => Response.json(value, { status, headers });
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const HTTP_STATUS = {
	invalid_input: 422,
	access_denied: 403,
	unavailable: 503,
	invalid_subject: 422,
	conflict: 409,
	temporary: 503,
	unknown: 503,
	unauthenticated: 401,
	invalid_credentials: 401,
	invalid_proof: 400,
	rate_limited: 429,
	invalid_code: 400,
	admission_unavailable: 503,
	idempotency_conflict: 409,
} satisfies Record<z.output<typeof identityError>["code"], number>;

export function createIdentityService(config: IdentityConfig) {
	const origin = new URL(config.origin).origin;
	if (origin !== config.origin) throw Error("canonical_origin_required");
	const budget = attemptBudget(config.admissionDb, config.secret);
	const auth = identityAuth({ db: config.authDb, origin, secret: config.secret, deliver, plugins: config.plugins });

	const earlyAccess = createEarlyAccess(config.db);

	async function lookupCode(code: z.output<typeof invitationCode>): Promise<InvitationCodeContext | null> {
		const seat = await config.invitations?.describeCode(code);
		if (seat?.description.status === "pending" && seat.zone !== null)
			return { status: "seat", code, description: seat.description, zone: seat.zone };
		if (await earlyAccess.usableCode(code)) return { status: "early_access", code };
		const organizationName = await describeOrganizationCode(config.db, code);
		return organizationName ? { status: "organization", code, organizationName } : null;
	}
	async function seatOf(code: z.output<typeof invitationCode>) {
		const seat = await config.invitations?.describeCode(code, { zone: false });
		return seat?.description.status === "pending" ? seat.description : null;
	}
	const codeClaims = {
		early_access: earlyAccess,
		organization: {
			claim: (code: z.output<typeof invitationCode>) => claimOrganizationCode(config.db, code),
			attach: (claim: string, account: string) => attachOrganizationCode(config.db, claim, account),
			release: (claim: string) => releaseOrganizationCode(config.db, claim),
		},
	};
	async function admissionOf(code: z.output<typeof invitationCode>) {
		if (await earlyAccess.usableCode(code)) return { kind: "early_access", code } as const;
		return (await describeOrganizationCode(config.db, code)) ? ({ kind: "organization", code } as const) : null;
	}
	async function spendGuess<T>(
		raw: string,
		ip: string | null,
		find: (code: z.output<typeof invitationCode>) => Promise<T | null>,
	): Promise<{ status: "rate_limited"; retryAt: string } | { status: "invalid" } | { status: "found"; value: T }> {
		let reservation: Awaited<ReturnType<typeof budget.reserve>>;
		try {
			reservation = await budget.reserve("invitation_code", null, ip);
		} catch (error) {
			if (!(error instanceof identityRefusals.Refusal)) throw error;
			const retryAt = z.object({ retryAt: z.string() }).safeParse(error.details);
			return {
				status: "rate_limited",
				retryAt: retryAt.success ? retryAt.data.retryAt : new Date(Date.now() + 3600_000).toISOString(),
			};
		}
		const code = invitationCode.safeParse(raw);
		const value = code.success ? await find(code.data) : null;
		if (value !== null) {
			await budget.release(reservation);
			return { status: "found", value };
		}
		await budget.finish(reservation, false);
		return { status: "invalid" };
	}
	async function resolveCode(raw: string, ip: string | null): Promise<InvitationCodeContext> {
		const found = await spendGuess(raw, ip, lookupCode);
		return invitationCodeContext.parse(found.status === "found" ? found.value : found);
	}
	async function describeProof(proof: string, ip: string | null) {
		if (!config.invitations) return null;
		if (!invitationCode.safeParse(proof).success) return config.invitations.describe({ proof });
		const found = await spendGuess(proof, ip, seatOf);
		return found.status === "found" ? found.value : null;
	}
	async function guessed<T>(proof: string, ip: string | null, attempt: () => Promise<T>): Promise<T> {
		const code = invitationCode.safeParse(proof);
		if (!code.success) return attempt();
		const reservation = await budget.reserve("invitation_code", null, ip);
		try {
			const result = await attempt();
			await budget.release(reservation);
			return result;
		} catch (error) {
			if (await config.invitations?.readLiveCode(code.data)) await budget.release(reservation);
			else await budget.finish(reservation, false);
			throw error;
		}
	}
	async function admitCode<T>(
		raw: string,
		ip: string | null,
		find: (code: z.output<typeof invitationCode>) => Promise<T | null>,
	): Promise<T> {
		const found = await spendGuess(raw, ip, find);
		if (found.status === "rate_limited") deny("rate_limited", { retryAt: found.retryAt });
		if (found.status !== "found") deny("invalid_code");
		return found.value;
	}

	const account = (authUser: string) => readIdentityAccount(config.db, authUser);
	const readVerificationLink = (proof: string) => verificationLinkOf(config.authDb, config.secret, proof);

	async function pending(
		authUser: string,
		kind: (typeof tables.account.$inferInsert)["registration_kind"],
		intent: string | null,
		organizationName: string | null,
	) {
		return transaction(config.db, async (tx) => {
			const [inserted] = await tx
				.insert(tables.account)
				.values({
					auth_user_id: authUser,
					registration_state: "pending_domain",
					registration_kind: kind,
					registration_digest: intent,
					registration_organization_name: organizationName,
				})
				.onConflictDoNothing({ target: [tables.account.auth_user_id] })
				.returning();
			const row =
				inserted ?? (await tx.select().from(tables.account).where(eq(tables.account.auth_user_id, authUser)))[0];
			return userRow.parse(row);
		});
	}
	async function deliver(user: { id: string; email: string }, purpose: IdentityMail["purpose"], token: string) {
		const correlationId = randomUUID();
		try {
			const a = await account(user.id);
			if (!a) throw Error("account_unavailable");
			const url = new URL(purpose === "password_reset" ? "/reset-password" : "/verify-email", origin);
			url.searchParams.set("token", token);
			const content = protectedTemplate({ purpose, url: url.href }, origin);
			await transaction(config.db, (tx) =>
				config.enqueueMail(tx, {
					accountId: a.id,
					address: user.email,
					purpose,
					logicalKey: `${purpose}/${correlationId}`,
					...content,
				}),
			);
		} catch {
			config.diagnostic({ correlationId, outcome: "delivery_failed" });
		}
	}
	async function call(request: Request, path: string, body?: unknown) {
		const h = new Headers({ origin, "content-type": "application/json" });
		const cookie = request.headers.get("cookie");
		if (cookie) h.set("cookie", cookie);
		try {
			return await auth.handler(
				new Request(`${origin}/api/auth/${path}`, {
					method: body === undefined ? "GET" : "POST",
					headers: h,
					...(body === undefined ? {} : { body: JSON.stringify(body) }),
				}),
			);
		} catch (error) {
			logFailure({ component: "identity", event: "auth_request_failed" }, error);
			return new Response(null, { status: 500 });
		}
	}
	function later(path: "request-password-reset" | "send-verification-email", email: string, correlationId: string) {
		try {
			config.scheduleDelivery(async () => {
				try {
					const result = await call(new Request(`${origin}/api/auth/${path}`), path, {
						email,
						...(path === "request-password-reset"
							? { redirectTo: `${origin}/reset-password` }
							: { callbackURL: LANDING_ROUTE }),
					});
					await result.body?.cancel();
					if (!result.ok) config.diagnostic({ correlationId, outcome: "delivery_failed" });
				} catch {
					config.diagnostic({ correlationId, outcome: "delivery_failed" });
				}
			});
		} catch {
			config.diagnostic({ correlationId, outcome: "delivery_failed" });
		}
	}
	async function session(request: Request) {
		const response = await call(request, "get-session");
		if (!response.ok) deny("unavailable");
		const raw: unknown = await response.json();
		if (!raw)
			return {
				response,
				authUser: null,
				value: { status: "unauthenticated" } satisfies z.output<typeof sessionResult>,
			};
		const s = z
			.object({ user: z.object({ id: z.uuid() }), session: z.object({ id: z.uuid(), expiresAt: z.coerce.date() }) })
			.parse(raw);
		return { response, authUser: s.user.id, value: await readIdentitySession(config.db, s) };
	}
	async function passwordSignIn(
		request: Request,
		email: string,
		password: string,
		ip: string | null,
		created: string | null,
	): Promise<{ status: "signed_in"; response: Response } | { status: "deletion_scheduled" }> {
		const reservation = await budget.reserve("login", email, ip);
		const result = await call(request, "sign-in/email", { email, password });
		if (!result.ok) {
			await budget.finish(reservation, false);
			deny("invalid_credentials");
		}
		const resultBody = z.object({ token: z.string(), user: z.object({ id: z.uuid() }) }).parse(await result.json());
		try {
			await budget.finish(reservation, true);
			if (created === resultBody.user.id) return { status: "signed_in", response: result };
			const found = await lookupIdentityAccount(config.db, resultBody.user.id);
			if (found?.blocked) {
				await config.authDb.delete(tables.auth_session).where(eq(tables.auth_session.token, resultBody.token));
				if (!found.scheduled) deny("unauthenticated");
				return { status: "deletion_scheduled" };
			}
			if (!found) {
				const native = await config.authDb
					.select({ email: tables.auth_user.email, created_at: tables.auth_user.created_at })
					.from(tables.auth_user)
					.where(eq(tables.auth_user.id, resultBody.user.id));
				const u = z.object({ email: z.email(), created_at: z.date() }).parse(native[0]);
				const saved = await budget.registrationIntent(u.email, u.created_at);
				if (!saved) return { status: "signed_in", response: result };
				const intent = z
					.object({
						kind: z.enum(["planter", "discovery", "sending_church", "network"]),
						intent: z.string().regex(/^[a-f0-9]{64}$/),
						organizationName: z.string().nullable().default(null),
					})
					.parse(JSON.parse(saved));
				await pending(resultBody.user.id, intent.kind, intent.intent, intent.organizationName);
			}
			return { status: "signed_in", response: result };
		} catch (error) {
			await config.authDb.delete(tables.auth_session).where(eq(tables.auth_session.token, resultBody.token));
			throw error;
		}
	}
	async function registeredSignIn(
		request: Request,
		email: string,
		password: string,
		ip: string | null,
		created: string | null,
		correlationId: string,
	): Promise<Response> {
		try {
			const signedIn = await passwordSignIn(request, email, password, ip, created);
			if (signedIn.status === "deletion_scheduled") return json({ status: "sign_in_required", refusal: null });
			const next = created ? landingFor({ status: "pending_domain", plant: "none" }) : LANDING_ROUTE;
			return cookies(
				json({ status: "signed_in", next } satisfies z.output<typeof registrationResult>),
				signedIn.response,
			);
		} catch (error) {
			const code = error instanceof identityRefusals.Refusal ? error.code : "unavailable";
			if (code === "invalid_credentials" || code === "unauthenticated")
				return json({ status: "sign_in_required", refusal: null });
			if (code === "unavailable") config.diagnostic({ correlationId, outcome: "unknown" });
			const details = error instanceof identityRefusals.Refusal ? error.details : {};
			return json({
				status: "sign_in_required",
				refusal: identityRefusals.refused(code, details, correlationId).error,
			} satisfies z.output<typeof registrationResult>);
		}
	}
	function cookies(result: Response, source: Response) {
		for (const value of source.headers.getSetCookie()) result.headers.append("set-cookie", value);
		return result;
	}
	async function bodyBytes(request: Request) {
		if (request.headers.get("content-type")?.split(";")[0] !== "application/json" || !request.body)
			deny("invalid_input");
		return readBoundedBody(request, 24576).catch(() => deny("invalid_input"));
	}
	function jsonBody(bytes: Uint8Array): unknown {
		try {
			return JSON.parse(Buffer.from(bytes).toString("utf8"));
		} catch {
			deny("invalid_input");
		}
	}
	async function handle(request: Request): Promise<Response> {
		const correlationId = randomUUID();
		try {
			const url = new URL(request.url),
				path = url.pathname.replace(/^\/api\/auth\//, "");
			if (request.headers.get("host") !== new URL(origin).host) deny("access_denied");
			const gets = ["get-session", "registration-status", "registration-options", "recover-invalid-session"];
			const posts = [
				"register",
				"sign-in/email",
				"sign-out",
				"request-password-reset",
				"reset-password",
				"verify-email",
				"send-verification-email",
				"revoke-other-sessions",
				"start-over",
				"resume-registration",
			];
			if (!(request.method === "GET" ? gets : request.method === "POST" ? posts : []).includes(path))
				return json({ code: "unavailable" }, 404);
			if (request.method === "GET") {
				if (path === "registration-options") {
					const proof = url.searchParams.get("invitationProof");
					const supplied = config.trustedIp(request);
					const invitation = proof ? await describeProof(proof, supplied && isIP(supplied) ? supplied : null) : null;
					const subject = invitation?.status === "pending" ? invitation.subject : null;
					const kind =
						subject?.purpose === "seat"
							? subject.workspace.kind === "plant"
								? "plant_precreation"
								: subject.workspace.organizationKind === "sending_network"
									? "sending_network"
									: "sending_church"
							: "discovery";
					return json({
						mode: config.signup,
						kinds:
							invitation?.status === "pending"
								? [kind]
								: ["plant_precreation", "discovery", "sending_church", "sending_network"],
						invitation:
							invitation?.status === "pending"
								? { status: "invitation", kind, organizationName: invitation.workspaceName }
								: { status: "unavailable" },
					} satisfies z.output<typeof registrationOptions>);
				}
				if (path === "recover-invalid-session")
					return json({ next: invalidSessionReturn(url.searchParams.get("returnTo")) });
				const s = await session(request);
				if (path === "registration-status") {
					if (s.value.status === "unauthenticated") deny("unauthenticated");
					return cookies(
						json({ status: s.value.status, accountId: s.value.accountId } satisfies z.output<
							typeof registrationStatus
						>),
						s.response,
					);
				}
				return cookies(json(s.value), s.response);
			}
			if (request.headers.get("origin") !== origin) deny("access_denied");
			const suppliedIp = config.trustedIp(request),
				ip = suppliedIp && isIP(suppliedIp) ? suppliedIp : null;
			const registration = path === "register" ? await budget.reserve("registration", null, ip) : null;
			const bytes = await bodyBytes(request);
			if (!bytes) return json(identityRefusals.refused("invalid_input", {}, correlationId).error, 413);
			const input = jsonBody(bytes);
			if (path === "register") {
				const v = registrationRequest.parse(input);
				const invitation =
					v.kind !== "invitation"
						? null
						: invitationCode.safeParse(v.invitationProof).success
							? await admitCode(v.invitationProof, ip, seatOf)
							: await describeProof(v.invitationProof, ip);
				if (
					v.kind === "invitation" &&
					(invitation?.status !== "pending" ||
						!(await config.invitations?.registrationEligible(v.invitationProof, v.email)))
				)
					return registeredSignIn(request, v.email, v.password, ip, null, correlationId);
				const admitted =
					v.kind !== "invitation" && (config.signup === "invite_only" || v.code !== undefined)
						? await admitCode(v.code ?? "", ip, admissionOf)
						: null;
				if (admitted?.kind === "organization" && v.kind !== "plant_precreation" && v.kind !== "discovery")
					deny("invalid_input");
				const claims = admitted ? codeClaims[admitted.kind] : null;
				const kind =
					v.kind === "invitation"
						? invitation?.status === "pending" && invitation.subject.purpose === "seat"
							? invitation.subject.workspace.kind === "plant"
								? "planter"
								: invitation.subject.workspace.organizationKind === "sending_network"
									? "network"
									: "sending_church"
							: "discovery"
						: v.kind === "plant_precreation"
							? "planter"
							: v.kind === "sending_network"
								? "network"
								: v.kind;
				const intent = digest(
					JSON.stringify({
						kind: v.kind,
						...(v.kind === "invitation" ? { invitationDigest: digest(v.invitationProof) } : {}),
						name: v.name,
						...("organizationName" in v ? { organizationName: v.organizationName } : {}),
					}),
				);
				const organizationName = "organizationName" in v ? v.organizationName : null;
				if (registration) await budget.rememberRegistration(registration.id, v.email, kind, intent, organizationName);
				const native = await call(request, "get-session");
				const self = z.object({ user: z.object({ id: z.uuid(), email: z.email() }) }).safeParse(await native.json());
				if (self.success && self.data.user.email === v.email) {
					try {
						await pending(self.data.user.id, kind, intent, organizationName);
					} catch {
						config.diagnostic({ correlationId, outcome: "reporting_pending" });
					}
					if (registration) await budget.finish(registration, true);
					return registeredSignIn(request, v.email, v.password, ip, null, correlationId);
				}
				const claim = admitted && claims ? await claims.claim(admitted.code) : null;
				if (admitted && !claim) deny("invalid_code");
				const result = await call(request, "sign-up/email", { email: v.email, name: v.name, password: v.password });
				let used: string | null = null;
				if (result.ok) {
					const created = z.object({ user: z.object({ id: z.uuid() }) }).safeParse(await result.json());
					const row = await config.authDb
						.select({ id: tables.auth_user.id })
						.from(tables.auth_user)
						.where(eq(tables.auth_user.email, v.email));
					if (row[0]) {
						try {
							const account = await pending(z.uuid().parse(row[0].id), kind, intent, organizationName);
							if (created.success && created.data.user.id === row[0].id) {
								if (claim) await claims?.attach(claim, account.id);
								used = row[0].id;
								later("send-verification-email", v.email, correlationId);
							}
						} catch {
							config.diagnostic({ correlationId, outcome: "reporting_pending" });
						}
					}
				} else config.diagnostic({ correlationId, outcome: "unknown" });
				if (claim && !used) await claims?.release(claim);
				if (registration) await budget.finish(registration, true);
				return registeredSignIn(request, v.email, v.password, ip, used, correlationId);
			}
			if (path === "sign-in/email") {
				const v = signInRequest.parse(input);
				const signedIn = await passwordSignIn(request, v.email, v.password, ip, null);
				if (signedIn.status === "deletion_scheduled") return json(signedIn);
				return cookies(json({ status: "signed_in", returnTo: safeReturn(v.returnTo) }), signedIn.response);
			}
			if (path === "request-password-reset" || path === "send-verification-email") {
				const v = passwordRecoveryRequest.parse(input);
				const reservation = await budget.reserve("reset", v.email, ip);
				await budget.finish(reservation, true);
				later(path, v.email, correlationId);
				return json({
					status: "accepted",
					...(await mailDelay(() => readSwitches(config.db))),
				} satisfies z.output<typeof passwordRecoveryResult>);
			}
			if (path === "reset-password") {
				const v = recoverPasswordRequest.parse(input);
				const proof = await config.authDb
					.select({ value: tables.auth_verification.value })
					.from(tables.auth_verification)
					.where(
						and(
							eq(tables.auth_verification.identifier, `reset-password:${v.proof}`),
							gt(
								tables.auth_verification.expires_at,
								sql<Date>`clock_timestamp()`.mapWith((value: string) => new Date(value)),
							),
						),
					);
				const [found] = proof;
				if (!found) deny("invalid_proof");
				const authUser = z.uuid().parse(found.value),
					a = await account(authUser);
				if (!a) deny("invalid_proof");
				const credential = await config.authDb
					.select({ password_hash: tables.auth_account.password_hash })
					.from(tables.auth_account)
					.where(and(eq(tables.auth_account.user_id, authUser), eq(tables.auth_account.provider_id, "credential")));
				const hash = z.string().parse(credential[0]?.password_hash);
				if (await verifyPassword({ hash, password: v.newPassword })) deny("invalid_input");
				await event(a.id, correlationId, "identity.credential_observed");
				let result: Response;
				try {
					result = await call(request, path, { token: v.proof, newPassword: v.newPassword });
				} catch {
					config.diagnostic({ correlationId, outcome: "unknown" });
					deny("unavailable");
				}
				if (!result.ok) {
					if (result.status >= 500) {
						config.diagnostic({ correlationId, outcome: "unknown" });
						deny("unavailable");
					}
					deny("invalid_proof");
				}
				try {
					const user = await config.authDb
						.select({ email: tables.auth_user.email })
						.from(tables.auth_user)
						.where(eq(tables.auth_user.id, authUser));
					await transaction(config.db, async (tx) => {
						await event(a.id, `${correlationId}/success`, "identity.credential_changed", tx);
						await config.enqueueMail(tx, {
							accountId: a.id,
							address: z.email().parse(user[0]?.email),
							purpose: "password_reset",
							logicalKey: `password_reset/outcome/${correlationId}`,
							subject: "Your password was reset",
							text: "Your Everyfield password was reset. Sign in with your new password. If this was not you, request password recovery.",
						});
					});
				} catch {
					config.diagnostic({ correlationId, outcome: "reporting_pending" });
				}
				return json({ status: "password_reset", next: "sign_in" });
			}
			if (path === "verify-email") {
				const v = verifyEmailRequest.parse(input),
					link = await readVerificationLink(v.proof);
				if (link.status === "already_confirmed") return json({ status: "already_confirmed" });
				if (link.status !== "unused") deny("invalid_proof");
				const response = await call(request, `verify-email?token=${encodeURIComponent(v.proof)}`);
				if (!response.ok) deny("invalid_proof");
				return json({ status: "email_verified" });
			}
			if (path === "sign-out") {
				selfSessionRequest.parse(input);
				const response = await call(request, path, {});
				if (!response.ok) deny("unavailable");
				return cookies(json({ status: "signed_out" }), response);
			}
			const s = await session(request);
			if (s.value.status === "unauthenticated") deny("unauthenticated");
			if (path === "revoke-other-sessions") {
				selfSessionRequest.parse(input);
				const response = await call(request, path, {});
				if (!response.ok) deny("unauthenticated");
				return cookies(json({ status: "other_sessions_revoked" }), s.response);
			}
			if (path === "start-over") {
				selfSessionRequest.parse(input);
				const [user] = await config.authDb
					.select({ verified: tables.auth_user.email_verified })
					.from(tables.auth_user)
					.where(eq(tables.auth_user.id, z.uuid().parse(s.authUser)));
				const code = user?.verified === false ? await earlyAccess.releaseAccount(s.value.accountId) : null;
				const response = await call(request, "sign-out", {});
				if (!response.ok) deny("unavailable");
				return cookies(json({ status: "signed_out", code } satisfies z.input<typeof startedOverResult>), response);
			}
			const v = resumeRegistrationRequest.parse(input);
			if (v.invitationProof) {
				const invitations = config.invitations ?? deny("unavailable");
				const { sessionId } = s.value,
					proof = v.invitationProof;
				const accepted = seatInvitationAcceptedResult.parse(
					await guessed(proof, ip, () => invitations.resume(sessionId, proof, v.requestKey)),
				);
				return cookies(
					json({
						status: "active",
						accountId: accepted.accountId,
					} satisfies z.output<typeof registrationResult>),
					s.response,
				);
			}
			const state =
				s.value.status === "pending_domain" ? await provisionOrganization(config.db, s.value.sessionId) : null;
			return cookies(
				json({
					status: state ?? s.value.status,
					accountId: s.value.accountId,
				} satisfies z.output<typeof registrationStatus>),
				s.response,
			);
		} catch (error) {
			if (error instanceof invitationRefusals.Refusal) {
				const refusal = invitationRefusals.refusalOf(error).error;
				return json(refusal, refusal.code === "temporary" ? 503 : 400);
			}
			const { error: refusal } =
				error instanceof identityRefusals.Refusal
					? identityRefusals.refused(error.code, error.details, correlationId)
					: identityRefusals.refused(error instanceof z.ZodError ? "invalid_input" : "unavailable", {}, correlationId);
			if (refusal.code === "unavailable") config.diagnostic({ correlationId, outcome: "unknown" });
			return json(refusal, HTTP_STATUS[refusal.code]);
		}
	}
	async function event(
		id: string,
		key: string,
		action: "identity.credential_observed" | "identity.credential_changed",
		tx?: Transaction,
	) {
		const result = await (tx ?? config.db)
			.insert(tables.audit_event)
			.values({
				tenant_id: id,
				subject_id: id,
				actor_id: id,
				kind: "outcome",
				occurred_at: sql<Date>`clock_timestamp()`.mapWith((value: string) => new Date(value)),
				recorded_at: sql<Date>`clock_timestamp()`.mapWith((value: string) => new Date(value)),
				event_key: key,
				action: action,
			})
			.returning({ id: tables.audit_event.id });
		return z.uuid().parse(result[0]?.id);
	}
	return { handle, auth, readVerificationLink, resolveCode, earlyAccess };
}
