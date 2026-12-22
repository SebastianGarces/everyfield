"use client";

import { counted, countWord, dayText, namesText } from "@everyfield/contracts/common";
import { Delete02Icon, Edit02Icon, UserIcon } from "@hugeicons/core-free-icons";
import type * as people from "@everyfield/contracts/people";
import {
	Button,
	ConfirmDialog,
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	Field,
	InlineAlert,
	Input,
	Select,
	Skeleton,
	Textarea,
} from "@everyfield/ui/controls";
import { useState } from "react";
import {
	changesKept,
	CHOOSE_FIRST,
	mergeDraft,
	pickField,
	pickTyped,
	type ConflictField,
	type Picks,
} from "../../components/save/conflict.ts";
import { useProblemFocus } from "../../components/save/parts.tsx";
import { SaveConflict } from "../../components/save/SaveConflict.tsx";
import type { z } from "zod";
import { classifyAdult, restorePerson, retirePerson, updatePerson, type Receipt } from "./actions.ts";
import type { EntryFields } from "./ActivityCard.tsx";
import { changedFields, CLASSIFICATION_LABEL, CLASSIFICATIONS, SOURCE_LABEL, SOURCES } from "./model.ts";
import { runSave, type PersonStore } from "./person.store.ts";
import { FormProblem, fresh, isConflict, problemOf, problemText, usePersonState, useWarnings } from "./parts.tsx";
import type { PersonDraft } from "./StageDialog.tsx";

type PlantPerson = z.infer<typeof people.plantPerson>;
type Store = PersonStore<PlantPerson, PersonDraft>;
const ACCOUNT_OWNED: readonly string[] = ["displayName", "firstName", "lastName", "email"];
type Reported = { onSaved: (receipt: Receipt, entry: EntryFields) => void; onConflict: () => void };

const PROFILE = [
	"displayName",
	"firstName",
	"lastName",
	"email",
	"phone",
	"street",
	"city",
	"stateProvince",
	"postalCode",
	"country",
	"source",
	"sourceDetails",
	"summaryNotes",
	"birthDate",
] as const;
type ProfileKey = (typeof PROFILE)[number];
type Profile = Record<ProfileKey, string>;
type ProfileDraft = { base: Profile; values: Profile; picks?: Picks };

function profileOf(p: PlantPerson): Profile {
	const out = {} as Profile;
	for (const k of PROFILE) out[k] = (p[k] as string | null) ?? "";
	return out;
}
function patchOf(draft: ProfileDraft): Record<string, string | null> {
	const changed = changedFields(draft.base, draft.values);
	const patch: Record<string, string | null> = {};
	for (const [k, v] of Object.entries(changed) as [ProfileKey, string][])
		patch[k] = k === "displayName" || k === "source" ? v.trim() : v.trim() === "" ? null : v.trim();
	return patch;
}

const LABEL: Record<Exclude<ProfileKey, "source" | "summaryNotes" | "sourceDetails" | "birthDate">, string> = {
	displayName: "Name",
	firstName: "First name",
	lastName: "Last name",
	email: "Email",
	phone: "Phone",
	street: "Street",
	city: "City",
	stateProvince: "State or province",
	postalCode: "Postal code",
	country: "Country",
};

const PERSON = "this person";
const PROFILE_FIELDS: readonly ConflictField<Profile>[] = PROFILE.map((key) => ({
	key,
	label:
		key === "source"
			? "Source"
			: key === "sourceDetails"
				? "Source details"
				: key === "summaryNotes"
					? "Summary"
					: key === "birthDate"
						? "Birth date"
						: LABEL[key],
	text: (p) =>
		key === "source"
			? (SOURCE_LABEL[p.source as keyof typeof SOURCE_LABEL] ?? p.source)
			: key === "birthDate" && p.birthDate
				? dayText(p.birthDate)
				: p[key],
}));

export function EditProfileDialog({
	open,
	onOpenChange,
	store,
	accountOwner,
	onSaved,
	onConflict,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	store: Store;
	accountOwner: "you" | "them" | null;
} & Reported) {
	const state = usePersonState(store);
	const person = state.saved;
	const pending = state.pending === "profile";
	const draft = state.drafts.profile as ProfileDraft | undefined;
	const latest = profileOf(person);
	const base = draft?.base ?? latest;
	const picks = draft?.picks ?? {};
	const { values, rows, unchosen } = mergeDraft({
		base,
		mine: draft?.values ?? latest,
		latest,
		picks,
		fields: PROFILE_FIELDS,
	});
	const conflicted = state.errors.profile === "conflict";
	const [focusProblem, refuseProblem] = useProblemFocus();
	const [touched, setTouched] = useState(false);
	const [confirming, setConfirming] = useState(false);
	const dirty = draft ? Object.keys(changedFields(draft.base, draft.values)).length > 0 : false;
	const set = (k: ProfileKey, v: string) =>
		store.getState().actions.edit("profile", {
			base,
			values: { ...(draft?.values ?? latest), [k]: v },
			picks: pickTyped(picks, latest, { [k]: v }),
		});
	const choose = (field: string, pick: "saved" | "mine") =>
		draft && store.getState().actions.edit("profile", { ...draft, picks: pickField(picks, latest, field, pick) });
	const discard = () => {
		store.getState().actions.discard("profile");
		setTouched(false);
		onOpenChange(false);
	};
	const nameMissing = values.displayName.trim() === "";

	const close = (next: boolean) => {
		if (pending) return;
		if (!next && dirty) return setConfirming(true);
		if (!next) store.getState().actions.discard("profile");
		setTouched(false);
		onOpenChange(next);
	};

	async function save(event: React.FormEvent) {
		event.preventDefault();
		setTouched(true);
		if (!draft) return;
		if (nameMissing || unchosen) return refuseProblem();
		const patch = patchOf({ base: latest, values });
		if (!Object.keys(patch).length) return discard();
		const rev = person.revision;
		const result = await runSave(store, "profile", { patch, rev }, (key) => updatePerson(key, rev, person.id, patch), {
			fresh,
			toPerson: (v) => v.person,
		});
		if (result?.status === "ok") {
			setTouched(false);
			onOpenChange(false);
			onSaved(result.value.receipt, { kind: "activity", action: "updated" });
		} else if (isConflict(result)) {
			setTouched(false);
			onConflict();
		}
	}

	const owned = (k: keyof typeof LABEL) => accountOwner !== null && ACCOUNT_OWNED.includes(k);
	const text = (k: keyof typeof LABEL, props: Partial<React.ComponentProps<typeof Input>> = {}) => (
		<Field
			label={LABEL[k]}
			optional={k !== "displayName" && !owned(k)}
			error={k === "displayName" && touched && nameMissing ? "Enter a name." : null}
		>
			<Input
				value={values[k]}
				readOnly={pending}
				disabled={owned(k)}
				maxLength={k === "email" ? 320 : 255}
				autoComplete="off"
				onChange={(e) => set(k, e.target.value)}
				{...props}
			/>
		</Field>
	);

	return (
		<>
			<Dialog open={open} onOpenChange={close}>
				<DialogContent size="lg" aria-busy={pending || undefined}>
					<form ref={focusProblem} onSubmit={save} noValidate className="contents">
						<DialogHeader icon={Edit02Icon} title="Edit profile" description={person.displayName} />
						<DialogBody className="flex flex-col gap-5">
							<SaveConflict
								what={PERSON}
								rows={rows}
								asked={touched}
								focus={conflicted}
								disabled={pending}
								onPick={choose}
								onKeepSaved={discard}
							/>
							{accountOwner ? (
								<p className="text-sm text-text-2 text-pretty">
									{accountOwner === "you"
										? "Your name and email come from your Everyfield account and are not edited here."
										: "Their name and email come from their Everyfield account and are not edited here."}
								</p>
							) : null}
							<fieldset className="grid grid-cols-2 gap-4 max-app-sm:grid-cols-1">
								<legend className="sr-only">Name</legend>
								<div className="col-span-2 max-app-sm:col-span-1">{text("displayName")}</div>
								{text("firstName")}
								{text("lastName")}
							</fieldset>
							<fieldset className="grid grid-cols-2 gap-4 max-app-sm:grid-cols-1">
								<legend className="mb-2 text-sm font-semibold text-ink">Contact</legend>
								{text("email", { type: "email" })}
								{text("phone", { type: "tel" })}
								<div className="col-span-2 max-app-sm:col-span-1">{text("street")}</div>
								{text("city")}
								{text("stateProvince")}
								{text("postalCode")}
								{text("country")}
							</fieldset>
							<fieldset className="grid grid-cols-2 gap-4 max-app-sm:grid-cols-1">
								<legend className="mb-2 text-sm font-semibold text-ink">How you met</legend>
								<Field label="Source">
									<Select
										value={values.source}
										disabled={pending}
										onValueChange={(v) => set("source", v)}
										options={SOURCES.map((s) => ({ value: s, label: SOURCE_LABEL[s] }))}
									/>
								</Field>
								<Field label="Birth date" optional hint="Never required. If you add it, adult or child comes from it.">
									<Input
										type="date"
										value={values.birthDate}
										readOnly={pending}
										onChange={(e) => set("birthDate", e.target.value)}
									/>
								</Field>
								<Field label="Source details" optional className="col-span-2 max-app-sm:col-span-1">
									<Textarea
										rows={2}
										maxLength={5000}
										value={values.sourceDetails}
										readOnly={pending}
										onChange={(e) => set("sourceDetails", e.target.value)}
									/>
								</Field>
								<Field
									label="Summary"
									optional
									hint="A short profile summary. Notes about conversations go in Activity."
									className="col-span-2 max-app-sm:col-span-1"
								>
									<Textarea
										rows={3}
										maxLength={5000}
										value={values.summaryNotes}
										readOnly={pending}
										onChange={(e) => set("summaryNotes", e.target.value)}
									/>
								</Field>
							</fieldset>
							{conflicted || rows.length ? (
								<InlineAlert>
									{rows.length ? (touched && unchosen ? CHOOSE_FIRST : null) : changesKept(PERSON)}
								</InlineAlert>
							) : (
								<FormProblem code={state.errors.profile} />
							)}
						</DialogBody>
						<DialogFooter>
							<Button variant="secondary" type="button" onClick={() => close(false)} disabled={pending}>
								Cancel
							</Button>
							<Button variant="primary" type="submit" loading={pending}>
								Save changes
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
			<ConfirmDialog
				open={confirming}
				onOpenChange={setConfirming}
				title="Discard your changes?"
				description="The changes you made to this profile are not saved."
				confirmLabel="Discard changes"
				cancelLabel="Keep editing"
				tone="danger"
				onConfirm={discard}
			/>
		</>
	);
}

export type ClassifyDraft = { classification: string; occurredOn: string; reason: string };

export function ClassificationDialog({
	open,
	onOpenChange,
	store,
	onSaved,
	onConflict,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	store: Store;
} & Reported) {
	const state = usePersonState(store);
	const person = state.saved;
	const correction = person.adultClassification !== "unknown";
	const pending = state.pending === "classify";
	const draft = (state.drafts.classify as ClassifyDraft | undefined) ?? {
		classification: correction ? person.adultClassification : "adult",
		occurredOn: "",
		reason: "",
	};
	const [touched, setTouched] = useState(false);
	const [refusedOn, setRefusedOn] = useState<string | null>(null);
	const set = (patch: Partial<ClassifyDraft>) => store.getState().actions.edit("classify", { ...draft, ...patch });
	const close = (next: boolean) => {
		if (pending) return;
		if (!next) {
			store.getState().actions.discard("classify");
			setTouched(false);
			setRefusedOn(null);
		}
		onOpenChange(next);
	};
	const missing = draft.reason.trim() === "" || draft.occurredOn === "";
	const futureDate = refusedOn !== null && draft.occurredOn === refusedOn;

	async function save(event: React.FormEvent) {
		event.preventDefault();
		setTouched(true);
		if (missing) return;
		const input = {
			personId: person.id,
			classification: draft.classification,
			occurredOn: draft.occurredOn,
			reason: draft.reason.trim(),
		};
		const rev = person.revision;
		const result = await runSave(
			store,
			"classify",
			{ input, rev, correction },
			(key) => classifyAdult(key, rev, correction, input),
			{ fresh, toPerson: (v) => v.person },
		);
		if (result) setRefusedOn(result.status === "refused" && result.reason === "future_date" ? input.occurredOn : null);
		if (result?.status === "ok") {
			close(false);
			const action = correction ? "classification_corrected" : "classification_recorded";
			onSaved(result.value.receipt, { kind: "activity", action });
		} else if (isConflict(result)) onConflict();
	}

	return (
		<Dialog open={open} onOpenChange={close}>
			<DialogContent aria-busy={pending || undefined}>
				<form onSubmit={save} noValidate className="contents">
					<DialogHeader
						icon={UserIcon}
						title={correction ? "Correct adult or child" : "Record adult or child"}
						description={`${person.displayName} · now ${CLASSIFICATION_LABEL[person.adultClassification].toLowerCase()}`}
					/>
					<DialogBody className="flex flex-col gap-4">
						<p>
							This is recorded as you say it. It is never worked out from a household or a stage. A birth date, once
							added, sets it instead.
							{correction ? " The earlier answer stays in the history." : ""}
						</p>
						<div className="grid grid-cols-2 gap-4 max-app-sm:grid-cols-1">
							<Field label="Adult or child">
								<Select
									value={draft.classification}
									disabled={pending}
									onValueChange={(classification) => set({ classification })}
									options={CLASSIFICATIONS.map((c) => ({ value: c, label: CLASSIFICATION_LABEL[c] }))}
								/>
							</Field>
							<Field
								label="As of"
								hint="The date you learned this, by your church's calendar."
								error={
									touched && draft.occurredOn === ""
										? "Choose the date you learned this."
										: futureDate
											? "This date is after today at your church. Choose an earlier date."
											: null
								}
							>
								<Input
									type="date"
									value={draft.occurredOn}
									readOnly={pending}
									onChange={(e) => set({ occurredOn: e.target.value })}
								/>
							</Field>
						</div>
						<Field label="Reason" error={touched && draft.reason.trim() === "" ? "Say how you know." : null}>
							<Textarea
								rows={2}
								maxLength={5000}
								value={draft.reason}
								readOnly={pending}
								onChange={(e) => set({ reason: e.target.value })}
							/>
						</Field>
						<FormProblem code={refusedOn === null ? state.errors.classify : undefined} />
					</DialogBody>
					<DialogFooter>
						<Button variant="secondary" type="button" onClick={() => close(false)} disabled={pending}>
							Cancel
						</Button>
						<Button variant="primary" type="submit" loading={pending}>
							{correction ? "Save correction" : "Record"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

export function RetireDialog({
	open,
	onOpenChange,
	store,
	onSaved,
	onConflict,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	store: Store;
} & Reported) {
	const state = usePersonState(store);
	const person = state.saved;
	const pending = state.pending === "retire";
	const reason = (state.drafts.retire as { body: string } | undefined)?.body ?? "";
	const [round, setRound] = useState(0);
	const warnings = useWarnings(person.id, round);
	const [touched, setTouched] = useState(false);
	const close = (next: boolean) => {
		if (pending) return;
		if (!next) {
			store.getState().actions.discard("retire");
			setTouched(false);
		}
		onOpenChange(next);
	};
	const ready = warnings?.status === "ok" ? warnings.value : null;

	async function retire() {
		setTouched(true);
		if (!ready || reason.trim() === "") return;
		const input = {
			personId: person.id,
			reason: reason.trim(),
			reviewRevision: ready.reviewRevision,
			handoffs: ready.openDuties.map((d) => ({
				kind: "needs_owner" as const,
				dutyId: d.id,
				expectedRevision: d.revision,
			})),
		};
		const rev = person.revision;
		const result = await runSave(store, "retire", { input, rev }, (key) => retirePerson(key, rev, input), {
			fresh,
			toPerson: (v) => v.person,
		});
		if (result?.status === "ok") {
			close(false);
			onSaved(result.value.receipt, { kind: "activity", action: "retired" });
		} else if (isConflict(result)) {
			setRound((r) => r + 1);
			onConflict();
		}
	}

	const followUps = ready?.openDuties.filter((d) => d.followUp).map((d) => d.title) ?? [];
	const others = (ready?.openDuties.length ?? 0) - followUps.length;
	return (
		<Dialog open={open} onOpenChange={close}>
			<DialogContent size="sm" aria-busy={pending || undefined}>
				<DialogHeader icon={Delete02Icon} tone="magenta" title={`Retire ${person.displayName}?`} />
				<DialogBody className="flex flex-col gap-4">
					{!warnings ? (
						<div aria-busy="true" className="flex flex-col gap-2">
							<span className="sr-only" role="status">
								Checking open work
							</span>
							<Skeleton className="h-4 w-3/4" />
							<Skeleton className="h-4 w-2/3" />
						</div>
					) : !ready ? (
						<FormProblem code={problemOf(warnings)} />
					) : (
						<ul className="flex flex-col gap-2 rounded-md bg-surface px-5 py-4 text-text-2">
							{[
								"They leave the active list and every picker. New meetings, tasks and teams cannot use them.",
								"Their history, notes and relations stay, and anyone who can see people can still find them under Retired.",
								followUps.length
									? `${countWord(followUps.length, "Their open follow-up stays", "Their open follow-ups stay")} on Follow-ups: ${namesText(followUps)}. ${countWord(followUps.length, "It is", "They are")} marked Needs owner until someone closes or reassigns ${countWord(followUps.length, "it", "them")}.`
									: "They have no open follow-ups.",
								...(others
									? [
											`${counted(others, "other open task stays", "other open tasks stay")} open and ${countWord(others, "is", "are")} marked Needs owner.`,
										]
									: []),
								"An Owner or Admin can restore them later.",
							].map((c) => (
								<li key={c} className="flex gap-2.5 [overflow-wrap:anywhere]">
									<span aria-hidden="true" className="mt-[9px] size-1.5 flex-none rounded-full bg-text-3" />
									{c}
								</li>
							))}
						</ul>
					)}
					<Field label="Reason" error={touched && reason.trim() === "" ? "Say why they are retired." : null}>
						<Textarea
							rows={2}
							maxLength={5000}
							value={reason}
							readOnly={pending}
							onChange={(e) => store.getState().actions.edit("retire", { body: e.target.value })}
						/>
					</Field>
					<FormProblem code={state.errors.retire} />
				</DialogBody>
				<DialogFooter>
					<Button variant="secondary" onClick={() => close(false)} disabled={pending}>
						Cancel
					</Button>
					<Button variant="danger" onClick={retire} loading={pending} disabled={!ready}>
						Retire person
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export function RestoreDialog({
	open,
	onOpenChange,
	store,
	onSaved,
	onConflict,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	store: Store;
} & Reported) {
	const person = usePersonState(store).saved;
	return (
		<ConfirmDialog
			layout="consequences"
			open={open}
			onOpenChange={onOpenChange}
			title={`Restore ${person.displayName}?`}
			description="They come back to the active list with the stage and details they had."
			consequences={[
				"Their history stays as it is; the restore is added to it.",
				"A seat, account consent or private notes are not restored.",
			]}
			confirmLabel="Restore person"
			onConfirm={async () => {
				const rev = person.revision;
				const result = await runSave(store, "restore", { rev }, (key) => restorePerson(key, rev, person.id), {
					fresh,
					toPerson: (v) => v.person,
				});
				if (result === null)
					return { refused: "Another change to this person is still saving. Try again in a moment." };
				if (isConflict(result)) onConflict();
				if (result.status !== "ok") return { refused: problemText(problemOf(result) ?? "unavailable") };
				onSaved(result.value.receipt, { kind: "activity", action: "restored" });
			}}
		/>
	);
}
