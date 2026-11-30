"use client";

import type { DefaultSourceChoice, DefaultSourceView } from "@everyfield/contracts/wiki";
import { Select } from "@everyfield/ui/controls";
import { useId, useState, useTransition } from "react";
import { useRead } from "../../../components/read.tsx";
import type { ReadFailure } from "../../../components/get-reads.ts";
import { newRequestKey, type DefaultRead, type DefaultSave } from "../port";
import { SaveError } from "../SaveError";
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

function refusalText(reply: Exclude<DefaultSave, { status: "ok" }>): string {
	if (reply.status === "unavailable")
		return "Your default source was not saved. Your church no longer reads that source. Choose another one.";
	if (reply.status === "denied") return "Your default source was not saved. Reload the page and try again.";
	return "Your default source was not saved. Check your connection and try again.";
}

export function WikiDefaultSource() {
	const reads = useReads();
	const read = useRead(reads.wikiDefault);
	const reply = read.value;
	if (reply?.status !== "ok" || !reply.view) return null;
	return <DefaultSourceRow view={reply.view} onSaved={read.patch} onRefused={read.reload} />;
}

function DefaultSourceRow({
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
	const [pending, setPending] = useState<string | null>(null);
	const [said, setSaid] = useState<{ saved: true } | { refused: string } | null>(null);
	const [, startPatch] = useTransition();
	const options = [
		{ value: PREFERRED, label: "Your church's preferred source" },
		...view.options.map((option) => ({
			value: option.organizationId ?? GLOBAL,
			label: option.name,
		})),
	];
	const choose = async (key: string) => {
		setSaid(null);
		setPending(key);
		const chosen = choiceOf(key);
		let reply: DefaultSave;
		try {
			reply = await port.wikiDefault.save(newRequestKey("wiki-default"), chosen);
		} catch {
			reply = { status: "lost" };
		}
		setPending(null);
		if (reply.status !== "ok") {
			setSaid({ refused: refusalText(reply) });
			if (reply.status === "unavailable") onRefused();
			return;
		}
		setSaid({ saved: true });
		startPatch(() =>
			onSaved((value) => (value.status === "ok" && value.view ? { ...value, view: { ...value.view, chosen } } : value)),
		);
	};
	return (
		<SettingRow
			label="Default Wiki source"
			htmlFor={id}
			description="Wiki articles open on this source for you. Your church's preferred source, set by an Owner or Admin, stays the same."
		>
			<div className="flex flex-col gap-2">
				<Select
					id={id}
					value={pending ?? keyOf(view.chosen)}
					options={options}
					disabled={pending !== null}
					onValueChange={(key) => void choose(key)}
				/>
				<p role="status" className="text-sm text-text-3 empty:sr-only">
					{pending !== null ? "Saving…" : said && "saved" in said ? "Saved." : null}
				</p>
				{said && "refused" in said ? <SaveError message={said.refused} /> : null}
			</div>
		</SettingRow>
	);
}
