import { requestDatabase } from "@/server/database";
import { readFlag } from "@/server/flags";
import { getViewer } from "@/server/request-context";
import { signIn } from "@/server/sign-in";
import { DASHBOARD_HOME, landingFor } from "@everyfield/contracts/identity";
import { CATCH_UP_PATH } from "@everyfield/contracts/tasks";
import { dashboardReader } from "@everyfield/domain/dashboard";
import { PageHeader, Skeleton, StatePanel } from "@everyfield/ui/controls";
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
	const framing = loadFrame();
	const plant =
		viewer.status === "active" && viewer.discovery
			? "discovery"
			: viewer.status === "active" && db
				? await dashboardReader.resolveHome(db, viewer.authority ?? null)
				: "none";
	const home = landingFor({ status: viewer.status, plant });
	if (home !== DASHBOARD_HOME) redirect(home);

	const [frame, showRole] = await Promise.all([framing, readFlag("overview-role-subtitle")]);
	if (frame.status === "denied")
		return (
			<StatePanel tone="lock" title="You do not have access to this church">
				Your seat in this church ended, or it changed while you were signed in. Reload the page, or ask one of its
				Owners to invite you again.
			</StatePanel>
		);
	const ready = frame.status === "ok" ? frame.value : null;
	const failed = frame.status === "lost" ? frame : null;
	return (
		<div className="flex flex-col gap-5">
			<PageHeader
				className="mb-1.5"
				size="xl"
				title="Overview"
				subtitle={
					ready
						? overviewSubtitle(ready, showRole)
						: "Your church's name and phase could not load. Reload the page in a moment."
				}
			/>
			{ready ? <GetStarted frame={ready} /> : null}
			{failed ? <CardFailed what="Your next steps" loaded={failed} /> : null}
			{ready && ready.role !== "member" ? (
				<div id="up-next" className="scroll-mt-28">
					<Suspense fallback={<CardLoading label="Up next" height={240} />}>
						<UpNextSection />
					</Suspense>
				</div>
			) : null}
			<Suspense fallback={<MetricsLoading />}>
				<Metrics />
			</Suspense>
			{ready && ready.role !== "member" ? (
				<Suspense fallback={<CardLoading label="Plant Intelligence" height={260} />}>
					<Intelligence />
				</Suspense>
			) : null}
			<div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] items-start gap-5 max-app-md:grid-cols-1">
				<Suspense fallback={<CardLoading label="recent changes" height={520} />}>
					<RecentChanges admin={ready ? ready.role !== "member" : false} />
				</Suspense>
				<div className="flex flex-col gap-5 max-app-md:order-first">
					<Suspense fallback={<CardLoading label="Launch Sunday" />}>
						<Launch admin={ready ? ready.role !== "member" : false} />
					</Suspense>
					{ready ? <QuickActions actions={ready.actions} /> : null}
				</div>
			</div>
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
		<div aria-busy="true" className="flex flex-col gap-5">
			<span className="sr-only" role="status">
				Loading your overview
			</span>
			<Skeleton className="h-14 w-72" />
			<MetricsLoading />
			<div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] items-start gap-5 max-app-md:grid-cols-1">
				<CardLoading label="recent changes" height={520} />
				<CardLoading label="Launch Sunday" />
			</div>
		</div>
	);
}
