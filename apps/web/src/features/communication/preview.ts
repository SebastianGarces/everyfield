import { renderEmailHtml } from "@everyfield/contracts/communication";
import { prepareBody, usableKeys } from "./fields.ts";

export type PreviewInput = {
	bodyHtml: string;
	name: string;
	hasMeeting: boolean;
	origin: string;
	churchName: string;
	mailingAddress: string | null;
	guardianOf?: string[];
};
type PreviewResult = { html: string } | { error: string };

const RSVP_PREVIEW_PATH = "/rsvp/preview";
export const isRsvpPreview = (link: { origin: string; pathname: string }, origin: string) =>
	link.origin === origin && link.pathname === RSVP_PREVIEW_PATH;

export function renderPreview(input: PreviewInput): PreviewResult {
	const merge: Record<string, string> = { name: input.name };
	if (input.hasMeeting) merge.rsvp_link = input.guardianOf?.length ? "" : `${input.origin}${RSVP_PREVIEW_PATH}`;
	const bodyHtml = prepareBody(input.bodyHtml, usableKeys(input.hasMeeting));
	try {
		return {
			html: renderEmailHtml(
				bodyHtml,
				merge,
				{ churchName: input.churchName, mailingAddress: input.mailingAddress, guardianOf: input.guardianOf },
				"preview",
			),
		};
	} catch {
		return { error: "The preview did not load." };
	}
}
