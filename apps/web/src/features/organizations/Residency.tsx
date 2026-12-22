"use client";

import {
	leaveResidencyRequest,
	setResidencySharingRequest,
	type residencySharingResult,
	type residentChoices,
} from "@everyfield/contracts/organizations";
import { UserGroupIcon } from "@hugeicons/core-free-icons";
import { Button, Card, CardIcon, Checkbox, ConfirmDialog, Skeleton, Spinner, Switch } from "@everyfield/ui/controls";
import { LoadableView, StatusBadge } from "@everyfield/ui/display";
import { useCallback, useId, useState } from "react";
import type { z } from "zod";
import { NotAvailable } from "../access/AccessStates";
import { useResidency } from "../residency/context.ts";
import { useIntent, useLoad } from "../../components/intent.ts";
import { PrivateLine, ProblemLine } from "./parts";
import type { Run } from "./port";

type ResidentChoices = z.infer<typeof residentChoices>;
type Key = keyof ResidentChoices;
type Sharing = z.infer<typeof residencySharingResult>;

const RESIDENT_TEXT: Record<Key, { label: string; description: string }> = {
	shareFoundations: { label: "Foundation progress", description: "Which of the six foundations you have completed" },
	shareMilestones: { label: "Milestone progress", description: "The residency milestones you reach" },
};
const KEYS = Object.keys(RESIDENT_TEXT) as Key[];
const PRIVATE =
	"Your reading, notes and documents stay yours. They are never shared, and no one gets a seat in your account.";

export function ResidencyDisclosure({
	organizationName,
	onAccept,
}: {
	organizationName: string;
	onAccept: (choices: ResidentChoices) => void | Promise<void>;
}) {
	const [choices, setChoices] = useState<ResidentChoices>({ shareFoundations: false, shareMilestones: false });
	const [busy, setBusy] = useState(false);
	return (
		<Card as="section" aria-labelledby="residency-disclosure" className="mx-auto w-full max-w-[560px]">
			<div className="flex items-start gap-4">
				<CardIcon icon={UserGroupIcon} tone="teal" />
				<div className="min-w-0 flex-1">
					<h1 id="residency-disclosure" className="font-title text-title-md tracking-[-0.02em] text-ink">
						Join the residency at {organizationName}
					</h1>
					<p className="mt-1 text-text-2">
						Choose what {organizationName} can see about your progress. You can change this later.
					</p>
				</div>
			</div>
			<div className="mt-5 flex flex-col gap-4">
				{KEYS.map((key) => (
					<Checkbox
						key={key}
						checked={choices[key]}
						onCheckedChange={(v) => setChoices({ ...choices, [key]: v === true })}
						label={`Share ${RESIDENT_TEXT[key].label.toLowerCase()}`}
						description={RESIDENT_TEXT[key].description}
					/>
				))}
			</div>
			<PrivateLine>
				{organizationName} never sees your reading history, reflections or documents, and accepting gives you no seat
				there. You see your program, meetings, milestones and reading in My residency.
			</PrivateLine>
			<div className="mt-6 flex justify-end">
				<Button
					variant="primary"
					loading={busy}
					onClick={async () => {
						setBusy(true);
						try {
							await onAccept(choices);
						} finally {
							setBusy(false);
						}
					}}
				>
					Accept and join
				</Button>
			</div>
		</Card>
	);
}

export type ResidencyRow = { sharing: Sharing; linkRevision: string };
export type ReadResidency = (linkId: string) => Promise<ResidencyRow>;
export type SaveResidency = (
	command: ReturnType<typeof setResidencySharingRequest.parse>,
) => Promise<ResidencyRow | null>;

export function ResidencySharing({
	linkId,
	organizationName,
	initial,
	read,
	save,
	run,
}: {
	linkId: string;
	organizationName: string;
	initial?: ResidencyRow;
	read: ReadResidency;
	save: SaveResidency;
	run: Run;
}) {
	const titleId = useId();
	const fetch = useCallback(() => read(linkId), [linkId, read]);
	const { state, reload: load, update, refreshing } = useLoad(fetch, "Your residency sharing did not load", initial);

	return (
		<Card as="section" aria-labelledby={titleId} className="w-full">
			<div className="flex items-center gap-3">
				<CardIcon icon={UserGroupIcon} tone="teal" size={36} />
				<div className="min-w-0 flex-1">
					<h2 id={titleId} className="font-sans font-semibold tracking-normal text-ink">
						Residency with {organizationName}
					</h2>
					<p className="text-sm text-text-3">Only you can change what is shared.</p>
				</div>
			</div>
			<LoadableView
				state={state}
				empty={{ title: "" }}
				loadingLabel="Loading your residency sharing"
				skeleton={
					<div className="mt-4 flex flex-col gap-3">
						<Skeleton shape="line" height={28} />
						<Skeleton shape="line" height={28} />
					</div>
				}
			>
				{({ sharing: data, linkRevision }) =>
					data.status === "unavailable" ? (
						<NotAvailable scope="section" />
					) : data.status === "ended" ? (
						<p className="mt-4 text-text-2">You left this residency. Nothing is shared with {organizationName}.</p>
					) : (
						<ActiveResidency
							key={data.consentRevision}
							data={data}
							linkRevision={linkRevision}
							organizationName={organizationName}
							save={save}
							onSaved={(row) => update(() => row)}
							run={run}
							reload={load}
							refreshing={refreshing}
						/>
					)
				}
			</LoadableView>
		</Card>
	);
}

function ActiveResidency({
	data,
	linkRevision,
	organizationName,
	refreshing,
	save: send,
	onSaved,
	run,
	reload,
}: {
	data: Extract<Sharing, { status: "active" }>;
	linkRevision: string;
	organizationName: string;
	refreshing: boolean;
	save: SaveResidency;
	onSaved: (row: ResidencyRow) => void;
	run: Run;
	reload: () => void;
}) {
	const save = useIntent<object>("residency");
	const frame = useResidency();
	const [busy, setBusy] = useState<{ key: Key; value: boolean } | null>(null);

	const toggle = (key: Key) => async (value: boolean) => {
		if (save.held || busy || refreshing) return;
		setBusy({ key, value });
		const result = await save.run(
			key,
			(requestKey) =>
				setResidencySharingRequest.parse({
					requestKey,
					expectedRevision: linkRevision,
					input: {
						linkId: data.linkId,
						expectedConsentRevision: data.consentRevision,
						choices: { ...data.choices, [key]: value },
					},
				}),
			send,
			(row) => row !== null,
		);
		if (result.ok && result.reply) onSaved(result.reply);
		else setBusy(null);
	};

	const onLeave = async () => {
		const result = await save.run(
			"leave",
			(requestKey) =>
				leaveResidencyRequest.parse({
					requestKey,
					expectedRevision: linkRevision,
					input: { linkId: data.linkId, expectedConsentRevision: data.consentRevision },
				}),
			(command) => run("residency.leave", command),
			(r) => r.status === "committed",
		);
		if (result.ok) {
			frame.left();
			return reload();
		}
		return {
			refused:
				result.problem === "refused"
					? "You did not leave. Your sharing changed somewhere else. Close this and check again."
					: result.problem === "busy"
						? "A sharing change is still unconfirmed. Close this, then use Load latest."
						: "We could not confirm that you left. Check your connection, then try again.",
		};
	};

	return (
		<>
			<ul className="mt-3 flex flex-col">
				{KEYS.map((key) => {
					const mine = busy?.key === key;
					const checked = mine ? busy.value : data.choices[key];
					return (
						<li key={key} className="flex items-center gap-3 border-t border-line py-3 first:border-t-0">
							<div className="min-w-0 flex-1">
								<p className="font-medium text-ink">{RESIDENT_TEXT[key].label}</p>
								<p className="text-sm text-text-3">{RESIDENT_TEXT[key].description}</p>
							</div>
							{mine ? (
								<>
									<Spinner size={14} className="text-text-3" />
									<span className="sr-only" role="status">
										Saving
									</span>
								</>
							) : (
								<StatusBadge
									status={checked ? "positive" : "unknown"}
									size="sm"
									fill="soft"
									plain
									className="max-app-sm:hidden"
								>
									{checked ? "Shared" : "Not shared"}
								</StatusBadge>
							)}
							<Switch
								checked={checked}
								onCheckedChange={toggle(key)}
								disabled={busy !== null || save.held !== null || refreshing}
								aria-label={`Share ${RESIDENT_TEXT[key].label.toLowerCase()} with ${organizationName}`}
							/>
						</li>
					);
				})}
			</ul>
			<ProblemLine
				problem={save.problem}
				refused="Your choice was not saved. It changed somewhere else. Load the latest and try again."
				action={
					<Button
						size="sm"
						variant="secondary"
						onClick={() => {
							save.release();
							reload();
						}}
					>
						Load latest
					</Button>
				}
			/>
			<PrivateLine>{PRIVATE}</PrivateLine>
			<div className="mt-5 border-t border-line pt-4">
				<ConfirmDialog
					layout="consequences"
					tone="danger"
					title={`Leave the residency at ${organizationName}?`}
					consequences={[
						`${organizationName} stops seeing your progress right away, also in saved reports.`,
						"Your reading, notes and documents stay yours.",
						`Records ${organizationName} keeps on its own, like your enrollment dates, stay with them.`,
						`This link cannot be used again. ${organizationName} can invite you again.`,
					]}
					confirmLabel="Leave residency"
					onConfirm={onLeave}
					trigger={
						<Button
							variant="ghost"
							size="sm"
							className="-ml-3"
							disabled={refreshing || busy !== null || save.held !== null}
						>
							Leave residency
						</Button>
					}
				/>
			</div>
		</>
	);
}
