import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { DASHBOARD_HOME } from "@everyfield/contracts/identity";
import { buttonVariants, Card, IntentLink, PageHeader, StatePanel } from "@everyfield/ui/controls";

export type CatchUpEmpty = "member" | "nothing";

const STATE = {
	member: {
		tone: "lock",
		icon: undefined,
		title: "Catch up is for Owners and Admins",
		body: "Catch up helps the people who plan your church plant pick up steps from earlier phases. Your Overview has everything that's yours to see.",
	},
	nothing: {
		tone: "neutral",
		icon: CheckmarkCircle02Icon,
		title: "Nothing to catch up on",
		body: "Your church plant has no steps from earlier phases waiting. Up next on your Overview shows what to work on now.",
	},
} as const;

export function CatchUpState({ state }: { state: CatchUpEmpty }) {
	const s = STATE[state];
	return (
		<div className="flex flex-col gap-5">
			<PageHeader
				title="Catch up"
				breadcrumb={[{ label: "Overview", href: DASHBOARD_HOME }, { label: "Catch up" }]}
				className="mb-0"
			/>
			<Card>
				<StatePanel
					tone={s.tone}
					icon={s.icon}
					title={s.title}
					headingLevel="h2"
					actions={
						<IntentLink href={DASHBOARD_HOME} className={buttonVariants({ variant: "secondary" })}>
							Back to Overview
						</IntentLink>
					}
				>
					{s.body}
				</StatePanel>
			</Card>
		</div>
	);
}
