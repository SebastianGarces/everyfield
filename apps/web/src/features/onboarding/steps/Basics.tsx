"use client";

import { Checkbox, Field, Input } from "@everyfield/ui/controls";
import { useBrowserZone } from "@everyfield/ui/foundations";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { ZonePicker } from "../../settings/flows/ZonePicker";
import { basicsInput, basicsProblems, prefilledBasics, type BasicsDraft } from "../model";
import { StepFooter } from "../parts";

export function BasicsForm({
	draft: saved,
	onEdit,
	onSubmit,
	busy,
	onBack,
	submitLabel,
	children,
}: {
	draft: BasicsDraft;
	onEdit: (draft: BasicsDraft) => void;
	onSubmit: (input: ReturnType<typeof basicsInput>) => void;
	busy: boolean;
	onBack?: () => void;
	submitLabel: string;
	children?: ReactNode;
}) {
	const [shown, setShown] = useState<ReturnType<typeof basicsProblems>>({});
	const draft = prefilledBasics(saved, useBrowserZone());
	const nameRef = useRef<HTMLInputElement>(null);
	const zoneRef = useRef<HTMLButtonElement>(null);
	const confirmRef = useRef<HTMLButtonElement>(null);
	const set = (patch: Partial<BasicsDraft>) => onEdit({ ...draft, ...patch });

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const problems = basicsProblems(draft);
		setShown(problems);
		if (problems.name) return nameRef.current?.focus();
		if (problems.timeZone) return zoneRef.current?.focus();
		if (problems.confirmed) return confirmRef.current?.focus();
		onSubmit(basicsInput(draft));
	}

	return (
		<form noValidate onSubmit={submit} className="mx-auto mt-[34px] max-w-[620px]">
			<div className="flex flex-col gap-4 rounded-card border border-line bg-surface-raised p-6 shadow-card">
				<Field label="Church name" error={shown.name}>
					<Input
						ref={nameRef}
						name="name"
						autoComplete="organization"
						maxLength={200}
						value={draft.name}
						onChange={(e) => {
							set({ name: e.target.value });
							if (shown.name && e.target.value.trim()) setShown({ ...shown, name: undefined });
						}}
					/>
				</Field>
				<fieldset className="flex flex-col gap-4">
					<legend className="mb-3 text-sm font-medium text-ink-2">
						Where it is <span className="font-normal text-text-3">(optional)</span>
						<span className="mt-1 block text-xs font-normal text-text-3">
							Fill in any part. We never guess the rest.
						</span>
					</legend>
					<div className="grid gap-4 sm:grid-cols-3">
						<Field label="City">
							<Input
								name="city"
								autoComplete="address-level2"
								maxLength={200}
								value={draft.city}
								onChange={(e) => set({ city: e.target.value })}
							/>
						</Field>
						<Field label="State or province">
							<Input
								name="stateProvince"
								autoComplete="address-level1"
								maxLength={200}
								value={draft.stateProvince}
								onChange={(e) => set({ stateProvince: e.target.value })}
							/>
						</Field>
						<Field label="Country">
							<Input
								name="country"
								autoComplete="country-name"
								maxLength={200}
								value={draft.country}
								onChange={(e) => set({ country: e.target.value })}
							/>
						</Field>
					</div>
				</fieldset>
				<ZonePicker
					ref={zoneRef}
					label="Time zone"
					value={draft.timeZone}
					onChange={(timeZone) => {
						set({ timeZone });
						setShown({ ...shown, timeZone: undefined });
					}}
					hint="Sets due dates, reminders and the start of each week. You can change it later in Settings."
					error={shown.timeZone}
				/>
				{children}
				<div>
					<Checkbox
						ref={confirmRef}
						checked={draft.confirmed}
						onCheckedChange={(checked) => {
							set({ confirmed: checked === true });
							if (checked === true) setShown({ ...shown, confirmed: undefined });
						}}
						aria-invalid={shown.confirmed ? true : undefined}
						aria-describedby={shown.confirmed ? "basics-confirm-error" : undefined}
						label="I’m setting up this church myself"
						description="You become its Owner. No one else, including a sending church, can set it up for you."
					/>
					{shown.confirmed ? (
						<p id="basics-confirm-error" className="text-xs font-medium text-magenta-600">
							{shown.confirmed}
						</p>
					) : null}
				</div>
			</div>
			<StepFooter onBack={onBack} busy={busy} continueType="submit" continueLabel={submitLabel} />
		</form>
	);
}
