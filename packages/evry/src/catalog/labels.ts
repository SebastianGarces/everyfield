export { draftOutcome, DRAFT_APPROVAL } from "./draft.ts";
import { churchClock, formatStamp, localChurchClock, type ZoneLabel } from "@everyfield/contracts/common";
import type { SignupCode } from "@everyfield/contracts/identity";
import { PHASE_NAME as CATALOG_PHASE_NAME } from "@everyfield/contracts/phases";

export const ROLE_LABEL = { owner: "Owner", admin: "Admin", member: "Member" } as const;

export const SHARING_CATEGORY_LABEL = {
	people: "People totals",
	meetings: "Meetings",
	tasks: "Tasks",
	ministry_teams: "Ministry teams",
	wiki: "Wiki",
	activity: "Activity updates",
	shared_findings: "Plant Intelligence findings",
} as const;
export type SharingCategory = keyof typeof SHARING_CATEGORY_LABEL;
export const SHARING_CATEGORIES = Object.keys(SHARING_CATEGORY_LABEL) as [SharingCategory, ...SharingCategory[]];

export const staffAudience = (name: string) => `All staff at ${name} will see what you share with them.`;
export const firstSharing = `Every category starts on: ${Object.values(SHARING_CATEGORY_LABEL).join(", ")}. You can turn any off in Sharing and privacy.`;

const SIGNUP_CODE_STATE = {
	open: "Open",
	used: "Used up",
	expired: "Expired",
	revoked: "Revoked",
} as const satisfies Record<SignupCode["state"], string>;
type ShownSignupCode = Omit<SignupCode, "code">;
export const signupCodeMade = (c: ShownSignupCode) => formatStamp(c.createdAt, c.zone);
export const signupCodeUse = (c: ShownSignupCode) => `Used ${c.used} of ${c.maxUses}`;
export const signupCodeEnds = (c: ShownSignupCode) =>
	c.state === "revoked" && c.revokedAt
		? `revoked ${formatStamp(c.revokedAt, c.zone)}`
		: `${c.state === "expired" ? "expired" : "expires"} ${formatStamp(c.expiresAt, c.zone)}`;
export const signupCodeSourceRow = (c: ShownSignupCode) => ({
	kind: "signup_code" as const,
	id: c.codeId,
	label: `Made ${signupCodeMade(c)}`,
	fields: {
		state: SIGNUP_CODE_STATE[c.state],
		uses: signupCodeUse(c),
		ends: signupCodeEnds(c),
		joined:
			c.uses
				.map((u) =>
					[u.displayName ?? "Removed account", u.email, `joined ${formatStamp(u.at, c.zone)}`]
						.filter(Boolean)
						.join(" · "),
				)
				.join("\n") || null,
		...(c.used > c.uses.length && { joinedShown: `Latest ${c.uses.length} of ${c.used} people` }),
	},
});

export const ZONE_NAME: Readonly<Record<string, string>> = {
	"America/New_York": "Eastern",
	"America/Chicago": "Central",
	"America/Denver": "Mountain",
	"America/Phoenix": "Arizona",
	"America/Los_Angeles": "Pacific",
	"America/Anchorage": "Alaska",
	"Pacific/Honolulu": "Hawaii",
};

const PHASE_NAME = [
	"Discovery",
	"Core group development",
	"Launch team formation",
	"Training and preparation",
	"Pre-launch",
	"Launch Sunday",
	"Post-launch",
] as const;
export const phaseName = (phase: number): string => CATALOG_PHASE_NAME[phase] ?? `Phase ${phase}`;
export const phaseText = (phase: number) => `Phase ${phase}, ${PHASE_NAME[phase] ?? "unknown"}`;

const longDay = (at: Date, zone: string) =>
	new Intl.DateTimeFormat("en-US", {
		weekday: "short",
		month: "short",
		day: "numeric",
		year: "numeric",
		timeZone: zone,
	}).format(at);
export const localWhen = (instant: string, zone: string, label?: ZoneLabel) =>
	`${longDay(new Date(instant), zone)}, ${churchClock(instant, zone, label)}`;

export const TYPE_LABEL: Record<string, string> = {
	vision_meeting: "Vision Meeting",
	orientation: "Orientation",
	team_meeting: "Team meeting",
	prelaunch_practice: "Pre-launch practice",
};

export const localWhenText = (local: string, zone: string) =>
	`${longDay(new Date(`${local.slice(0, 16)}Z`), "UTC")}, ${localChurchClock(local.slice(0, 10), local.slice(11, 16), zone)}`;
