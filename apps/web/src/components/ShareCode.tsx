"use client";

import { Alert02Icon, Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@everyfield/ui/controls";
import { useState } from "react";
import { cn } from "@everyfield/ui/foundations";

type Copy = "idle" | "copied" | "failed";
const ICON = { idle: Copy01Icon, copied: Tick02Icon, failed: Alert02Icon } as const;
const SAID = { idle: "", copied: "Copied.", failed: "Couldn't copy. Select the text to copy it." } as const;

function CopyButton({ text, label, what }: { text: string; label: string; what: string }) {
	const [copy, setCopy] = useState<Copy>("idle");
	return (
		<>
			<Button
				variant="secondary"
				size="sm"
				icon={ICON[copy]}
				className="shrink-0"
				aria-label={`${label}: ${what}`}
				onClick={() =>
					void navigator.clipboard.writeText(text).then(
						() => setCopy("copied"),
						() => setCopy("failed"),
					)
				}
				onBlur={() => setCopy("idle")}
			>
				{copy === "copied" ? "Copied" : label}
			</Button>
			<span className="sr-only" role="status">
				{SAID[copy]}
			</span>
		</>
	);
}

export function ShareCode({ code, link, className }: { code: string; link: string; className?: string }) {
	// Wrap only before the path, so "/join/CODE" never splits.
	const cut = link.endsWith(code) ? link.lastIndexOf("/", link.length - code.length - 2) : -1;
	return (
		<div
			className={cn("flex min-w-0 flex-col gap-2 rounded-md bg-surface-2 px-3 py-2.5", className)}
			data-share-code=""
		>
			<div className="flex min-w-0 items-center justify-between gap-3">
				<p className="min-w-0 text-sm text-text-2">
					Code <span className="ml-1 text-lg font-semibold text-ink tabular-nums select-all">{code}</span>
				</p>
				<CopyButton text={code} label="Copy code" what={code} />
			</div>
			<div className="flex min-w-0 items-center justify-between gap-3">
				<p className="min-w-0 text-sm text-text-2 select-all">
					<span className="[overflow-wrap:anywhere]">{cut > 0 ? link.slice(0, cut) : link}</span>
					<wbr />
					{cut > 0 ? <span className="whitespace-nowrap">{link.slice(cut)}</span> : null}
				</p>
				<CopyButton text={link} label="Copy link" what={link} />
			</div>
		</div>
	);
}
