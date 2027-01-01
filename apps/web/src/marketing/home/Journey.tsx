import { Display } from "@/components/Display";
import { CardIcon, StageChip, Avatar } from "@/components/kit/kit";
import { COPY } from "../copy";
import { ICONS, type IconName } from "../icons";
import { Backdrop } from "../photo/Backdrop";
import { Carousel } from "./Carousel";
import { MONDAY } from "./demo";

function heading(icon: IconName, title: string, sub: string) {
	return (
		<div className="mb-3 flex items-center gap-2.5">
			<CardIcon tone="ink" icon={ICONS[icon]} size={36} />
			<div>
				<div className="font-title type-title-sm">{title}</div>
				<div className="text-text-3">{sub}</div>
			</div>
		</div>
	);
}
const stages = [
	["Prospect", "ink", 82, "bg-ink"],
	["Attendee", "blue", 41, "bg-blue-500"],
	["Following up", "amber", 23, "bg-amber-500"],
] as const;
const previews = [
	<div key="people">
		{heading("users", "Where people are", "214 people across 7 stages")}
		{stages.map(([name, tone, n, color]) => (
			<div key={name} className="mt-2">
				<div className="flex items-center justify-between">
					<StageChip tone={tone}>{name}</StageChip>
					<strong>{n}</strong>
				</div>
				<div className="mt-1 rounded-full bg-surface-2">
					<div className={`tour-meter ${color}`} style={{ width: (n / 82) * 100 + "%" }} />
				</div>
			</div>
		))}
	</div>,
	<div key="meeting">
		{heading("calendar", "Vision Meeting #12", "Sunday, 4:00 PM")}
		<div className="tour-row">
			Checked in <StageChip tone="green">3 new guests</StageChip>
		</div>
		<div className="tour-row">
			<Avatar tone="blue">EC</Avatar>Emily Carter <span className="ml-auto text-text-3">New guest</span>
		</div>
	</div>,
	<div key="tasks">
		{heading("task", "Tasks", "After Vision Meeting #12")}
		{["Kim Wu", "James Okafor", "Sara Nunez"].map((name, i) => (
			<div className="tour-row" key={name}>
				<span className="size-4 rounded-full border border-line-2" />
				Follow up with {name}
				<span className="ml-auto">
					<Avatar tone={i === 2 ? "green" : "blue"}>{i === 2 ? "AN" : "TO"}</Avatar>
				</span>
			</div>
		))}
	</div>,
	<div key="teams">
		{heading("heart", "Your teams", "Committed adults")}
		<div className="flex gap-4">
			<StageChip tone="green">Core group</StageChip>12
		</div>
		<div className="my-2 flex gap-4">
			<StageChip tone="teal">Launch team</StageChip>28
		</div>
		<div className="tour-row">
			<Avatar tone="green">RM</Avatar>
			<div>
				Rachel Mitchell<div className="text-text-3">Signed a core group commitment</div>
			</div>
		</div>
	</div>,
	<div key="focus" className="mk-gsurf g-field">
		{heading("compass", "Focus this week", "Plant Intelligence")}
		<div className="font-display type-title-lg">16 d</div>since the last Vision Meeting
		<div className="mt-3 font-title type-title-sm">{MONDAY.focus.title}</div>
		<p className="mt-2">{MONDAY.focus.text}</p>
	</div>,
	<div key="phase">
		{heading("flag", "Phase 1", "Core Group Development")}
		<div className="font-display type-title-lg">4 of 6 met</div>
		<div className="my-3 flex gap-1">
			{[1, 2, 3, 4, 5, 6].map((n) => (
				<span
					key={n}
					className={n <= 4 ? "h-2 flex-1 rounded-full bg-green-500" : "h-2 flex-1 rounded-full bg-surface-2"}
				/>
			))}
		</div>
		2 open benchmarks
	</div>,
];
const photos = ["lupins", "marigolds", "meadow", "blossom", "lilies", "swirl"] as const;
export function JourneySection() {
	const { week, ops82, home } = COPY.shared;
	return (
		<section id="week" className="bg-cream">
			<Carousel
				intro={
					<>
						<Display as="h2" size="h2">
							{week.title}
						</Display>
						<p className="mt-5 text-mk-lead-sm leading-relaxed text-text-2">{home.intro}</p>
					</>
				}
				cards={[...week.steps, ...ops82.journey.steps].map((s, i) => (
					<div key={s.title} className="tour-inner">
						<div className="tour-picture">
							<Backdrop bg={photos[i] ?? "lupins"} sizes="560px" shade={0} className="absolute inset-0" />
							<div className="tour-preview ef-ui">{previews[i]}</div>
						</div>
						<div className="tour-copy">
							<Display as="h3" size="h3">
								{s.title}
							</Display>
							<p className="mt-3 type-lg leading-relaxed text-text-2">{s.body}</p>
						</div>
					</div>
				))}
			/>
		</section>
	);
}
