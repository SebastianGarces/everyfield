import {
	emailVerifiedResult,
	identityError,
	otherSessionsRevokedResult,
	passwordRecoveryResult,
	recoveryCompletedResult,
	registrationOptions,
	registrationResult,
	signedOutResult,
	startedOverResult,
} from "@everyfield/contracts/identity";
import { type Outcome as Shared, lost } from "@everyfield/contracts/common";
import { z } from "zod";

export type Outcome<T> = Shared<T, z.infer<typeof identityError>["code"], { retryAt: string | null }>;
export type Refusal = Exclude<Outcome<unknown>, { status: "ok" }>;

const signedInResult = z.discriminatedUnion("status", [
	z.strictObject({ status: z.literal("signed_in"), returnTo: z.string().nullable() }),
	z.strictObject({ status: z.literal("deletion_scheduled") }),
]);

const UNAVAILABLE = { status: "refused", code: "unavailable", retryAt: null } as const;

async function call<T>(path: string, schema: z.ZodType<T>, body?: unknown): Promise<Outcome<T>> {
	let response: Response;
	try {
		response = await fetch(`/api/auth/${path}`, {
			method: body === undefined ? "GET" : "POST",
			credentials: "same-origin",
			cache: "no-store",
			...(body === undefined ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
		});
	} catch {
		return lost;
	}
	const raw: unknown = await response.json().catch(() => null);
	if (response.ok) {
		const value = schema.safeParse(raw);
		return value.success ? { status: "ok", value: value.data } : UNAVAILABLE;
	}
	const error = identityError.safeParse(raw);
	return error.success ? refusalOf(error.data) : UNAVAILABLE;
}

export function refusalOf(error: z.infer<typeof identityError>): Refusal {
	return {
		status: "refused",
		code: error.code,
		retryAt: error.code === "rate_limited" ? error.details.retryAt : null,
	};
}

export const identityApi = {
	registrationOptions: () => call("registration-options", registrationOptions),
	signIn: (input: { email: string; password: string; returnTo?: string }) =>
		call("sign-in/email", signedInResult, input),
	register: (input: Record<string, string>) => call("register", registrationResult, input),
	requestPasswordRecovery: (email: string) => call("request-password-reset", passwordRecoveryResult, { email }),
	sendVerification: (email: string) => call("send-verification-email", passwordRecoveryResult, { email }),
	recoverPassword: (input: { newPassword: string; confirmPassword: string }) =>
		call("reset-password", recoveryCompletedResult, input),
	verifyEmail: () => call("verify-email", emailVerifiedResult, {}),
	signOut: () => call("sign-out", signedOutResult, {}),
	startOver: () => call("start-over", startedOverResult, {}),
	revokeOtherSessions: () => call("revoke-other-sessions", otherSessionsRevokedResult, {}),
};

export function loadPage(path: string): void {
	const target = URL.parse(path, window.location.origin);
	if (target?.origin === window.location.origin) window.location.assign(target);
}
