"use client";

import type * as c from "@everyfield/contracts/meetings";
import { RefreshIcon, UserGroupIcon } from "@hugeicons/core-free-icons";
import {
	Button,
	Card,
	CardIcon,
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	IntentLink,
	Spinner,
	StatePanel,
	toast,
} from "@everyfield/ui/controls";
import { useState, useTransition } from "react";
import type { z } from "zod";
import { SaveNotice, useSaveIntent } from "../../components/save/parts.tsx";
import { updateRoster } from "./actions.ts";
import { previewRoster } from "./fetch.ts";
import { problemText, type Detail, type Guest, type Outcome } from "./model.ts";
import { PENDING, type Change, type PendingGuest } from "./page-state.ts";
import { loadProblem, failedIcon } from "../../components/read-failed.ts";
import type { ReadFailure } from "../../components/get-reads.ts";
import { lost } from "@everyfield/contracts/common";

type Preview = z.infer<typeof c.rosterPreview>;
type Person = Preview["add"][number];
const names = (people: Person[]) => people.map((p) => p.displayName);

export function RosterUpdate({
	meeting,
	canWrite,
	project,
	onUpdated,
}: {
	meeting: Detail;
	canWrite: boolean;
	project: (change: Change) => void;
	onUpdated: (added: Guest[], removedPersonIds: string[]) => void;
}) {
	const team = meeting.team;
	const lane = useSaveIntent({ explain: rosterProblem });
	const [, startTransition] = useTransition();
	const [open, setOpen] = useState(false);
	const [preview, setPreview] = useState<Outcome<Preview> | ReadFailure | null>(null);
	if (!team) return null;

	function review() {
		setPreview(null);
		setOpen(true);
		previewRoster(meeting.id).then(setPreview, () => setPreview(lost));
	}
	function confirm(p: Preview) {
		setOpen(false);
		startTransition(async () => {
			project({
				kind: "roster",
				add: p.add.map(pending),
				removePersonIds: p.remove.map((r) => r.personId),
			});
			await lane.save({
				what: "The guest list update",
				done: "saved",
				send: (key) =>
					updateRoster(
						key,
						meeting.id,
						p.add.map((a) => a.personId),
						p.remove.map((r) => r.personId),
					),
				ok: (value: z.infer<typeof c.rosterUpdateResult>) => {
					onUpdated(value.added, value.removedPersonIds);
					toast({ tone: "success", message: updatedText(value.added.length, value.removedPersonIds.length) });
				},
			});
		});
	}

	return (
		<>
			<SaveNotice {...lane.noticeProps} dialogOpen={open} />
			<Card
				as="section"
				variant="callout"
				tone="violet"
				aria-label="Guest list source"
				className="flex-row flex-wrap items-center gap-x-4 gap-y-3"
			>
				<CardIcon icon={UserGroupIcon} tone="violet" size={36} />
				<p className="min-w-[220px] flex-1 text-sm text-text-2">
					The guest list was copied from{" "}
					<IntentLink href={`/ministries/${team.id}`} className="font-medium text-ink underline">
						{team.name}
					</IntentLink>{" "}
					when this meeting was made. It does not follow later changes to the ministry.
				</p>
				{canWrite ? (
					<Button variant="secondary" icon={RefreshIcon} disabled={lane.wait !== null} onClick={review}>
						Update from ministry
					</Button>
				) : null}
			</Card>
			<Dialog open={open} onOpenChange={setOpen}>
				{open ? (
					<RosterDialog
						teamName={team.name}
						preview={preview}
						onRetry={review}
						onCancel={() => setOpen(false)}
						onConfirm={confirm}
					/>
				) : null}
			</Dialog>
		</>
	);
}

function RosterDialog({
	teamName,
	preview,
	onRetry,
	onCancel,
	onConfirm,
}: {
	teamName: string;
	preview: Outcome<Preview> | ReadFailure | null;
	onRetry: () => void;
	onCancel: () => void;
	onConfirm: (p: Preview) => void;
}) {
	const p = preview?.status === "ok" ? preview.value : null;
	const same = p !== null && p.add.length === 0 && p.remove.length === 0;
	return (
		<DialogContent>
			<DialogHeader
				icon={RefreshIcon}
				tone="violet"
				title={same ? "The guest list is up to date" : "Update from ministry"}
				description={
					same
						? `Everyone serving in ${teamName} now is already on the guest list.`
						: `Compare the guest list with the people serving in ${teamName} now. Nothing changes until you update.`
				}
			/>
			<DialogBody className="flex flex-col gap-4">
				{preview === null ? (
					<p role="status" className="flex items-center gap-2 py-2 text-sm text-text-3">
						<Spinner size={16} /> Comparing with {teamName}…
					</p>
				) : preview.status !== "ok" ? (
					<StatePanel tone="error" title="The comparison did not load" icon={failedIcon(preview)} headingLevel="h3">
						{preview.status === "refused"
							? rosterProblem(preview.code)
							: loadProblem(preview, "Nothing was changed. Try again.")}
					</StatePanel>
				) : (
					<>
						{preview.value.add.length ? (
							<Group title={`Add ${preview.value.add.length}`} people={names(preview.value.add)}>
								They serve in {teamName} now. They join as invited, absent, RSVP pending.
							</Group>
						) : null}
						{preview.value.remove.length ? (
							<Group title={`Remove ${preview.value.remove.length}`} people={names(preview.value.remove)}>
								They no longer serve in {teamName}. Their RSVP links close and their history stays.
							</Group>
						) : null}
						{preview.value.kept.length ? (
							<Group title={`Keep ${preview.value.kept.length}`} people={names(preview.value.kept)}>
								They no longer serve in {teamName}, but they are marked present, so they stay.
							</Group>
						) : null}
						{!same ? <p className="text-sm text-text-3">Guests you added by hand stay on the list.</p> : null}
					</>
				)}
			</DialogBody>
			<DialogFooter>
				{preview !== null && preview.status !== "ok" ? (
					<>
						<Button variant="secondary" type="button" onClick={onCancel}>
							Close
						</Button>
						<Button variant="primary" type="button" onClick={onRetry}>
							Try again
						</Button>
					</>
				) : same ? (
					<Button variant="secondary" type="button" onClick={onCancel}>
						Close
					</Button>
				) : (
					<>
						<Button variant="secondary" type="button" onClick={onCancel}>
							Cancel
						</Button>
						<Button variant="primary" type="button" disabled={p === null} onClick={() => p && onConfirm(p)}>
							Update guest list
						</Button>
					</>
				)}
			</DialogFooter>
		</DialogContent>
	);
}

function Group({ title, people, children }: { title: string; people: string[]; children: string | string[] }) {
	return (
		<section className="flex flex-col gap-1.5">
			<h3 className="font-sans text-sm font-semibold text-ink">{title}</h3>
			<p className="text-sm text-text-2">{children}</p>
			<ul className="flex flex-wrap gap-1.5">
				{people.map((name, i) => (
					<li
						key={`${name}-${i}`}
						className="rounded-pill border border-line bg-surface-raised px-2.5 py-0.5 text-sm text-ink"
					>
						{name}
					</li>
				))}
			</ul>
		</section>
	);
}

function pending(p: Person): PendingGuest {
	return {
		id: `${PENDING}${p.personId}`,
		revision: null,
		person: { personId: p.personId, displayName: p.displayName, state: "live" },
		inviter: null,
		rsvp: "pending",
		rsvpSource: null,
		rsvpBy: null,
		rsvpAt: null,
		presence: "absent",
		hasCard: false,
		walkIn: false,
	};
}

function updatedText(added: number, removed: number) {
	const parts = [added ? `${added} added` : null, removed ? `${removed} removed` : null].filter(Boolean);
	return parts.length ? `Guest list updated: ${parts.join(", ")}.` : "The guest list was already up to date.";
}

function rosterProblem(code: string) {
	if (code === "conflict")
		return "The ministry or the guest list changed since you opened the update. Nothing was changed. Open it again to see the latest.";
	return problemText(code);
}
