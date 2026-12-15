"use client";

import { ThumbsUpIcon, ThumbsDownIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@everyfield/ui/foundations";
import { Button } from "@everyfield/ui/controls";
import { useOptimistic, useState, useTransition } from "react";
import { setFeedback, type FeedbackResult } from "./actions.ts";
import { lost } from "@everyfield/contracts/common";

type Vote = "helpful" | "unhelpful";

function refusal(result: Exclude<FeedbackResult, { status: "ok" }>): string {
	if (result.status === "conflict") return "Reload the page, then try again.";
	if (result.status === "denied") return "You cannot rate this article.";
	return "That rating did not save. Try again.";
}

export function ArticleFeedback({ articleId, vote }: { articleId: string; vote: Vote | null }) {
	const [saved, setSaved] = useState(vote);
	const [current, showVote] = useOptimistic(saved);
	const [message, setMessage] = useState("");
	const [pending, startVote] = useTransition();

	function choose(next: Vote) {
		if (pending || next === current) return;
		setMessage("");
		startVote(async () => {
			showVote(next);
			const result = await setFeedback({ requestKey: crypto.randomUUID(), articleId, vote: next }).catch(
				(): FeedbackResult => lost,
			);
			if (result.status !== "ok") {
				setMessage(refusal(result));
				return;
			}
			setSaved(result.vote);
			setMessage(result.vote === "helpful" ? "Marked as helpful." : "Marked as unhelpful.");
		});
	}

	return (
		<section
			className="mx-auto mt-8 flex max-w-[700px] flex-wrap items-center gap-3 border-t border-line pt-5"
			aria-labelledby="wiki-feedback-title"
		>
			<h2 id="wiki-feedback-title" className="text-text-2">
				Was this article helpful?
			</h2>
			<div className="flex flex-wrap gap-3">
				<Button
					size="sm"
					variant={current === "helpful" ? "primary" : "secondary"}
					aria-pressed={current === "helpful"}
					loading={pending && current === "helpful"}
					disabled={pending && current !== "helpful"}
					onClick={() => choose("helpful")}
				>
					<Icon icon={ThumbsUpIcon} size={16} />
					Helpful
				</Button>
				<Button
					size="sm"
					variant={current === "unhelpful" ? "primary" : "secondary"}
					aria-pressed={current === "unhelpful"}
					loading={pending && current === "unhelpful"}
					disabled={pending && current !== "unhelpful"}
					onClick={() => choose("unhelpful")}
				>
					<Icon icon={ThumbsDownIcon} size={16} />
					Unhelpful
				</Button>
			</div>
			<p role="status" className="basis-full text-sm text-text-2 empty:sr-only">
				{message}
			</p>
		</section>
	);
}
