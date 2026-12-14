"use client";

import type { OrganizationCode } from "@everyfield/contracts/identity";
import type { pipelineAggregateAccessResult, pipelineConsentResult } from "@everyfield/contracts/organizations";
import { SettingsPageDialog } from "../settings/SettingsDialogSlot";
import { PageHeader } from "@everyfield/ui/controls";
import { useMemo } from "react";
import type { z } from "zod";
import { Connections, type ConnectionsData } from "./Connections";
import type { InviteTarget } from "./InviteDialog";
import { PipelineAccessNote, PipelineTotals } from "./Pipeline";
import {
	answerReceived,
	createNames,
	readConsent,
	readResidency,
	readSharing,
	realRun,
	realSend,
	saveConsent,
	saveDiscovery,
	saveResidency,
	saveSharingChoice,
} from "./real";
import { ResidencySharing, type ResidencyRow } from "./Residency";
import { SignupCodes } from "./SignupCodes";
import type { SharingPrompt } from "@everyfield/contracts/wiki";
import { WikiSharingCard } from "../wiki/prompt-card.tsx";

export type SharingPageData = {
	kind: "plant" | "sending_church" | "sending_network" | "discovery" | "account";
	canManage: boolean;
	zone: string | null;
	revision: string;
	names: Record<string, string>;
	targets: InviteTarget[];
	pipeline: { networkName: string; consent: Extract<z.infer<typeof pipelineConsentResult>, { status: "available" }> }[];
	aggregate: z.infer<typeof pipelineAggregateAccessResult> | null;
	residencies: ({ linkId: string; organizationName: string } & ResidencyRow)[];
	connections: ConnectionsData | null;
	prompts: SharingPrompt[];
	codes: { items: OrganizationCode[]; zone: string; origin: string } | null;
};

const INTRO: Record<SharingPageData["kind"], string> = {
	plant: "Choose who your church works with. Names and personal details are never shared.",
	discovery: "Sending churches and networks you are connected with while you explore planting.",
	sending_church: "Churches, networks and people connected with you, and what you share with each.",
	sending_network: "Churches, sending churches and people connected with your network.",
	account: "What you share from your residency. Only you can change it.",
};

export function RealSharing({ data }: { data: SharingPageData }) {
	const names = useMemo(
		() =>
			createNames({ ...data.names, ...Object.fromEntries(data.targets.map((t) => [t.pair.organization.id, t.name])) }),
		[data.names, data.targets],
	);
	const subject = data.kind === "plant" || data.kind === "discovery";
	const inSettings = data.kind === "plant" || data.kind === "sending_network";
	const content = (
		<div className="mx-auto flex max-w-[880px] flex-col gap-6">
			{inSettings ? null : <PageHeader title="Sharing and privacy" subtitle={INTRO[data.kind]} />}
			{data.kind === "account" ? null : (
				<Connections
					side={subject ? "subject" : "organization"}
					load={names.load}
					initial={data.connections ?? undefined}
					readMore={names.readMore}
					canManage={data.canManage}
					nameOf={names.nameOf}
					zone={data.zone}
					run={realRun}
					send={realSend}
					end={names.end}
					readSharing={data.kind === "plant" ? { read: readSharing, save: saveSharingChoice } : undefined}
					saveDiscovery={data.kind === "discovery" ? saveDiscovery : undefined}
					answer={subject ? undefined : answerReceived}
					aside={
						data.prompts.length
							? (relationship, reload) => {
									const prompt = data.prompts.find(
										(p) => p.relationshipId === relationship.id && p.revision === relationship.revision,
									);
									return prompt ? <WikiSharingCard prompt={prompt} onDone={reload} className="mb-3" /> : null;
								}
							: undefined
					}
					invite={
						data.kind !== "sending_network"
							? { targets: data.targets, readDisclosure: names.readDisclosure, expectedRevision: data.revision }
							: undefined
					}
				/>
			)}
			{data.codes ? (
				<SignupCodes
					initial={data.codes.items}
					zone={data.codes.zone}
					origin={data.codes.origin}
					revision={data.revision}
				/>
			) : null}
			{data.pipeline.map(({ networkName, consent }) => (
				<PipelineTotals
					key={consent.relationshipId}
					relationshipId={consent.relationshipId}
					networkName={networkName}
					canManage={data.canManage}
					initial={consent}
					read={readConsent}
					save={saveConsent}
				/>
			))}
			{data.aggregate ? <PipelineAccessNote access={data.aggregate} /> : null}
			{data.residencies.map(({ linkId, organizationName, sharing, linkRevision }) => (
				<ResidencySharing
					key={linkId}
					linkId={linkId}
					organizationName={organizationName}
					initial={{ sharing, linkRevision }}
					read={readResidency}
					save={saveResidency}
					run={realRun}
				/>
			))}
		</div>
	);
	return inSettings ? (
		<SettingsPageDialog section="sharing" description={INTRO[data.kind]}>
			{content}
		</SettingsPageDialog>
	) : (
		content
	);
}
