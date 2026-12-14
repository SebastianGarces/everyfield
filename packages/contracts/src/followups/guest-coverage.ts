import { counted } from "../common/text.ts";

export function guestCoverageQuestion(text: string) {
	return /^(?:please )?(?:which|what) guests have (?:nobody|no one) (?:on them|following up(?: with them)?)[?.!]*$/i.test(
		text.trim(),
	);
}

export function guestCoverageSummary(guests: { id: string; fields: Record<string, unknown> }[], total: number | null) {
	if (guests.length !== total || new Set(guests.map((g) => g.id)).size !== total)
		return "I couldn't check coverage for all guests.";
	if (!guests.length) return "Every guest in Assignments has someone assigned to follow up.";
	const open = guests.filter((g) => g.fields.coverage === "needs_owner").length;
	const none = guests.length - open;
	return [
		open ? `${counted(open, "guest")} ${open === 1 ? "has" : "have"} an open follow-up with no eligible owner.` : "",
		none
			? `${counted(none, "guest")} ${none === 1 ? "has" : "have"} no open follow-up. That alone doesn't mean follow-up is urgent.`
			: "",
	]
		.filter(Boolean)
		.join(" ");
}
