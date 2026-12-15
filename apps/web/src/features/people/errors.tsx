"use client";

import { PeopleHeader } from "./PeopleHeader.tsx";
import { ReportProblem } from "../../components/FrameActions.tsx";
import { RefreshIcon } from "@hugeicons/core-free-icons";
import { Button, Card, StatePanel } from "@everyfield/ui/controls";

export function PeopleError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
	return (
		<>
			<PeopleHeader />
			<Card>
				<StatePanel
					tone="error"
					title="We could not load your people"
					headingLevel="h2"
					meta={error.digest ? `Error reference ${error.digest}` : undefined}
					actions={
						<>
							<Button icon={RefreshIcon} variant="primary" onClick={reset}>
								Try again
							</Button>
							<ReportProblem />
						</>
					}
				>
					This is a loading problem, not an empty list. Your people are safe. Try again in a moment.
				</StatePanel>
			</Card>
		</>
	);
}
