import type { VerificationLinkState } from "@everyfield/contracts/identity";
import type { Database } from "@everyfield/db/client";
import { eq } from "@everyfield/db/query";
import * as tables from "@everyfield/db/tables";
import { createHmac, timingSafeEqual } from "node:crypto";
import "server-only";
import { z } from "zod";

const header = z.object({ alg: z.literal("HS256") });
const claims = z.object({ email: z.email(), exp: z.number(), updateTo: z.never().optional() });

function decoded(part: string): unknown {
	try {
		return JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
	} catch {
		return null;
	}
}

function signedClaims(proof: string, secret: string) {
	const parts = proof.split(".");
	if (parts.length !== 3) return null;
	const [head = "", body = "", signature = ""] = parts;
	const expected = createHmac("sha256", secret).update(`${head}.${body}`).digest();
	const given = Buffer.from(signature, "base64url");
	if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
	if (!header.safeParse(decoded(head)).success) return null;
	return claims.safeParse(decoded(body)).data ?? null;
}

export async function readVerificationLink(
	authDb: Database,
	secret: string,
	proof: string,
): Promise<VerificationLinkState> {
	const link = signedClaims(proof, secret);
	if (!link) return { status: "unreadable" };
	const [user] = await authDb
		.select({ verified: tables.auth_user.email_verified })
		.from(tables.auth_user)
		.where(eq(tables.auth_user.email, link.email.toLowerCase()));
	if (!user) return { status: "unreadable" };
	if (user.verified) return { status: "already_confirmed" };
	return link.exp <= Math.floor(Date.now() / 1000) ? { status: "expired", email: link.email } : { status: "unused" };
}
