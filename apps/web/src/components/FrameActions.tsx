"use client";

import { Button, PageHeader } from "@everyfield/ui/controls";
import { createContext, use } from "react";

export const FrameActionsContext = createContext<{ greeting: string; report: () => void; overview: boolean } | null>(
	null,
);

export function errorReference(digest?: string) {
	return digest ? `Error reference ${digest}` : undefined;
}

export function ReportProblem() {
	const frame = use(FrameActionsContext);
	return frame ? (
		<Button variant="ghost" onClick={frame.report}>
			Report a problem
		</Button>
	) : null;
}

export function OverviewGreeting() {
	return use(FrameActionsContext)?.greeting ?? "Overview";
}

export function OverviewHeader() {
	return <PageHeader size="xl" title={<OverviewGreeting />} className="app-sm:min-h-[84px] items-start" />;
}
