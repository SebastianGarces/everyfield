"use client";
import { counted, type Outcome, lost } from "@everyfield/contracts/common";
import { Alert, Card, CardHeader, CardHeading, CardTitle, IntentLink } from "@everyfield/ui/controls";
import type { ReadFailure } from "../../components/get-reads.ts";
import { loadProblem } from "../../components/read-failed.ts";
import { Await, createRead, useRead } from "../../components/read.tsx";
import { readMeetingHistory } from "./fetch.ts";
import { hubLabel, routeHref, type HistoryItem, type MeetingHistory } from "./model.ts";
import { useWhen } from "./SentTotals.tsx";

export const meetingInvitations = createRead((meetingId: string) => readMeetingHistory(meetingId), {
	failed: (): Outcome<MeetingHistory> | ReadFailure => lost,
});

function when(item: HistoryItem, at: (iso: string | null) => string): string {
	if (item.sentAt) return `Sent ${at(item.sentAt)}`;
	if (item.scheduledAt) return `For ${at(item.scheduledAt)}`;
	return `Started ${at(item.createdAt)}`;
}

export function MeetingInvitations({ meetingId }: { meetingId: string }) {
	const read = useRead(meetingInvitations, meetingId);
	return (
		<Card as="section" aria-labelledby="meeting-invitations-title" className="flex flex-col gap-4">
			<CardHeader>
				<CardHeading>
					<CardTitle id="meeting-invitations-title" size="sm">
						Invitations
					</CardTitle>
				</CardHeading>
			</CardHeader>
			<Await state={read} fallback={<p className="text-sm text-text-3">Loading invitations.</p>}>
				{(page) =>
					page.status !== "ok" ? (
						<Alert role="alert">{loadProblem(page, "Invitations did not load. Reload the page in a moment.")}</Alert>
					) : (
						<InvitationList meetingId={meetingId} items={page.value.items} />
					)
				}
			</Await>
		</Card>
	);
}

export function InvitationList({ meetingId, items }: { meetingId: string; items: HistoryItem[] }) {
	const at = useWhen();
	if (items.length === 0) return <p className="text-sm text-text-2">No email has been sent for this meeting yet.</p>;
	return (
		<ul className="flex flex-col gap-3">
			{items.map((item) => (
				<li key={item.id} className="flex flex-col gap-0.5">
					<IntentLink
						href={routeHref({ kind: "history", message: item.id, meeting: meetingId, person: null })}
						className="font-medium text-ink underline-offset-4 hover:underline"
					>
						{item.subject?.trim() || "No subject"}
					</IntentLink>
					<p className="text-sm text-text-3">
						{[item.state === "sent" ? null : hubLabel[item.state], when(item, at), counted(item.reachable, "recipient")]
							.filter(Boolean)
							.join(" · ")}
					</p>
				</li>
			))}
		</ul>
	);
}
