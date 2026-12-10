"use client";

import { Button, useFieldControl } from "@everyfield/ui/controls";
import { File02Icon } from "@hugeicons/core-free-icons";
import { useId, useRef } from "react";

export const fileSize = (bytes: number) =>
	bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export function FilePicker({
	file,
	accept,
	purpose,
	disabled = false,
	onChange,
}: {
	file: File | null;
	accept: string;
	purpose: string;
	disabled?: boolean;
	onChange: (file: File | null) => void;
}) {
	const control = useFieldControl({});
	const chosenId = useId();
	const input = useRef<HTMLInputElement>(null);
	const choose = useRef<HTMLButtonElement>(null);
	return (
		<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
			<Button
				ref={choose}
				type="button"
				size="sm"
				variant="secondary"
				icon={File02Icon}
				disabled={disabled}
				aria-describedby={[file ? chosenId : null, control["aria-describedby"]].filter(Boolean).join(" ") || undefined}
				aria-invalid={control["aria-invalid"]}
				onClick={() => input.current?.click()}
			>
				{file ? "Choose another file" : "Choose a file"}
				<span className="sr-only"> {purpose}</span>
			</Button>
			{file ? (
				<span className="flex min-w-0 items-center gap-2 text-sm text-ink-2">
					<span id={chosenId} className="min-w-0 [overflow-wrap:anywhere]">
						{file.name}
						<span className="text-text-3"> · {fileSize(file.size)}</span>
					</span>
					<Button
						type="button"
						size="sm"
						variant="ghost"
						disabled={disabled}
						aria-label={`Remove ${file.name}`}
						onClick={() => {
							onChange(null);
							choose.current?.focus();
						}}
					>
						Remove
					</Button>
				</span>
			) : null}
			<input
				ref={input}
				id={control.id}
				type="file"
				accept={accept}
				disabled={disabled}
				className="sr-only"
				tabIndex={-1}
				aria-hidden="true"
				onChange={(e) => {
					const picked = e.target.files?.[0];
					if (picked) onChange(picked);
					e.target.value = "";
				}}
			/>
		</div>
	);
}
