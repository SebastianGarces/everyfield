"use client";

import { Combobox, Field } from "@everyfield/ui/controls";
import { useMemo, type Ref } from "react";
import { allZones, zoneLabel } from "../../../components/time.ts";

export function ZonePicker({
	label,
	value,
	onChange,
	hint,
	error,
	ref,
}: {
	label: string;
	value: string | null;
	onChange: (zone: string) => void;
	hint?: string;
	error?: string;
	ref?: Ref<HTMLButtonElement>;
}) {
	const options = useMemo(
		() => allZones().map((zone) => ({ value: zone, label: zoneLabel(zone), description: zone })),
		[],
	);
	return (
		<Field label={label} hint={hint} error={error}>
			<Combobox
				ref={ref}
				options={options}
				value={value ? [value] : []}
				onValueChange={(next) => next[0] && onChange(next[0])}
				searchLabel="Search time zones"
				placeholder="Choose a time zone"
				invalid={Boolean(error)}
			/>
		</Field>
	);
}
