import { signIn } from "@/server/sign-in";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { viewerZone, ZONE_COOKIE } from "../../components/viewer-zone";
import { Card } from "@everyfield/ui/controls";
import { NotAvailable } from "../access/AccessStates";
import {
	idsIn,
	namesFor,
	pendingFor,
	query,
	readHistory,
	readWithdrawnInvitations,
	readDiscoverySharing,
	readPipelineConsents,
	readPlantSharing,
	readSharedFoundations,
	receivedFor,
	ownResidencyLinks,
	scopeOf,
	subjectFacts,
	targetsFor,
	viewerOf,
} from "./mount";
import { pipelineAggregateAccessRequest } from "@everyfield/contracts/organizations";
import { receivedIds, withdrawnIds } from "./connection-reads";
import { RealRespond } from "./RealRespond";
import { RealSharing, type SharingPageData } from "./RealSharing";
import { sharingPrompts } from "../wiki/prompts.ts";

export const sharingMetadata: Metadata = { title: "Sharing and privacy", robots: { index: false, follow: false } };
export const respondMetadata: Metadata = { title: "Connection request", robots: { index: false, follow: false } };

export async function SharingPage() {
	const who = await viewerOf();
	if (who.kind === "signed_out") signIn("/settings/sharing");
	const refused = (
		<div className="py-12">
			<Card className="mx-auto max-w-[560px]">
				<NotAvailable scope="page" homeHref="/onboarding" />
			</Card>
		</div>
	);
	if (who.kind !== "viewer") return refused;
	const { mount: m, viewer } = who;
	const listed = viewer.kind !== "account";
	const deviceZone = viewerZone((await cookies()).get(ZONE_COOKIE)?.value) ?? "UTC";
	const [
		residencies,
		facts,
		targets,
		pipeline,
		aggregate,
		history,
		pending,
		received,
		sharing,
		discovery,
		foundations,
		prompts,
		withdrawn,
	] = await Promise.all([
		ownResidencyLinks(),
		listed ? subjectFacts(m.db, viewer, deviceZone) : { revision: "0", zone: deviceZone },
		viewer.canManage ? targetsFor(m.db, viewer, new Set()) : Promise.resolve([]),
		readPipelineConsents(m.db, who.authority),
		viewer.kind === "sending_network" && viewer.selected.kind === "organization"
			? query(m, who.authority, viewer.selected, (tx, s, o) =>
					m.adapter["pipelineSharing.checkAggregateAccess"](
						tx,
						s,
						o,
						pipelineAggregateAccessRequest.parse({ network: viewer.selected }),
					),
				)
			: Promise.resolve(null),
		listed ? readHistory(m.db, who.authority, scopeOf(viewer)) : null,
		listed ? pendingFor(m.db, viewer) : [],
		receivedFor(m, who.authority, viewer),
		listed ? readPlantSharing(m.db, who.authority) : {},
		listed ? readDiscoverySharing(m.db, who.authority) : {},
		listed ? readSharedFoundations(m.db, who.authority) : {},
		viewer.kind === "plant" ? sharingPrompts(who.authority) : [],
		listed ? readWithdrawnInvitations(m.db, who.authority, scopeOf(viewer)) : [],
	]);
	if (!listed && residencies.length === 0) return refused;
	const names = await namesFor(m.db, viewer, [
		...(history?.status === "available" ? idsIn(history) : []),
		...pending.map((p) => p.pair.organization.id),
		...received.flatMap(receivedIds),
		...withdrawn.flatMap(withdrawnIds),
	]);
	const data: SharingPageData = {
		kind: viewer.kind,
		canManage: viewer.canManage,
		zone: facts.zone,
		revision: facts.revision,
		names,
		targets,
		pipeline,
		aggregate: aggregate?.status === "ok" ? aggregate.value : null,
		residencies,
		connections: history ? { history, pending, received, sharing, discovery, foundations, withdrawn } : null,
		prompts,
	};
	return <RealSharing data={data} />;
}

type Search = Promise<Record<string, string | string[] | undefined>>;
export async function RespondPage({ searchParams }: { searchParams: Search }) {
	const raw = (await searchParams).invitation;
	return <RealRespond invitationId={typeof raw === "string" ? raw : null} />;
}
