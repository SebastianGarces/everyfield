import type { LanguageModelV4CallOptions } from "@ai-sdk/provider";
import { counted } from "@everyfield/contracts/common";
import { invitationCode } from "@everyfield/contracts/identity";
import { call, propose, refusedText, say, turnOf, type Content, type Row } from "./scripted-turn.ts";

const CODE = String.raw`(?:sign-?up|organization)\s+codes?`;
const CREATE = new RegExp(String.raw`\b(?:make|create)\b.*\b${CODE}\b`, "i");
const LIST = new RegExp(String.raw`\b(?:show|list|what\s+are)\b.*\b${CODE}\b`, "i");
const JOINED = /\bwho\s+(?:has\s+)?joined\s+with\s+(?:our|the|my)\s+(?:sign-?up\s+)?codes?\b/i;
const REVOKE = /\brevoke\b.*\bcode\b/i;
const USES = /\b(\d+)\s+uses\b/i;
const DAYS = /\b(\d+)\s+days\b/i;
const MADE = /\bfrom\s+([A-Z][a-z]{2})[a-z]*\s+(\d{1,2})\b/;
const TYPED = /\bcode\s+([A-Z0-9]{3}[\s-]?[A-Z0-9]{3})\b/;
const ADMINS = "Only an Owner or Admin of a sending church or network can see, create or revoke its sign-up codes.";

const summary = (r: Row) =>
	`${r.label}: ${String(r.fields.state).toLowerCase()}, ${String(r.fields.uses).toLowerCase()}, ${String(r.fields.ends)}`;

export function signupCodeStep(options: LanguageModelV4CallOptions, text: string): Content | null {
	const revoke = REVOKE.test(text);
	const joined = JOINED.test(text);
	if (!revoke && !joined && !CREATE.test(text) && !LIST.test(text)) return null;
	const { offers, last, of } = turnOf(options);
	if (last && typeof last.proposalId === "string")
		return say("I prepared a review. Nothing changes until you approve it.");
	if (last?.error) return say(refusedText(last));

	if (!revoke && CREATE.test(text)) {
		if (!offers("associations.createCode")) return say(ADMINS);
		const uses = USES.exec(text)?.[1];
		const days = DAYS.exec(text)?.[1];
		return propose("associations.createCode", {
			...(uses && { uses: Number(uses) }),
			...(days && { days: Number(days) }),
		});
	}
	if (!offers(revoke ? "associations.revokeCode" : "associations.listCodes")) return say(ADMINS);
	const typed = revoke ? TYPED.exec(text)?.[1] : undefined;
	if (typed && invitationCode.safeParse(typed).success) return propose("associations.revokeCode", { code: typed });

	const found = of("associations.listCodes");
	if (!found) return call("connections_read", { operation: "associations.listCodes", input: {} });
	if (typeof found.facts?.refused === "string") return say(found.facts.refused);
	const rows = found.rows ?? [];
	if (revoke) {
		const made = MADE.exec(text);
		const day = made && `Made ${made[1]} ${made[2]},`;
		const fits = rows.filter((r) => r.fields.state === "Open" && (!day || r.label.startsWith(day)));
		const [only] = fits;
		if (!only) return say("None of your open sign-up codes matches that.");
		return fits.length > 1
			? say(`Which one should I revoke? ${fits.map(summary).join("; ")}.`)
			: propose("associations.revokeCode", { code: only.id });
	}
	if (!rows.length) return say("There are no sign-up codes yet.");
	if (joined) {
		const people = rows.flatMap((r) => (typeof r.fields.joined === "string" ? r.fields.joined.split("\n") : []));
		return say(
			`${counted(Number(found.facts?.joinedInAll), "person", "people")} joined with your sign-up codes: ${people.join("; ")}.`,
		);
	}
	return say(`You have ${counted(Number(found.total), "sign-up code")}. ${rows.map(summary).join("; ")}.`);
}
