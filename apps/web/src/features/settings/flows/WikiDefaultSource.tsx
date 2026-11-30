"use client";

import type { DefaultSourceChoice, DefaultSourceView } from "@everyfield/contracts/wiki";
import { Button, Select, toast } from "@everyfield/ui/controls";
import { useId, useState, useTransition } from "react";
import { useRead } from "../../../components/read.tsx";
import type { ReadFailure } from "../../../components/get-reads.ts";
import { newRequestKey, type DefaultRead, type DefaultSave } from "../port";
import { SettingRow } from "../SectionParts";
import { useReads, useSettings } from "../store";

type Loaded = DefaultRead | ReadFailure;

const PREFERRED = "preferred";
const GLOBAL = "global";

const keyOf = (choice: DefaultSourceChoice) =>
	choice.kind === "organization" ? choice.organizationId : choice.kind === "global" ? GLOBAL : PREFERRED;

const choiceOf = (key: string): DefaultSourceChoice =>
	key === PREFERRED
		? { kind: "preferred" }
		: key === GLOBAL
			? { kind: "global" }
			: { kind: "organization", organizationId: key };

export function WikiDefaultSource() {
	const reads = useReads();
	const read = useRead(reads.wikiDefault);
	const reply = read.value;
	if (reply?.status !== "ok" || !reply.view) return null;
	return (
		<DefaultSourceSetting
			key={keyOf(reply.view.chosen)}
			view={reply.view}
			onSaved={read.patch}
			onRefused={read.reload}
		/>
	);
}

function DefaultSourceSetting({
	view,
	onSaved,
	onRefused,
}: {
	view: DefaultSourceView;
	onSaved: (change: (value: Loaded) => Loaded) => void;
	onRefused: () => void;
}) {
	const { port } = useSettings();
	const id = useId();
	const heading = useId();
	const saved = keyOf(view.chosen);
	const [picked, setPicked] = useState(saved);
	const [saving, setSaving] = useState(false);
	const [, startPatch] = useTransition();
	const options = [
		{ value: PREFERRED, label: `Your church plant's preferred source (${view.preferred})` },
		...view.options.map((option) => ({ value: option.organizationId ?? GLOBAL, label: option.name })),
	];
	const save = async () => {
		const chosen = choiceOf(picked);
		setSaving(true);
		let reply: DefaultSave;
		try {
			reply = await port.wikiDefault.save(newRequestKey("wiki-default"), chosen);
		} catch {
			reply = { status: "lost" };
		}
		setSaving(false);
		if (reply.status !== "ok") {
			toast({ message: "Couldn't save that. Try again.", tone: "error" });
			if (reply.status === "unavailable") onRefused();
			return;
		}
		const name = options.find((option) => option.value === picked)?.label;
		toast({
			message:
				chosen.kind === "preferred"
					? "Saved. Wiki articles will open on your church plant's preferred source."
					: `Saved. Wiki articles will open on ${name} for you.`,
		});
		startPatch(() =>
			onSaved((value) =>
				value.status === "ok" && value.view ? { ...value, view: { ...value.view, chosen, lapsed: null } } : value,
			),
		);
	};
	return (
		<section aria-labelledby={heading} className="mt-2 border-t border-line pt-6">
			<h3 id={heading} className="font-semibold text-ink">
				Wiki
			</h3>
			<div>
				<SettingRow
					label="Your default wiki source"
					htmlFor={id}
					description="Choose which source the wiki opens on by default, so you don't have to switch it on every article. This changes only what you read. Your church plant's preferred source and Up next stay the same for everyone."
				>
					<div className="flex flex-col gap-3">
						<div className="flex flex-wrap items-center gap-3">
							<Select
								id={id}
								className="min-w-0 flex-1 basis-60"
								value={picked}
								options={options}
								disabled={saving}
								onValueChange={setPicked}
							/>
							<Button
								variant="secondary"
								aria-label="Save your default wiki source"
								onClick={() => void save()}
								loading={saving}
								disabled={picked === saved}
							>
								Save
							</Button>
						</div>
						{view.lapsed && picked === saved ? (
							<p className="text-sm text-text-2">
								{view.lapsed} is no longer connected to your church plant, so Wiki articles open on your church plant's
								preferred source again.
							</p>
						) : null}
					</div>
				</SettingRow>
			</div>
		</section>
	);
}
