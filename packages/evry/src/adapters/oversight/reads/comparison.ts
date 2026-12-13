import { counted, dayText } from "@everyfield/contracts/common";
import type { Database } from "@everyfield/db/client";
import { compareTeams } from "@everyfield/domain/oversight";
import type { EvryActor } from "../../../context/actor.ts";
import { EvryRefusal } from "../../../context/errors.ts";
import type { Reference } from "../../../conversations/store.ts";

const clarify = "Which church plant do you mean? Enter its name as it appears in [Church plants](/network).";
type Comparison = Extract<Awaited<ReturnType<typeof compareTeams>>, { state: "comparison" }>;
const percent = (n: number) => `${Number(n.toFixed(1))}%`;

function reading(
	label: string,
	empty: string,
	shared: boolean,
	{ value, average, contributors, unavailable }: Comparison["staffing"],
) {
	const plant = !shared
		? "Not shared"
		: unavailable
			? "Unknown (data unavailable)"
			: value === null
				? `Unknown (${empty})`
				: percent(value);
	const count = counted(contributors, "plant");
	const network = unavailable
		? "Unknown (data unavailable)"
		: average === null
			? `Unknown (${count}, at least 2 needed)`
			: `${percent(average)} (${count})`;
	const relation =
		value === null || average === null
			? ""
			: value.toFixed(1) === average.toFixed(1)
				? "equal to the "
				: value > average
					? "above the "
					: "below the ";
	return `**${label}**\n\n${plant}, ${relation}network average ${network}.`;
}

function comparisonName(input: string) {
	const subject = input
		.replace(/^(?:how does|compare)\s+/i, "")
		.replace(/\s+(?:compares?\s+)?(?:vs\.?|versus|with|against|to) (?:our |the )?network\b.*/i, "")
		.trim();
	const prefix = /^(?:the )?team health(?:\s*:\s*| (?:for|at|of) )/i;
	return prefix.test(subject)
		? subject.replace(prefix, "")
		: subject.replace(/(?:['’]s)?\s+team (?:health|staffing|training|roles?)$/i, "");
}

export async function teamComparison(
	db: Database,
	actor: EvryActor,
	text: string,
	refs: Reference[],
	awaitingPlant: boolean,
) {
	const question =
		/\bteams?\b/i.test(text) &&
		/\b(health|healthy|staffing|training|roles?)\b/i.test(text) &&
		/\bnetwork\b/i.test(text) &&
		/\b(average|compare|compares|comparison|versus|vs)\b/i.test(text);
	const reply = !question && awaitingPlant;
	if (!question && !reply) return null;
	const page = refs.find((r) => r.kind === "page");
	const id = page?.route.match(/^\/network\/plants\/([\da-f-]+)\/?$/i)?.[1];
	const input = text.trim();
	const name = reply ? input : comparisonName(input);
	const usePage = !reply && /^this (?:church(?: plant)?|plant)$/i.test(name);
	const target = usePage
		? { pageId: id }
		: reply
			? { name, fallbackName: input.replace(/^i mean /i, "").replace(/[.]$/, "") }
			: { name };
	const result = await compareTeams(db, actor.authority, target);
	if (!result) throw new EvryRefusal("access_denied");
	if (reply && (result.state === "off" || (result.state === "unmatched" && !/^i mean /i.test(input)))) return null;
	if (result.state === "off")
		return {
			text: "Network team comparisons aren’t available yet. Open [Church plants](/network) and choose a plant to see the Ministry Teams totals it shares.",
		};
	if (result.state !== "comparison") return { text: clarify, awaitingPlant: true };
	return {
		teamSharing: result.key,
		text: [
			`**${result.name}** · ${result.network}\n\nAs of ${dayText(result.day)}`,
			reading("Active roles filled", "no active roles", result.shared, result.staffing),
			reading("Required training completed", "no assignments", result.shared, result.training),
			"Each plant with a shared percentage counts equally in that average, including this plant when measured.",
		].join("\n\n"),
	};
}
