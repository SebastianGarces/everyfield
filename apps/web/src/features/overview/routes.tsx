import { NeedsYou, CoreGroup, Stages, Reminder, Momentum, Playbook } from "./OverviewCards.tsx";
import { requestDatabase } from "@/server/database";
import { readFlag } from "@/server/flags";
import { getViewer } from "@/server/request-context";
import { signIn } from "@/server/sign-in";
import { DASHBOARD_HOME, landingFor } from "@everyfield/contracts/identity";
import { CATCH_UP_PATH } from "@everyfield/contracts/tasks";
import { dashboardReader } from "@everyfield/domain/dashboard";
import { OverviewHeader, OverviewGreeting } from "../../components/FrameActions.tsx";
import { SessionActions } from "../identity/SessionActions";
import { Card, PageHeader, Skeleton, StatePanel } from "@everyfield/ui/controls";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActivityCard, CardFailed, CardLoading, LaunchCard, MetricsCards, MetricsLoading } from "./cards.tsx";
import { GetStarted, QuickActions } from "./client.tsx";
import { IntelligenceCard } from "./IntelligenceCard.tsx";
import { overviewSubtitle } from "./model.ts";
import { CatchUpList } from "./CatchUp.tsx";
import { CatchUpState } from "./CatchUpState.tsx";
import {
	loadActivity,
	loadCatchUp,
	loadFrame,
	loadIntelligence,
	loadLaunch,
	loadMetrics,
	loadUpNext,
} from "./server.ts";
import { UpNextCard } from "./UpNext.tsx";

export const overviewMetadata: Metadata = { title: "Overview", robots: { index: false, follow: false } };

export async function OverviewPage() {
	const viewer = await getViewer();
	if (viewer.status === "unauthenticated") signIn(DASHBOARD_HOME);
	const db = requestDatabase();
	const [frame, showRole] = await Promise.all([loadFrame(), readFlag("overview-role-subtitle")]);
	const plant =
		viewer.status === "active" && viewer.discovery
			? "discovery"
			: frame.status === "ok"
				? frame.value.setup.setupComplete
					? "complete"
					: "incomplete"
				: viewer.status === "active" && db
					? await dashboardReader.resolveHome(db, viewer.authority ?? null)
					: "none";
	const home = landingFor({ status: viewer.status, plant });
	if (home !== DASHBOARD_HOME) redirect(home);

	if (frame.status === "denied")
		return (
			<>
				<OverviewHeader />
				<Card>
					<StatePanel actions={<SessionActions alternate />} tone="lock" title="You do not have access to this church">
						Your seat in this church ended, or it changed while you were signed in. Reload the page, or ask one of its
						Owners to invite you again.
					</StatePanel>
				</Card>
			</>
		);
	const ready = frame.status === "ok" ? frame.value : null;
	const failed = frame.status === "lost" ? frame : null;
	const admin = !!ready && ready.role !== "member";
	const live =
		admin &&
		!ready.firstWeek &&
		(!ready.setup.gaps.includes("add_people") || (!ready.prompts.length && !ready.notSentInvitations));
	const next = admin ? (
		<div id="up-next" className="scroll-mt-28">
			<Suspense fallback={<CardLoading label="Up next" height={240} />}>
				<UpNextSection />
			</Suspense>
		</div>
	) : null;
	const intelligence = admin ? (
		<Suspense fallback={<CardLoading label="Plant Intelligence" height={260} />}>
			<Intelligence />
		</Suspense>
	) : null;
	const launch = (
		<Suspense fallback={<CardLoading label="Launch Sunday" />}>
			<Launch admin={admin} />
		</Suspense>
	);
	const quick = ready ? <QuickActions actions={ready.actions} /> : null;
	return (
		<div className="flex flex-col gap-5">
			<PageHeader
				className={ready?.role === "member" ? "mt-[calc(34px-1lh)] mb-1.5 text-md" : "mb-1.5"}
				size="xl"
				title={ready && !live && admin ? <OverviewGreeting /> : "Overview"}
				subtitle={
					ready
						? overviewSubtitle(ready, showRole)
						: "Your church's name and phase could not load. Reload the page in a moment."
				}
			/>
			{failed ? <CardFailed what="Your next steps" loaded={failed} /> : null}
			{live ? (
				<>
					<Suspense fallback={null}>
						<Reminder />
					</Suspense>
					<div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.08fr)] items-start gap-5 max-app-lg:grid-cols-1">
						<div className="flex flex-col gap-5">
							<Suspense fallback={<CardLoading label="Core group" />}>
								<CoreGroup live />
							</Suspense>
							{launch}
						</div>
						<div className="flex flex-col gap-5">
							<Suspense fallback={<CardLoading label="People" />}>
								<Stages today={ready.today} />
							</Suspense>
							{intelligence}
						</div>
						<div className="flex flex-col gap-5">
							<Suspense fallback={<CardLoading label="Momentum" />}>
								<Momentum />
							</Suspense>
							<Suspense fallback={<CardLoading label="Needs you" />}>
								<NeedsYou frame={ready} />
							</Suspense>
							<GetStarted frame={ready} />
							{next}
							{quick}
						</div>
					</div>
				</>
			) : (
				<>
					{ready ? (
						<div className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] *:only:col-span-full items-start gap-5 max-app-md:grid-cols-1">
							<GetStarted frame={ready} />
							<div className="flex flex-col gap-5">
								<Suspense fallback={<CardLoading label="Core group" />}>
									<CoreGroup />
								</Suspense>
								{intelligence}
								<Suspense fallback={<CardLoading label="Playbook" />}>
									<Playbook />
								</Suspense>
							</div>
						</div>
					) : null}
					{next}
					<Suspense fallback={<MetricsLoading />}>
						<Metrics />
					</Suspense>
					<div className="grid grid-cols-2 items-start gap-5 max-app-md:grid-cols-1">
						{launch}
						{quick}
					</div>
				</>
			)}
			<Suspense fallback={<CardLoading label="recent changes" height={520} />}>
				<RecentChanges admin={admin} />
			</Suspense>
		</div>
	);
}

async function UpNextSection() {
	const loaded = await loadUpNext();
	if (loaded.status === "ok") return <UpNextCard data={loaded.value} />;
	return loaded.status === "denied" ? null : <CardFailed what="Up next" loaded={loaded} />;
}
async function Metrics() {
	return <MetricsCards loaded={await loadMetrics()} />;
}
async function Intelligence() {
	return <IntelligenceCard loaded={await loadIntelligence()} />;
}
async function RecentChanges({ admin }: { admin: boolean }) {
	return <ActivityCard loaded={await loadActivity()} admin={admin} />;
}
async function Launch({ admin }: { admin: boolean }) {
	return <LaunchCard loaded={await loadLaunch()} admin={admin} />;
}

export const catchUpMetadata: Metadata = { title: "Catch up", robots: { index: false, follow: false } };

export async function CatchUpPage() {
	const viewer = await getViewer();
	if (viewer.status === "unauthenticated") signIn(CATCH_UP_PATH);
	const loaded = await loadCatchUp();
	if (loaded.status === "denied") {
		const frame = await loadFrame();
		if (frame.status !== "lost")
			return <CatchUpState state={frame.status === "ok" && frame.value.role !== "member" ? "nothing" : "member"} />;
	}
	if (loaded.status !== "ok")
		return (
			<>
				<PageHeader
					title="Catch up"
					breadcrumb={[{ label: "Overview", href: DASHBOARD_HOME }, { label: "Catch up" }]}
				/>
				<CardFailed what="Catch up" loaded={loaded} />
			</>
		);
	return <CatchUpList data={loaded.value} />;
}

export function CatchUpLoading() {
	return (
		<div aria-busy="true" className="flex flex-col gap-5">
			<span className="sr-only" role="status">
				Loading Catch up
			</span>
			<Skeleton className="h-14 w-72" />
			<CardLoading label="Catch up" height={420} />
		</div>
	);
}

export function OverviewLoading() {
	return (
		<div aria-busy="true">
			<span className="sr-only" role="status">
				Loading your overview
			</span>
			<OverviewHeader />
			<div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.08fr)] items-start gap-5 max-app-lg:grid-cols-1">
				<div className="flex flex-col gap-5">
					<Card className="gap-3">
						<Skeleton height={18} width="40%" />
						<Skeleton height={12} width="30%" />
						<Skeleton height={56} width="35%" className="mt-2.5" />
						<Skeleton height={12} width="90%" />
						<Skeleton height={12} width="70%" />
					</Card>
					<Card className="gap-3">
						<Skeleton height={18} width="50%" />
						<Skeleton height={120} />
					</Card>
				</div>
				<Card className="gap-3 pb-[50px]">
					<Skeleton height={18} width="55%" />
					<Skeleton height={12} width="40%" />
					<div className="mt-2 flex flex-col gap-11">
						{[1, 2, 3, 4, 5].map((row) => (
							<Skeleton key={row} height={10} />
						))}
					</div>
				</Card>
				<div className="flex flex-col gap-5">
					<Skeleton shape="block" height={420} className="rounded-card" />
					<Card className="gap-3">
						<Skeleton height={18} width="40%" />
						<Skeleton height={44} />
						<Skeleton height={44} />
					</Card>
				</div>
			</div>
		</div>
	);
}
