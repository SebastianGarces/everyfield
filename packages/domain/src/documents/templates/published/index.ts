import commitmentCardV1 from "./commitment-card.v1.json" with { type: "json" };
import followUpLetterV1 from "./follow-up-letter.v1.json" with { type: "json" };
import guestSignInSheetV1 from "./guest-sign-in-sheet.v1.json" with { type: "json" };
import versions from "./versions.json" with { type: "json" };

export type PublishedVersion = { version: number; hash: string };

export const PUBLISHED: Readonly<Record<string, readonly PublishedVersion[]>> = versions;

export const SUPERSEDED: Readonly<Record<string, unknown>> = {
	"commitment-card.v1": commitmentCardV1,
	"follow-up-letter.v1": followUpLetterV1,
	"guest-sign-in-sheet.v1": guestSignInSheetV1,
};
