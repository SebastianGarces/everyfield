"use client";

import { Checkbox, Field, Input, Radio, RadioGroup, SegmentedControl, Select, Textarea } from "@everyfield/ui/controls";
import { cn, useViewerNow } from "@everyfield/ui/foundations";
import { useChurchZone } from "../../components/church-zone.ts";
import { churchMinute } from "@everyfield/contracts/common";
import { zonedFieldLabel } from "../../components/time.ts";
import { useId } from "react";
import {
	CHANNEL_LABEL,
	CHANNELS,
	contactRange,
	NOTES_MAX,
	OUTCOME_HINT,
	OUTCOME_LABEL,
	OUTCOMES,
	originText,
	pickOutcome,
	type Draft,
	type DraftErrors,
	type DutyItem,
	type OutcomeValue,
} from "./model.ts";

export function OutcomeFields({
	draft,
	onDraft,
	errors,
	completable,
	outcomes = OUTCOMES,
	personName,
	alsoFinish = [],
}: {
	draft: Draft;
	onDraft: (d: Draft) => void;
	errors: DraftErrors;
	completable: boolean;
	outcomes?: readonly OutcomeValue[];
	personName: string;
	alsoFinish?: readonly Pick<DutyItem, "taskId" | "origin">[];
}) {
	const groupLabel = useId();
	const groupError = useId();
	const set = (patch: Partial<Draft>) => onDraft({ ...draft, ...patch });
	const contacted = draft.outcome === "contacted";
	const reached = contacted || draft.outcome === "attempted_no_contact";
	return (
		<div className="flex flex-col gap-5">
			<div className="flex flex-col gap-1.5">
				<span id={groupLabel} className="text-sm font-medium text-ink-2">
					What happened?
				</span>
				<RadioGroup
					aria-labelledby={groupLabel}
					aria-required="true"
					data-invalid={errors.outcome ? "true" : undefined}
					value={draft.outcome}
					onValueChange={(v) => onDraft(pickOutcome(draft, v as OutcomeValue))}
					className="grid grid-cols-1 gap-2"
				>
					{outcomes.map((o) => (
						<Radio
							key={o}
							value={o}
							label={OUTCOME_LABEL[o]}
							description={OUTCOME_HINT[o]}
							aria-describedby={errors.outcome ? groupError : undefined}
							className={cn(
								"rounded-card bg-surface-raised px-3.5 py-2 shadow-[inset_0_0_0_1px_var(--ef-line-2)] transition-[box-shadow] duration-150 has-[[data-state=checked]]:shadow-[inset_0_0_0_2px_var(--ef-ink)]",
							)}
						/>
					))}
				</RadioGroup>
				<div aria-live="polite" className="empty:sr-only">
					{errors.outcome ? (
						<p id={groupError} className="text-xs font-medium text-magenta-600">
							{errors.outcome}
						</p>
					) : null}
				</div>
			</div>

			{draft.outcome && draft.outcome !== "no_longer_needed" ? (
				<WhenField draft={draft} onDraft={onDraft} errors={errors} required={contacted} />
			) : null}

			{reached ? (
				<Field label="How" optional>
					<Select
						value={draft.channel}
						onValueChange={(v) => set({ channel: v as Draft["channel"] })}
						placeholder="Choose how"
						options={CHANNELS.map((c) => ({ value: c, label: CHANNEL_LABEL[c] }))}
					/>
				</Field>
			) : null}

			{draft.outcome ? (
				<Field
					label="Note"
					optional
					hint={`Facts about this follow-up only, such as a good time to call back. ${draft.notes.length.toLocaleString("en-US")} of ${NOTES_MAX.toLocaleString("en-US")} characters.`}
					error={errors.notes}
				>
					<Textarea value={draft.notes} onChange={(e) => set({ notes: e.target.value })} rows={3} />
				</Field>
			) : null}

			{completable && draft.outcome && draft.outcome !== "no_longer_needed" ? (
				<div className="flex flex-col gap-2">
					<Checkbox
						checked={draft.complete}
						onCheckedChange={(v) => set({ complete: v === true })}
						label="Mark the follow-up done"
						description={
							draft.outcome === "attempted_no_contact"
								? `Leave it open to try ${personName} again.`
								: "Done and contact are separate. Only Contacted counts as contact."
						}
					/>
					{contacted && draft.complete && alsoFinish.length ? (
						<p className="rounded-md bg-surface px-3.5 py-2.5 text-sm text-text-2">
							This contact also finishes{" "}
							{alsoFinish.length === 1 ? "your other follow-up" : `${alsoFinish.length} other follow-ups`} for{" "}
							{personName}: {alsoFinish.map((d) => originText(d.origin)).join(", ")}.
						</p>
					) : null}
				</div>
			) : null}
		</div>
	);
}

function WhenField({
	draft,
	onDraft,
	errors,
	required,
}: {
	draft: Draft;
	onDraft: (d: Draft) => void;
	errors: DraftErrors;
	required: boolean;
}) {
	const error = useId();
	const now = useViewerNow();
	const zone = useChurchZone();
	const latest = now === null ? undefined : churchMinute(now, zone);
	const earliest = now === null ? undefined : churchMinute(contactRange(new Date(now), zone).from.getTime(), zone);
	return (
		<div className="flex flex-col gap-1.5">
			<span aria-hidden="true" className="text-sm font-medium text-ink-2">
				{required ? "When did you talk?" : "When did it happen?"}
				{required ? null : <span className="font-normal text-text-3"> · Optional, now if left blank</span>}
			</span>
			<div data-invalid={errors.when ? "true" : undefined} className="min-w-0">
				<SegmentedControl
					label={
						errors.when
							? `${required ? "When did you talk?" : "When did it happen?"} ${errors.when}`
							: required
								? "When did you talk?"
								: "When did it happen?"
					}
					value={draft.when as "now" | "earlier"}
					onValueChange={(when) =>
						onDraft({
							...draft,
							when,
							at: when === "earlier" && !draft.at ? (latest ?? "") : draft.at,
						})
					}
					options={[
						{ value: "now", label: "Just now" },
						{ value: "earlier", label: "Earlier" },
					]}
					className={cn(
						"w-full *:flex-1 *:justify-center",
						errors.when && "shadow-[inset_0_0_0_1.5px_var(--ef-magenta-500)]",
					)}
				/>
			</div>
			<div aria-live="polite" className="empty:sr-only">
				{errors.when ? (
					<p id={error} className="text-xs font-medium text-magenta-600">
						{errors.when}
					</p>
				) : null}
			</div>
			{draft.when === "earlier" ? (
				<Field label={zonedFieldLabel("Date and time", zone, now)} error={errors.at} className="mt-2">
					<Input
						type="datetime-local"
						value={draft.at}
						min={earliest}
						max={latest}
						onChange={(e) => onDraft({ ...draft, at: e.target.value })}
					/>
				</Field>
			) : null}
		</div>
	);
}
