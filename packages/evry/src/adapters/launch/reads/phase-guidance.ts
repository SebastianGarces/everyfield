import { articlePath } from "@everyfield/contracts/wiki";

const link = (label: string, slug: string) => `[${label}](${articlePath(slug)})`;

export const PHASE_GUIDANCE: readonly string[] = [
	`In Discovery, the work is discerning the call and laying foundations: start with ${link("Is Church Planting Your Calling?", "discovery/is-church-planting-your-calling")} and ${link("the 4 Pillars", "frameworks/the-4-pillars")}.`,
	`In Core Group Development, the church plant gathers its core group: hold ${link("Vision Meetings", "core-group/vision-meetings/what-is-a-vision-meeting")} and ${link("follow up", "core-group/follow-up/the-importance-of-great-follow-up")} with everyone who comes.`,
	`In Launch Team Formation, the church plant ${link("sets its launch date", "launch-team/launch-date/setting-your-launch-date")}, fills its ${link("key leadership roles", "launch-team/leadership/key-leadership-roles-overview")} and ${link("turns its core group into a launch team", "launch-team/launch-date/transitioning-to-launch-team")}.`,
	`In Training & Preparation, the church plant trains its launch team (${link("Training Programs Overview", "training/training-programs-overview")}) toward its ${link("goals by Launch Sunday", "training/goals-by-launch-sunday")}.`,
	`In Pre-launch, the church plant gets ready for Launch Sunday: it locks its ${link("promotion plan", "pre-launch/the-promotion-plan")} so the community hears about Launch Sunday, holds ${link("preview services", "pre-launch/pre-launch-services")} so every team practices before the day, and works through ${link("the final 3-4 weeks", "pre-launch/the-final-3-4-weeks")}.`,
	`On Launch Sunday, the church plant follows its ${link("Launch Day Guide", "launch-sunday/launch-day-guide")} and checks ${link("the 5 priority details", "launch-sunday/5-priority-details")}.`,
	`After launch, the church plant follows up with every guest within ${link("48 hours", "post-launch/48-hour-guest-follow-up")} and settles into ${link("weekly rhythms", "post-launch/establishing-weekly-rhythms")}.`,
];
