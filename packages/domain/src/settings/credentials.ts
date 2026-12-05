import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { and, desc, eq, inArray, isNull, sql, type SQLWrapper } from "@everyfield/db/query";
import * as t from "@everyfield/db/tables";
import type { Database, Transaction } from "@everyfield/db/client";
import { credentialOutcome, type CredentialOutcome } from "@everyfield/contracts/identity";
import * as n from "@everyfield/contracts/settings/native";
import { pendingEmailChange, type PendingEmailChange } from "@everyfield/contracts/settings";
import type { CredentialProducer, SettingsContext } from "@everyfield/contracts/settings/server";
import { mailDelay, readSwitches } from "../flags/index.ts";
import { identityAuth } from "../identity/auth.ts";
import { executeWrites, gatedTransaction } from "../operations/writes.ts";
import { attemptBudget, identityRefusals } from "../identity/budget.ts";
import { writeVisibility } from "../access/session.ts";
import { now, hash, deny, Refusal, recover, parse } from "./core.ts";
import { issueAccountDeletionSession, issueRestrictedDeletionSession } from "./deletion.ts";
export interface CredentialConfig {
	db: Database;
	authDb: Database;
	admissionDb: Database;
	origin: string;
	secret: string;
	request(ctx: SettingsContext): Promise<{
		request: Request;
		trustedIp: string | null;
		viewer: { accountId: string; email: string; verified: boolean } | null;
	}>;
	later?(work: () => Promise<unknown>): void;
	diagnostic(value: { correlationId: string; outcome: "reporting_pending" }): void;
	responseCookies(ctx: SettingsContext, cookies: string[]): Promise<void>;
	deliverVerification(
		tx: Transaction,
		input: { accountId: string; address: string; token: string },
		writes: SQLWrapper[],
	): Promise<void>;
	securityNotice(
		tx: Pick<Transaction, "insert">,
		input: { accountId: string; address: string; action: "password_changed" | "email_changed"; correlationId: string },
		writes: SQLWrapper[],
	): Promise<string>;
}
type OpenDeletion = (
	raw: unknown,
	trustedIp: string | null,
) => Promise<
	| {
			status: "ok";
			value: {
				session: Awaited<ReturnType<typeof issueRestrictedDeletionSession>>;
				subject: z.infer<typeof n.deletionSubject>;
				requestId: string;
			};
	  }
	| { status: "refused"; code: InstanceType<typeof Refusal>["code"] }
>;
export function createAccountCredentials(config: CredentialConfig): CredentialProducer & {
	openAccountDeletion: OpenDeletion;
	openWorkspaceDeletion: OpenDeletion;
	openOrganizationDeletion: OpenDeletion;
} {
	const budget = attemptBudget(config.admissionDb, config.secret);
	const delivered = new Map<string, PendingEmailChange>();
	const auth = identityAuth({
		db: config.authDb,
		origin: config.origin,
		secret: config.secret,
		emailChange: true,
		deliver: async (user, purpose, token) => {
			if (purpose !== "email_verification") throw Error("unsupported_credential_mail");
			await config.db.transaction(async (tx) => {
				const [account] = await tx
					.select({ id: t.account.id })
					.from(t.account)
					.where(eq(t.account.auth_user_id, user.id))
					.for("update");
				if (!account) deny("unavailable");
				await tx
					.update(t.identity_proof)
					.set({ superseded_at: now })
					.where(
						and(
							eq(t.identity_proof.account_id, account.id),
							eq(t.identity_proof.purpose, "email_change"),
							isNull(t.identity_proof.superseded_at),
							isNull(t.identity_proof.consumed_at),
						),
					);
				const requestId = randomUUID();
				const writes: SQLWrapper[] = [
					tx.insert(t.identity_proof).values({
						id: requestId,
						account_id: account.id,
						purpose: "email_change",
						token_hash: hash(token),
						proposed_email: user.email,
						expires_at: sql`clock_timestamp()+interval '24 hours'`,
					}),
				];
				await config.deliverVerification(tx, { accountId: account.id, address: user.email, token }, writes);
				await executeWrites(tx, writes);
				delivered.set(account.id, pendingEmailChange.parse({ requestId, email: user.email }));
			});
		},
	});
	async function prepare(ctx: SettingsContext) {
		const ingress = await config.request(ctx);
		if (
			new URL(ingress.request.url).origin !== config.origin ||
			ingress.request.headers.get("origin") !== config.origin
		)
			deny("unavailable");
		const viewer = ingress.viewer;
		if (!viewer?.verified || ctx.selected.kind !== "account" || ctx.selected.id !== viewer.accountId)
			deny("unavailable");
		return { account: { id: viewer.accountId }, principal: { email: viewer.email }, ingress };
	}
	function settle(reservation: Awaited<ReturnType<typeof budget.reserve>>, success: boolean) {
		const work = () => budget.finish(reservation, success).catch(() => undefined);
		if (config.later) config.later(work);
		else return work();
	}
	function reportingPending(
		accountId: string,
		action: "password_changed" | "email_changed",
		correlationId: string,
	): CredentialOutcome {
		config.diagnostic({ correlationId, outcome: "reporting_pending" });
		return credentialOutcome.parse({
			status: "succeeded",
			accountId,
			action,
			correlationId,
			reporting: { status: "pending_investigation" },
		});
	}
	async function recorded(
		accountId: string,
		address: string,
		action: "password_changed" | "email_changed",
		correlationId: string,
	): Promise<CredentialOutcome> {
		try {
			const db = config.db,
				eventId = randomUUID();
			const writes: SQLWrapper[] = [
				db.insert(t.audit_event).values({
					id: eventId,
					tenant_id: accountId,
					subject_id: accountId,
					actor_id: accountId,
					kind: "edit",
					action: action === "email_changed" ? "identity.email_changed" : "identity.credential_changed",
					occurred_at: now,
					recorded_at: now,
					event_key: correlationId,
				}),
			];
			const mailIntentId = await config.securityNotice(db, { accountId, address, action, correlationId }, writes);
			await executeWrites(db, writes);
			const reporting = { status: "recorded" as const, eventId, mailIntentId };
			return credentialOutcome.parse({ status: "succeeded", accountId, action, correlationId, reporting });
		} catch {
			return reportingPending(accountId, action, correlationId);
		}
	}
	async function unsentRequest(accountId: string, email: string) {
		return config.db.transaction(async (tx) => {
			const p = t.identity_proof;
			await tx
				.update(p)
				.set({ superseded_at: now })
				.where(
					and(
						eq(p.account_id, accountId),
						eq(p.purpose, "email_change"),
						isNull(p.superseded_at),
						isNull(p.consumed_at),
					),
				);
			const [row] = await tx
				.insert(p)
				.values({
					account_id: accountId,
					purpose: "email_change",
					token_hash: hash(randomBytes(32).toString("base64url")),
					proposed_email: email,
					expires_at: sql`clock_timestamp()+interval '24 hours'`,
				})
				.returning({ requestId: p.id, email: p.proposed_email });
			return pendingEmailChange.parse(row);
		});
	}
	async function openDeletion(kind: "account" | "plant" | "organization", raw: unknown, trustedIp: string | null) {
		try {
			const v = n.openAccountDeletionRequest.parse(raw);
			const reservation = await budget.reserve("login", v.email, trustedIp);
			const context = await auth.$context;
			const found = await context.internalAdapter.findUserByEmail(v.email, { includeAccounts: true });
			const stored = found?.accounts.find((a) => a.providerId === "credential")?.password;
			const valid = stored
				? await context.password.verify({ hash: stored, password: v.password })
				: !(await context.password.hash(v.password));
			const provenAt = await budget.finish(reservation, valid);
			if (!found || !provenAt) deny("proof_invalid");
			const opened = await gatedTransaction(config.db, async (tx) => {
				if (kind === "account") return issueAccountDeletionSession(tx, found.user.id, provenAt);
				const w = t.lifecycle_witness;
				const [current] = await tx
					.select({ account: t.account.id, subject: w.opaque_subject_id, requestId: w.request_id })
					.from(t.account)
					.innerJoin(
						w,
						and(
							eq(w.kind, kind),
							eq(w.requester_opaque_id, t.account.id),
							inArray(w.state, ["pending_deletion", "purging"]),
						),
					)
					.where(eq(t.account.auth_user_id, found.user.id))
					.orderBy(desc(w.requested_at))
					.limit(1);
				if (!current?.requestId) deny("proof_invalid");
				const subject = n.deletionSubject.parse({ kind, id: current.subject });
				const session = await issueRestrictedDeletionSession(
					tx,
					{ subject, requestId: current.requestId },
					async () => ({ accountId: current.account, provenAt }),
				);
				return { session, subject, requestId: current.requestId };
			});
			return { status: "ok" as const, value: opened };
		} catch (e) {
			if (e instanceof Refusal || e instanceof identityRefusals.Refusal || e instanceof z.ZodError)
				return { status: "refused" as const, code: e instanceof Refusal ? e.code : "proof_invalid" };
			throw e;
		}
	}
	return {
		requestEmailChange: async (ctx, raw) =>
			recover(async () => {
				const v = parse(n.requestEmailChange, raw);
				const a = await prepare(ctx);
				if (v.newEmail === a.principal.email) deny("invalid_input");
				const reservation = await budget
					.reserve("email_change", a.principal.email, a.ingress.trustedIp)
					.catch(() => deny("temporary"));
				delivered.delete(a.account.id);
				try {
					await auth.api.changeEmail({ headers: a.ingress.request.headers, body: { newEmail: v.newEmail } });
				} catch {
					await budget.release(reservation).catch(() => undefined);
					deny("unknown");
				}
				await settle(reservation, true);
				const sent = delivered.get(a.account.id);
				delivered.delete(a.account.id);
				const pending = sent?.email === v.newEmail ? sent : await unsentRequest(a.account.id, v.newEmail);
				return {
					status: "ok" as const,
					value: {
						status: "verification_requested" as const,
						pending,
						...(await mailDelay(() => readSwitches(config.db))),
					},
				};
			}),
		confirmEmailChange: async (ctx, raw) => {
			const correlationId = randomUUID();
			let committedAccount: string | undefined;
			try {
				const v = n.confirmEmailChange.parse(raw);
				const a = await prepare(ctx);
				const consumed = await config.db
					.update(t.identity_proof)
					.set({ consumed_at: now })
					.where(
						and(
							eq(t.identity_proof.account_id, a.account.id),
							eq(t.identity_proof.token_hash, hash(v.proof)),
							eq(t.identity_proof.purpose, "email_change"),
							isNull(t.identity_proof.superseded_at),
							isNull(t.identity_proof.consumed_at),
							sql`${t.identity_proof.expires_at}>clock_timestamp()`,
							writeVisibility(a.account.id, ctx.selected),
						),
					)
					.returning({ email: t.identity_proof.proposed_email });
				if (!consumed.length) {
					const r = await budget.reserve("email_change", a.principal.email, a.ingress.trustedIp);
					await budget.finish(r, false);
					deny("proof_invalid");
				}
				const changed = await auth.api
					.verifyEmail({ headers: a.ingress.request.headers, query: { token: v.proof }, asResponse: true })
					.catch((error: unknown) => {
						if (isRefused(error)) throw error;
						return null;
					});
				if (!changed?.ok) {
					if (changed && changed.status < 500) return credentialOutcome.parse({ status: "refused", correlationId });
					const holders = await config.authDb
						.select({ id: t.auth_user.id })
						.from(t.auth_user)
						.where(inArray(t.auth_user.email, [a.principal.email, ...consumed.flatMap((proof) => proof.email ?? [])]));
					return credentialOutcome.parse({ status: holders.length > 1 ? "refused" : "unknown", correlationId });
				}
				committedAccount = a.account.id;
				await config.responseCookies(ctx, changed.headers.getSetCookie());
				return await recorded(a.account.id, a.principal.email, "email_changed", correlationId);
			} catch (e) {
				if (committedAccount) return reportingPending(committedAccount, "email_changed", correlationId);
				return credentialOutcome.parse({
					status:
						e instanceof Refusal || e instanceof identityRefusals.Refusal || e instanceof z.ZodError || isRefused(e)
							? "refused"
							: "unknown",
					correlationId,
				});
			}
		},
		changePassword: async (ctx, raw) => {
			const correlationId = randomUUID();
			let reservation: Awaited<ReturnType<typeof budget.reserve>> | undefined;
			let committedAccount: string | undefined;
			try {
				const v = n.changePasswordRequest.parse(raw);
				const a = await prepare(ctx);
				reservation = await budget.reserve("password_change", a.principal.email, a.ingress.trustedIp);
				if (v.currentPassword === v.newPassword) {
					await auth.api.verifyPassword({ headers: a.ingress.request.headers, body: { password: v.currentPassword } });
					await budget.finish(reservation, false);
					return {
						status: "refused",
						correlationId: credentialOutcome.options[0].shape.correlationId.parse(correlationId),
					};
				}
				const changed = await auth.api.changePassword({
					headers: a.ingress.request.headers,
					body: { currentPassword: v.currentPassword, newPassword: v.newPassword, revokeOtherSessions: true },
					asResponse: true,
				});
				if (!changed.ok) {
					await budget.finish(reservation, false);
					return credentialOutcome.parse({ status: changed.status >= 500 ? "unknown" : "refused", correlationId });
				}
				committedAccount = a.account.id;
				await config.responseCookies(ctx, changed.headers.getSetCookie());
				await settle(reservation, true);
				return await recorded(a.account.id, a.principal.email, "password_changed", correlationId);
			} catch (e) {
				if (committedAccount) return reportingPending(committedAccount, "password_changed", correlationId);
				if (reservation) await budget.finish(reservation, false);
				return credentialOutcome.parse({
					status:
						e instanceof Refusal || e instanceof identityRefusals.Refusal || e instanceof z.ZodError || isRefused(e)
							? "refused"
							: "unknown",
					correlationId,
				});
			}
		},
		openAccountDeletion: (raw, trustedIp) => openDeletion("account", raw, trustedIp),
		openWorkspaceDeletion: (raw, trustedIp) => openDeletion("plant", raw, trustedIp),
		openOrganizationDeletion: (raw, trustedIp) => openDeletion("organization", raw, trustedIp),
	};
}
function isRefused(e: unknown) {
	return (
		typeof e === "object" &&
		e !== null &&
		"statusCode" in e &&
		typeof e.statusCode === "number" &&
		e.statusCode >= 400 &&
		e.statusCode < 500
	);
}
