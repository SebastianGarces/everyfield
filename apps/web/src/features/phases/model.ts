import {
	classifyChange,
	type Direction,
	type JourneyEntry,
	type JourneyState,
	type PhaseNumber,
	type PhasesError,
	type ReasonProblem,
} from "@everyfield/contracts/phases";
import { dayText, type Outcome as Shared, lost } from "@everyfield/contracts/common";

export type Outcome<T> = Shared<T, PhasesError["code"], { error: PhasesError }>;

export const SHORT_NAME: readonly string[] = [
	"Discovery",
	"Core group",
	"Launch team",
	"Training",
	"Pre-launch",
	"Launch Sunday",
	"Post-launch",
];

export const phaseText = (phase: number) => `Phase ${phase} · ${SHORT_NAME[phase] ?? ""}`;

const DIRECTION_LABEL: Record<Direction, string> = {
	forward: "Moved forward",
	skip_forward: "Skipped ahead",
	backward: "Moved back",
};

export function entryTitle(entry: JourneyEntry): string {
	if (entry.kind === "creation") return "Church created";
	if (entry.kind === "initial_declaration") return "Declared at setup";
	if (entry.kind === "launch_sunday") return "Launch Sunday held";
	if (entry.kind === "gathering") return `${entry.name} reached`;
	return DIRECTION_LABEL[entry.direction];
}

export function entryDetail(entry: JourneyEntry): string {
	if (entry.kind === "launch_sunday")
		return `Held ${dayText(entry.actualDate, { weekday: "short" })}. The phase stays as it is.`;
	if (entry.kind === "gathering")
		return `Reached ${dayText(entry.reachedOn, { weekday: "short" })}. The phase stays as it is.`;
	return entry.fromPhase === null
		? `Started at Phase ${entry.toPhase}`
		: `Phase ${entry.fromPhase} → Phase ${entry.toPhase}`;
}

export const POST_LAUNCH_MEASURES = [
	{
		key: "guest_follow_up_48h",
		label: "Guests followed up within 48 hours",
		note: "Not measured yet. Everyfield has no post-launch follow-up source, so Vision Meeting follow-ups from before launch don't count here.",
	},
] as const;

export const REASON_MESSAGE: Record<ReasonProblem, string> = {
	empty: "Write a short reason for the move.",
	too_long: "Keep the reason to 2,000 characters or fewer.",
	reserved: "That sentence is kept for setup declarations. Write the reason in your own words.",
};

export function refusalMessage(outcome: Exclude<Outcome<unknown>, { status: "ok" }>): string {
	if (outcome.status === "lost")
		return "Everyfield's answer did not come back, so the phase may not have changed. Try again: the same change will not apply twice.";
	const error = outcome.error;
	switch (error.code) {
		case "invalid_reason":
			return REASON_MESSAGE[error.details.problem];
		case "already_declared":
			return "This church already has its starting phase. Use Change phase to move it.";
		case "revision_conflict":
			return `Someone changed the phase while you were reviewing. It is now Phase ${error.details.state.phase}. Review it and try again.`;
		case "access_denied":
			return "Only an Owner or Admin can change the phase. Your seat may have changed.";
		default:
			return "Nothing changed. Reload the page and try again.";
	}
}

export function atPhase<T>(items: readonly T[], phase: PhaseNumber, what: string): T {
	const item = items[phase];
	if (item === undefined) throw new Error(`No ${what} for phase ${phase}`);
	return item;
}

export function requestKeys(fresh: () => string) {
	const keys = new Map<string, string>();
	return {
		keyFor(intent: readonly unknown[]) {
			const id = JSON.stringify(intent);
			const known = keys.get(id);
			if (known !== undefined) return known;
			const key = fresh();
			keys.set(id, key);
			return key;
		},
		settle(intent: readonly unknown[]) {
			keys.delete(JSON.stringify(intent));
		},
	};
}

export async function sent<T>(call: () => Promise<Outcome<T>>): Promise<Outcome<T>> {
	try {
		return await call();
	} catch {
		return lost;
	}
}

export type Journey = { state: JourneyState; entries: JourneyEntry[] };

export function withEntry(journey: Journey, state: JourneyState, entry: JourneyEntry): Journey {
	return { state, entries: [...journey.entries.filter((e) => e.id !== entry.id), entry] };
}

const PENDING_ID = "00000000-0000-4000-8000-000000000000" as JourneyEntry["id"];
export function pendingMove(
	journey: Journey,
	to: PhaseNumber,
	reason: string,
	actor: JourneyEntry["actor"],
	now: string,
): Journey {
	const from = journey.state.phase;
	const direction = classifyChange(from, to);
	if (direction === "same") return journey;
	const entry = {
		kind: "movement",
		id: PENDING_ID,
		fromPhase: from,
		toPhase: to,
		direction,
		reason: reason.trim(),
		actor,
		occurredAt: now,
	} as JourneyEntry;
	return withEntry(journey, { ...journey.state, phase: to, declarable: false }, entry);
}
export function pendingDeclaration(
	journey: Journey,
	to: PhaseNumber,
	actor: JourneyEntry["actor"],
	now: string,
): Journey {
	const entry = {
		kind: "initial_declaration",
		id: PENDING_ID,
		fromPhase: journey.state.phase,
		toPhase: to,
		actor,
		occurredAt: now,
	} as JourneyEntry;
	return withEntry(journey, { ...journey.state, phase: to, declarable: false }, entry);
}
export const isPending = (entry: JourneyEntry) => entry.id === PENDING_ID;

export const noPlant = {
	title: "Plant Intelligence belongs to a church plant",
	children: "Your account has no current seat in a church plant, so there is no journey to show here.",
};

export function intelligenceSeat<T extends { role: "owner" | "admin" | "member" }>(
	viewer: T | null,
	page: "assessment" | "journey" | "trends",
) {
	if (!viewer) return { blocked: noPlant };
	if (viewer.role !== "member") return { viewer };
	return {
		blocked:
			page === "journey"
				? {
						title: "The journey is for Owners and Admins",
						children:
							"Your Member seat does not include the church's phase journey. Ask an Owner or Admin if you need it.",
					}
				: {
						title: "Plant Intelligence is for Owners and Admins",
						children:
							"Your Member seat does not include the church's Plant Intelligence. Ask an Owner or Admin if you need it.",
					},
	};
}
