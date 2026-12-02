"use client";

import type { SharingPrompt } from "@everyfield/contracts/wiki";
import { BookOpen01Icon } from "@hugeicons/core-free-icons";
import { Button, CalloutLabel, CalloutText, CalloutTitle, Card, InlineAlert, toast } from "@everyfield/ui/controls";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { dismissWikiSharingPrompt, turnOnWikiSharing, type PromptResult } from "./actions.ts";

function problemOf(result: PromptResult): string {
	if (result.status === "conflict") return "Your sharing changed somewhere else. Reload the page, then try again.";
	if (result.status === "denied") return "Only Owners and Admins can change sharing.";
	return "That did not save. Try again.";
}

export function WikiSharingCard({
	prompt,
	onDone,
	className,
}: {
	prompt: SharingPrompt;
	onDone?: () => void;
	className?: string;
}) {
	const router = useRouter();
	const [view, setView] = useState<{ gone: boolean; problem: string | null }>({ gone: false, problem: null });
	const [pending, start] = useTransition();
	if (view.gone) return null;
	const name = prompt.name;

	function act(kind: "on" | "dismiss") {
		start(async () => {
			try {
				const result =
					kind === "on"
						? await turnOnWikiSharing({
								requestKey: crypto.randomUUID(),
								organizationId: prompt.organizationId,
								organizationKind: prompt.organizationKind,
								relationshipId: prompt.relationshipId,
								revision: prompt.revision,
								consentRevision: prompt.consentRevision,
							})
						: await dismissWikiSharingPrompt(prompt.organizationId);
				if (result.status !== "ok") {
					setView({ gone: false, problem: problemOf(result) });
					return;
				}
				setView({ gone: true, problem: null });
				toast({
					tone: "success",
					message:
						kind === "on"
							? `Wiki sharing with ${name} is on. Their articles now show in the Wiki.`
							: `Hidden. You can turn on Wiki sharing with ${name} anytime in Settings.`,
				});
				onDone?.();
				router.refresh();
			} catch {
				setView({ gone: false, problem: "That did not save. Try again." });
			}
		});
	}

	return (
		<Card
			as="section"
			variant="callout"
			tone="blue"
			className={className}
			aria-label={`${name} has Wiki guidance for you`}
		>
			<CalloutLabel tone="blue" icon={BookOpen01Icon}>
				Wiki
			</CalloutLabel>
			<CalloutTitle>{name} has Wiki guidance for you</CalloutTitle>
			<CalloutText>
				{name} has written its own Wiki articles and suggested tasks for its church plants. Turn on Wiki sharing with{" "}
				{name} to read them here. They&apos;ll appear as a Source you can choose, and you&apos;ll still decide which
				tasks to add.
			</CalloutText>
			<InlineAlert>{view.problem}</InlineAlert>
			<div className="mt-4 flex flex-wrap gap-2">
				<Button variant="primary" size="sm" loading={pending} onClick={() => act("on")}>
					Turn on Wiki sharing
				</Button>
				<Button variant="ghost" size="sm" disabled={pending} onClick={() => act("dismiss")}>
					Not now
				</Button>
			</div>
		</Card>
	);
}
