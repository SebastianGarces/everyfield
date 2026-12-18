import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { codeLinkFor, onboardingCommand, onboardingEntry, provisionOrganizationFor } from "./mount";
import { namesFor, viewerOf } from "../organizations/mount";
import { getViewer, organizationSeatOf } from "@/server/request-context";
import { signIn } from "@/server/sign-in";
import { DISCOVERY_HOME, LANDING_ROUTE, ORGANIZATION_HOME } from "@everyfield/contracts/identity";
import { FOUNDATION_ARTICLES } from "./foundations";
import { addressStep, initialState, parseStep } from "./model";
import { parseEntry } from "./port";
import { OrganizationName } from "./OrganizationName";
import { RealOnboarding } from "./RealOnboarding";

export async function onboardingMetadata(): Promise<Metadata> {
	const viewer = await getViewer();
	const pending = viewer.status === "pending_domain";
	const load = pending && viewer.verified ? parseEntry(await onboardingEntry(viewer)) : null;
	const title =
		pending && !viewer.verified
			? "Confirm your email"
			: load?.kind === "organization_name"
				? load.organization === "network"
					? "Name your network"
					: "Name your church"
				: "Set up your church";
	return { title, robots: { index: false, follow: false } };
}

type Search = Promise<Record<string, string | string[] | undefined>>;
export async function OnboardingPage({ searchParams }: { searchParams: Search }) {
	const viewer = await getViewer();
	if (organizationSeatOf(viewer.authority)) redirect(ORGANIZATION_HOME);
	const context = viewer.authority?.actor.context;
	const search = await searchParams;
	const startChurch = search.start === "church";
	if (startChurch && context?.kind === "seat") redirect(LANDING_ROUTE);
	const load = parseEntry(await onboardingEntry(viewer));
	if (load.kind === "signed_out") signIn("/onboarding");
	if (load.kind === "organization") {
		if (await provisionOrganizationFor(viewer)) redirect(ORGANIZATION_HOME);
		return <RealOnboarding entry={{ kind: "elsewhere", reason: "unavailable" }} step={null} articles={[]} />;
	}
	if (load.kind === "organization_name") return <OrganizationName organization={load.organization} />;
	const raw = search.step;
	const requested = parseStep(typeof raw === "string" ? raw : null);
	if (load.entry.kind === "discovery") {
		if (!startChurch || context?.kind !== "account") redirect(DISCOVERY_HOME);
		const who = await viewerOf();
		const names =
			who.kind === "viewer"
				? await namesFor(
						who.mount.db,
						who.viewer,
						load.entry.profile.relationships.map((r) => r.organization.id),
					)
				: {};
		return <RealOnboarding entry={load.entry} step={null} articles={FOUNDATION_ARTICLES} linkNames={names} />;
	}
	if (load.entry.kind === "start" && load.entry.offer === "discovery") {
		const made = await onboardingCommand("createDiscovery", {
			requestKey: crypto.randomUUID(),
			expectedRevision: load.entry.accountRevision,
			input: {},
		});
		if (made.status === "ok") redirect(DISCOVERY_HOME);
	}
	if (startChurch && load.entry.kind === "start" && load.entry.offer === "either")
		return <RealOnboarding entry={load.entry} step={null} articles={FOUNDATION_ARTICLES} startChurch />;
	const step = addressStep(initialState(load.entry, requested));
	if (step !== (raw ?? null)) redirect(step ? `/onboarding?step=${step}` : "/onboarding");
	const connectsTo = load.entry.kind === "start" && load.entry.offer === "planter" ? await codeLinkFor(viewer) : null;
	return <RealOnboarding entry={load.entry} step={requested} articles={FOUNDATION_ARTICLES} connectsTo={connectsTo} />;
}
