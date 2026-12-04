import { requireSeat } from "@/server/sign-in";
import type { SitePath } from "@everyfield/contracts/identity";
import { requestDatabase } from "@/server/database";
import { Calendar03Icon, LockKeyIcon } from "@hugeicons/core-free-icons";
import { meetingId as meetingIdSchema, rsvpToken } from "@everyfield/contracts/meetings";
import { describeRsvpToken } from "@everyfield/domain/meetings";
import {
	buttonVariants,
	Card,
	EmptyState,
	IntentLink,
	PageHeader,
	Skeleton,
	StatePanel,
} from "@everyfield/ui/controls";
import { TableSkeleton } from "@everyfield/ui/display";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { CheckInScreen } from "./CheckInScreen.tsx";
import { MeetingScreen } from "./MeetingScreen.tsx";
import { MeetingsScreen } from "./MeetingsScreen.tsx";
import { parseQuery, querySearch } from "./model.ts";
import { RsvpPreview, RsvpScreen } from "./RsvpScreen.tsx";
import { canWrite } from "../../components/seat-role.ts";
import { loadCheckIn, loadMeeting, loadMeetings, type Viewer } from "./server.ts";
import { params } from "../../components/search-params.ts";

type Search = Promise<Record<string, string | string[] | undefined>>;
async function gate(returnTo: SitePath, title: string): Promise<{ viewer: Viewer } | { blocked: ReactNode }> {
	const viewer = await requireSeat(returnTo);
	if (viewer) return { viewer };
	return {
		blocked: (
			<>
				<PageHeader size="xl" title={title} />
				<Card>
					<StatePanel tone="lock" icon={LockKeyIcon} title="Meetings are not part of your seat" headingLevel="h2">
						Meetings belong to a church plant account. You have no current seat in one, so there is nothing to show
						here.
					</StatePanel>
				</Card>
			</>
		),
	};
}

export const meetingsMetadata: Metadata = { title: "Meetings", robots: { index: false, follow: false } };
export async function MeetingsPage({ searchParams }: { searchParams: Search }) {
	const query = parseQuery(params(await searchParams));
	const g = await gate(`/meetings${querySearch(query)}`, "Meetings");
	if ("blocked" in g) return g.blocked;
	return <MeetingsScreen view={await loadMeetings(g.viewer, query)} canWrite={canWrite(g.viewer)} />;
}

export const meetingMetadata: Metadata = { title: "Meeting", robots: { index: false, follow: false } };
export async function MeetingPage({ params: route }: { params: Promise<{ meetingId: string }> }) {
	const raw = (await route).meetingId;
	const g = await gate(`/meetings/${encodeURIComponent(raw)}`, "Meeting");
	if ("blocked" in g) return g.blocked;
	const id = meetingIdSchema.safeParse(raw);
	if (!id.success) notFound();
	const loaded = await loadMeeting(g.viewer, id.data);
	if (loaded.status === "missing") notFound();
	if (loaded.status === "failed")
		return (
			<>
				<PageHeader title="Meeting" breadcrumb={[{ label: "Meetings", href: "/meetings" }, { label: "Meeting" }]} />
				<Card>
					<StatePanel tone="error" title="This meeting did not load" headingLevel="h2">
						This is a loading problem. Nothing was changed. Reload the page in a moment.
					</StatePanel>
				</Card>
			</>
		);
	return <MeetingScreen key={loaded.meeting.id} data={loaded} canWrite={canWrite(g.viewer)} />;
}

export const checkInMetadata: Metadata = { title: "Check-in", robots: { index: false, follow: false } };
export async function CheckInPage({ params: route }: { params: Promise<{ meetingId: string }> }) {
	const raw = (await route).meetingId;
	const viewer = await requireSeat(`/meetings/${raw}/check-in`);
	const id = meetingIdSchema.safeParse(raw);
	if (!id.success) notFound();
	if (!viewer) redirect(`/meetings/${id.data}`);
	const loaded = await loadCheckIn(viewer, id.data);
	if (loaded.status === "missing") notFound();
	if (loaded.status === "found" && !canWrite(viewer) && !loaded.attendance?.viewerCanMarkAttendance)
		return (
			<main className="mx-auto flex min-h-dvh max-w-[560px] flex-col justify-center px-4">
				<StatePanel
					tone="lock"
					title="Check-in is for the people taking attendance"
					headingLevel="h1"
					actions={
						<IntentLink href={`/meetings/${id.data}`} className={buttonVariants({ variant: "primary" })}>
							Back to the meeting
						</IntentLink>
					}
				>
					The Owner and Admins mark who came, and so does the team leader at a team meeting. You can still open the
					meeting itself. Nothing was changed.
				</StatePanel>
			</main>
		);
	if (loaded.status === "failed")
		return (
			<main className="mx-auto flex min-h-dvh max-w-[560px] flex-col justify-center px-4">
				<StatePanel tone="error" title="Check-in did not load" headingLevel="h1">
					This is a loading problem. Nothing was changed. Reload the page in a moment.
				</StatePanel>
			</main>
		);
	return <CheckInScreen key={loaded.meeting.id} data={loaded} admin={canWrite(viewer)} />;
}

export function MeetingNotFound() {
	return (
		<>
			<PageHeader
				title="Meeting not found"
				breadcrumb={[{ label: "Meetings", href: "/meetings" }, { label: "Not found" }]}
			/>
			<Card>
				<EmptyState
					icon={Calendar03Icon}
					title="This meeting is not here"
					headingLevel="h2"
					action={
						<IntentLink href="/meetings" className={buttonVariants({ variant: "primary" })}>
							Back to Meetings
						</IntentLink>
					}
				>
					The link may be old, the meeting may have been deleted, or it belongs to another church.
				</EmptyState>
			</Card>
		</>
	);
}

export function MeetingsLoading() {
	return (
		<div aria-busy="true" className="flex flex-col gap-5">
			<span className="sr-only" role="status">
				Loading meetings
			</span>
			<Skeleton className="h-14 w-60" />
			<Skeleton className="h-[120px]" />
			<Card className="gap-4">
				<div className="flex flex-wrap gap-3">
					<Skeleton className="h-10 w-48 rounded-md" />
					<Skeleton className="h-10 w-72 rounded-md" />
				</div>
				<TableSkeleton rows={6} />
			</Card>
		</div>
	);
}

export const rsvpMetadata: Metadata = {
	title: "Your invitation",
	robots: { index: false, follow: false },
	referrer: "no-referrer",
};
export const rsvpPreviewMetadata: Metadata = {
	title: "Invitation preview",
	robots: { index: false, follow: false },
};
export function RsvpPreviewPage() {
	return <RsvpPreview />;
}
export async function RsvpPage({ params: route }: { params: Promise<{ token: string }> }) {
	const raw = (await route).token;
	const token = rsvpToken.safeParse(raw);
	const view = token.success
		? await describeRsvpToken(requestDatabase(), { token: token.data })
		: ({ state: "unavailable" } as const);
	return <RsvpScreen token={raw} view={view} />;
}
