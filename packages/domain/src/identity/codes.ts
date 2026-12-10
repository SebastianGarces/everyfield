import "server-only";
import { INVITATION_CODE_ALPHABET, INVITATION_CODE_LENGTH, invitationCode } from "@everyfield/contracts/identity";
import type { Transaction } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import { createHash, randomInt } from "node:crypto";
import { z } from "zod";

export const codeDigest = (code: string) => createHash("sha256").update(code).digest("hex");

export function mintInvitationCode() {
	let code = "";
	for (let i = 0; i < INVITATION_CODE_LENGTH; i++)
		code += INVITATION_CODE_ALPHABET[randomInt(INVITATION_CODE_ALPHABET.length)];
	return invitationCode.parse(code);
}

export async function freshInvitationCode(tx: Pick<Transaction, "execute">) {
	for (let attempt = 0; attempt < 8; attempt++) {
		const code = mintInvitationCode();
		const taken = await tx.execute(sql`SELECT EXISTS(SELECT FROM invitation WHERE token_hash=${codeDigest(code)})
 OR EXISTS(SELECT FROM early_access_invitation WHERE code=${code})
 OR EXISTS(SELECT FROM organization_code WHERE code=${code}) AS taken`);
		if (!z.object({ taken: z.boolean() }).parse(taken.rows[0]).taken) return code;
	}
	throw Error("invitation_code_space_exhausted");
}
