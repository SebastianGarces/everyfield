"use client";

import { Alert02Icon, Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@everyfield/ui/controls";
import { useState } from "react";
import { PRE } from "./view.ts";

type Copy = "idle" | "copied" | "failed";

const LABEL = { idle: "Copy", copied: "Copied", failed: "Couldn't copy" } as const;
const ICON = { idle: Copy01Icon, copied: Tick02Icon, failed: Alert02Icon } as const;
const SAID = {
	idle: "",
	copied: "Copied to the clipboard.",
	failed: "Couldn't copy. Select the text to copy it.",
} as const;

export async function copyText(text: string): Promise<Exclude<Copy, "idle">> {
	try {
		await navigator.clipboard.writeText(text);
		return "copied";
	} catch {
		return "failed";
	}
}

export function CodeBlock({ text }: { text: string }) {
	const [copy, setCopy] = useState<Copy>("idle");
	return (
		<div className="flex min-w-0 flex-col rounded-md bg-surface-2" data-code-block="">
			<div className="flex justify-end px-1 pt-1">
				<Button
					variant="ghost"
					size="sm"
					icon={ICON[copy]}
					onClick={() => void copyText(text).then(setCopy)}
					onBlur={() => setCopy("idle")}
				>
					{LABEL[copy]}
				</Button>
				<span role="status" className="sr-only">
					{SAID[copy]}
				</span>
			</div>
			<pre className={PRE}>
				<code>{text}</code>
			</pre>
		</div>
	);
}
