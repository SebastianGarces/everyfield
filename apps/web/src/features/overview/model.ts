import { dayText, type Lost } from "@everyfield/contracts/common";
import type { catchUp, upNext } from "@everyfield/contracts/tasks";
import { articlePath } from "@everyfield/contracts/wiki";
import type { z } from "zod";
import type { ActivityEntry, PromptKey, SetupStep } from "@everyfield/contracts/dashboard";
import { countdown, type Plan } from "@everyfield/contracts/launch";
import { TYPE_LABEL } from "../meetings/model.ts";
import { SHORT_NAME } from "../phases/model.ts";

export type UpNext = z.infer<typeof upNext>;
export type UpNextStep = UpNext["steps"][number];
export type CatchUp = z.infer<typeof catchUp>;
export type CatchUpStep = CatchUp["groups"][number]["steps"][number];

export const articleHref = (a: NonNullable<UpNextStep["article"]>) =>
	`${articlePath(a.slug)}?source=${a.source.kind === "global" ? "global" : encodeURIComponent(a.source.organizationId)}`;

export type CatchUpChoice = "done" | "decline" | "add";
export function catchUpToast(choice: Exclude<CatchUpChoice, "add">, n: number) {
	if (choice === "done")
		return n === 1
			? "Marked as already done. It won't show up in Up next."
			: `Marked ${n} steps as already done. They won't show up in Up next.`;
	return n === 1
		? "Set aside. It won't show up in Up next. You can still add it from its article."
		: `Set aside ${n} steps. They won't show up in Up next. You can still add them from their articles.`;
}
export const addedToast = (n: number) => (n === 1 ? "Added to your tasks." : `Added ${n} tasks.`);
export const undoneToast = (n: number) =>
	n === 1 ? "Undone. The step is back in Catch up." : "Undone. Those steps are back in Catch up.";

export type Loaded<T> = { status: "ok"; value: T } | { status: "denied" } | Lost;

export const phaseText = (phase: number) => `Phase ${phase} · ${SHORT_NAME[phase] ?? ""}`;

const ROLE_TEXT = { owner: "Owner", admin: "Admin", member: "Member" } as const;

export const overviewSubtitle = (
	frame: { plantName: string; phase: number; role: keyof typeof ROLE_TEXT },
	showRole: boolean,
) => [frame.plantName, phaseText(frame.phase), ...(showRole ? [ROLE_TEXT[frame.role]] : [])].join(" · ");

export const METRICS = [
	{
		key: "recruited",
		label: "Recruited",
		detail: "Core group, launch team and leaders, not counting your team's own logins",
		href: "/people?stage=core_group&stage=launch_team&stage=leader",
	},
	{ key: "people", label: "People", detail: "Everyone in People", href: "/people" },
	{ key: "myOverdueTasks", label: "My overdue tasks", detail: "Assigned to you and past due", href: "/tasks?view=my" },
	{
		key: "visionMeetings",
		label: "Vision Meetings",
		detail: "Held so far",
		href: "/meetings?type=vision_meeting&status=completed",
	},
] as const;

export const STEP_TEXT: Record<SetupStep, { title: string; detail: string; action: { label: string; href: string } }> =
	{
		add_people: {
			title: "Add the people you already know",
			detail: "Import a spreadsheet or add them one by one.",
			action: { label: "Import", href: "/people/import" },
		},
		plan_vision_meeting: {
			title: "Plan your first Vision Meeting",
			detail: "Pick a date, a place and who to invite.",
			action: { label: "Plan", href: "/meetings" },
		},
		invite_team: {
			title: "Invite your spouse or co-leader",
			detail: "Seats are free for your planting team.",
			action: { label: "Invite", href: "/settings/seats" },
		},
		set_launch_date: {
			title: "Set Launch Sunday",
			detail: "It starts the countdown and the readiness milestones.",
			action: { label: "Set date", href: "/launch" },
		},
	};
export const PROMPT_TEXT: Record<PromptKey, { title: string }> = {
	import_people: { title: "Import your people" },
	invite_team: { title: "Invite your team" },
};

export const churchTime = (instant: string, timeZone: string) =>
	new Intl.DateTimeFormat("en-US", {
		timeZone,
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
	}).format(new Date(instant));

export type LaunchShown =
	| { kind: "held"; date: string; attendance: number | null }
	| { kind: "ahead"; days: number; date: string }
	| { kind: "today"; date: string }
	| { kind: "overdue"; date: string }
	| { kind: "postponed" }
	| { kind: "none" };
export function launchShown(plan: Plan): LaunchShown {
	if (plan.outcome) return { kind: "held", date: plan.outcome.actualDate, attendance: plan.outcome.attendance };
	const c = countdown(plan.launch, plan.today);
	const date = plan.launch?.targetDate ?? "";
	if (c.kind === "ahead") return { kind: "ahead", days: c.days, date };
	if (c.kind === "today" || c.kind === "overdue") return { kind: c.kind, date };
	return { kind: c.kind === "postponed" ? "postponed" : "none" };
}

export function entryText(e: ActivityEntry): { title: string; href: string } {
	const c = e.change;
	switch (c.kind) {
		case "person_added":
			return { title: `${c.name} added to People`, href: `/people/${c.personId}` };
		case "meeting_held":
			return { title: `${c.title || TYPE_LABEL[c.meetingType]} held`, href: `/meetings/${c.meetingId}` };
		case "attendance_corrected":
			return {
				title: `Attendance corrected for ${c.title || TYPE_LABEL[c.meetingType]}`,
				href: `/meetings/${c.meetingId}`,
			};
		case "task_completed":
			return { title: `${c.title} completed`, href: `/tasks?task=${c.taskId}` };
		case "launch_date": {
			const day = c.date ? dayText(c.date, { year: "never" }) : null;
			const title = {
				scheduled: day ? `Launch Sunday set for ${day}` : "Launch Sunday set",
				moved: day ? `Launch Sunday moved to ${day}` : "Launch Sunday moved",
				rescheduled: day ? `Launch Sunday set again for ${day}` : "Launch Sunday set again",
				postponed: "Launch Sunday postponed",
			}[c.event];
			return { title, href: "/launch" };
		}
		case "launch_recorded":
			return {
				title: c.date
					? `Launch Sunday recorded as held ${dayText(c.date, { year: "never" })}`
					: "Launch Sunday recorded",
				href: "/launch",
			};
		case "launch_corrected":
			return {
				title: c.date ? `Launch Sunday corrected to ${dayText(c.date, { year: "never" })}` : "Launch Sunday corrected",
				href: "/launch",
			};
		case "phase_changed":
			return { title: `Phase saved as ${phaseText(c.phase)}`, href: "/intelligence" };
	}
}
export const entryByline = (e: ActivityEntry, timeZone: string) =>
	`${e.actor?.displayName ?? "Everyfield"} · ${churchTime(e.at, timeZone)}`;
