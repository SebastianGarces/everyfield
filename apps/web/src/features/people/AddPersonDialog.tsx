"use client";

import { contactFields, listText, type duplicateHints } from "@everyfield/contracts/people";
import { UserAdd01Icon } from "@hugeicons/core-free-icons";
import {
	Alert,
	Button,
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	Field,
	Input,
	Select,
} from "@everyfield/ui/controls";
import { Avatar } from "@everyfield/ui/display";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { z } from "zod";
import { createPerson } from "./actions.ts";
import { findDuplicates } from "./fetch.ts";
import { CLASSIFICATION_LABEL, CLASSIFICATIONS, SOURCE_LABEL, SOURCES, STAGE_LABEL, STAGES } from "./model.ts";
import { useLocalStore } from "../../components/store.ts";
import { createPersonStore, runSave } from "./person.store.ts";
import { FormProblem, fresh, usePersonState } from "./parts.tsx";

type Draft = {
	displayName: string;
	email: string;
	phone: string;
	country: string;
	stage: string;
	source: string;
	adultClassification: string;
};
const EMPTY: Draft = {
	displayName: "",
	email: "",
	phone: "",
	country: "US",
	stage: "prospect",
	source: "other",
	adultClassification: "unknown",
};
const blankToNull = (v: string) => (v.trim() === "" ? null : v.trim());
type Match = z.infer<typeof duplicateHints>["items"][number];
const matchText = (m: Match) => `Same ${listText(m.signals)} as ${m.displayName}`;

export function AddPersonDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
	const router = useRouter();
	const store = useLocalStore(() => createPersonStore<{ revision: string }, Draft>({ revision: "0" }));
	const state = usePersonState(store);
	const draft = state.drafts.add ?? EMPTY;
	const pending = state.pending === "add";
	const [touched, setTouched] = useState(false);
	const [matches, setMatches] = useState<Match[] | null>(null);
	const [checking, setChecking] = useState(false);
	const busy = pending || checking;
	const close = (next: boolean) => {
		if (busy) return;
		if (!next) setMatches(null);
		onOpenChange(next);
	};
	const set = (patch: Partial<Draft>) => store.getState().actions.edit("add", { ...draft, ...patch });
	const nameMissing = draft.displayName.trim() === "";
	const emailInvalid = !contactFields.email.safeParse(blankToNull(draft.email)).success;

	async function submit(event: React.FormEvent) {
		event.preventDefault();
		setTouched(true);
		if (nameMissing || emailInvalid || busy) return;
		setChecking(true);
		const found = await findDuplicates({
			displayName: draft.displayName.trim(),
			...(draft.email.trim() ? { email: draft.email.trim() } : {}),
			...(draft.phone.trim() ? { phone: draft.phone.trim() } : {}),
		});
		setChecking(false);
		if (found.status === "ok" && found.value.items.length) return setMatches(found.value.items);
		await save();
	}

	async function save() {
		const input = {
			displayName: draft.displayName.trim(),
			email: blankToNull(draft.email),
			phone: blankToNull(draft.phone),
			country: blankToNull(draft.country),
			stage: draft.stage,
			source: draft.source,
			adultClassification: draft.adultClassification,
		};
		const result = await runSave(store, "add", input, (key) => createPerson(key, input), { fresh });
		if (result?.status === "ok") {
			setTouched(false);
			setMatches(null);
			onOpenChange(false);
			router.push(`/people/${result.value.personId}`);
		}
	}

	return (
		<Dialog open={open} onOpenChange={close}>
			<DialogContent aria-busy={busy || undefined}>
				{matches ? (
					<>
						<DialogHeader
							icon={UserAdd01Icon}
							tone="amber"
							title="This may be someone you already have"
							description="Check before you add them. Everyfield never merges people on its own."
						/>
						<DialogBody className="flex flex-col gap-4">
							<Alert tone="warning" title={`${draft.displayName.trim()} may be the same person`}>
								<ul className="mt-1 flex flex-col gap-2">
									{matches.map((m) => (
										<li key={m.personId} className="flex items-center gap-2.5">
											<Avatar name={m.displayName} size="sm" decorative />
											<span className="min-w-0">{matchText(m)}</span>
										</li>
									))}
								</ul>
							</Alert>
							<FormProblem code={state.errors.add} />
						</DialogBody>
						<DialogFooter>
							<Button variant="secondary" type="button" onClick={() => setMatches(null)} disabled={pending}>
								Go back
							</Button>
							<Button variant="primary" type="button" onClick={() => void save()} loading={pending}>
								Save anyway
							</Button>
						</DialogFooter>
					</>
				) : (
					<form onSubmit={submit} noValidate className="contents">
						<DialogHeader
							icon={UserAdd01Icon}
							tone="green"
							title="Add a person"
							description="Start with a name. You can add the rest later."
						/>
						<DialogBody className="flex flex-col gap-4">
							<Field label="Name" error={touched && nameMissing ? "Enter the name people call them." : null}>
								<Input
									value={draft.displayName}
									readOnly={busy}
									maxLength={255}
									autoComplete="off"
									onChange={(e) => set({ displayName: e.target.value })}
									autoFocus
								/>
							</Field>
							<div className="grid grid-cols-2 gap-4 max-app-sm:grid-cols-1">
								<Field
									label="Email"
									optional
									error={touched && emailInvalid ? "Enter a full email address, like name@example.com." : null}
								>
									<Input
										type="email"
										value={draft.email}
										readOnly={busy}
										maxLength={320}
										autoComplete="off"
										onChange={(e) => set({ email: e.target.value })}
									/>
								</Field>
								<Field label="Phone" optional>
									<Input
										type="tel"
										value={draft.phone}
										readOnly={busy}
										maxLength={255}
										autoComplete="off"
										onChange={(e) => set({ phone: e.target.value })}
									/>
								</Field>
								<Field label="Stage">
									<Select
										value={draft.stage}
										disabled={busy}
										onValueChange={(stage) => set({ stage })}
										options={STAGES.map((s) => ({ value: s, label: STAGE_LABEL[s] }))}
									/>
								</Field>
								<Field label="How you met">
									<Select
										value={draft.source}
										disabled={busy}
										onValueChange={(source) => set({ source })}
										options={SOURCES.map((s) => ({ value: s, label: SOURCE_LABEL[s] }))}
									/>
								</Field>
								<Field label="Adult or child" hint="Leave as not recorded until you know.">
									<Select
										value={draft.adultClassification}
										disabled={busy}
										onValueChange={(adultClassification) => set({ adultClassification })}
										options={CLASSIFICATIONS.map((c) => ({ value: c, label: CLASSIFICATION_LABEL[c] }))}
									/>
								</Field>
								<Field label="Country" optional hint="Two-letter code, such as US.">
									<Input
										value={draft.country}
										readOnly={busy}
										maxLength={255}
										autoComplete="off"
										onChange={(e) => set({ country: e.target.value })}
									/>
								</Field>
							</div>
							<FormProblem code={state.errors.add} />
						</DialogBody>
						<DialogFooter>
							<Button variant="secondary" type="button" onClick={() => close(false)} disabled={busy}>
								Cancel
							</Button>
							<Button variant="primary" type="submit" loading={busy}>
								Add person
							</Button>
						</DialogFooter>
					</form>
				)}
			</DialogContent>
		</Dialog>
	);
}
