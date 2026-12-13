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

export async function teamComparison(
	db: Database,
	actor: EvryActor,
	text: string,
	refs: Reference[],
	previous: unknown,
) {
	const question =
		/\bteams?\b/i.test(text) &&
		/\b(health|healthy|staffing|training|roles?)\b/i.test(text) &&
		/\bnetwork\b/i.test(text) &&
		/\b(average|compare|compares|comparison|versus|vs)\b/i.test(text);
	const reply = !question && previous === clarify && !text.includes("?") && text.length <= 200;
	if (!question && !reply) return null;
	const page = refs.find((r) => r.kind === "page");
	const id = page?.route.match(/^\/network\/plants\/([\da-f-]+)\/?$/i)?.[1];
	const named = reply
		? text.replace(/^I mean /i, "").replace(/[.]$/, "")
		: (text.match(/^(?:(?:how does|compare) )?(.+?)['’]s team\b/i)?.[1] ??
			text.match(/\b(?:for|at|of) (.+?)(?: compare| (?:with|against|to|vs) (?:our|the) network|[?.]|$)/i)?.[1] ??
			text.match(/^(?:how does|compare) (.+?) team\b/i)?.[1]);
	const name = named?.trim();
	const generic = /^(?:this(?: church)? plant|this church|our|the|this)$/i;
	const target = name && !generic.test(name) ? { name } : id ? { id } : null;
	const result = await compareTeams(db, actor.authority, target);
	if (!result) throw new EvryRefusal("access_denied");
	if (result.state === "off")
		return {
			text: "Network team comparisons aren’t available yet. Open [Church plants](/network) and choose a plant to see the Ministry Teams totals it shares.",
		};
	if (result.state === "clarify") return { text: clarify };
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
