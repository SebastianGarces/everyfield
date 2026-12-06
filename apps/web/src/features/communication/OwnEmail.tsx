"use client";
import { type Outcome, lost } from "@everyfield/contracts/common";
import { Mail01Icon } from "@hugeicons/core-free-icons";
import { Button, CalloutLabel, CalloutText, Card, Field, InlineAlert, Input } from "@everyfield/ui/controls";
import { useRef, useState, useTransition } from "react";
import { useChurchZone } from "../../components/church-zone.ts";
import type { ReadFailure } from "../../components/get-reads.ts";
import { createRead, useRead } from "../../components/read.tsx";
import { restoreOwnSuppression } from "./actions.ts";
import { readOwnSuppression } from "./fetch.ts";
import { outcomeText, ownEmailOff, ownEmailText, restoreText, type SuppressionReport } from "./model.ts";
import { useKeys } from "./useKeys.ts";

type Notice = { text: string; tone: "alert" | "status" };

export const ownSuppression = createRead(() => readOwnSuppression(), {
	failed: (): Outcome<SuppressionReport> | ReadFailure => lost,
});

export function OwnEmail({
	checking = "Checking your email address.",
	unavailable = "Your email status is not available right now.",
}: {
	checking?: string;
	unavailable?: string;
}) {
	const zone = useChurchZone();
	const keys = useKeys();
	const reasonRef = useRef<HTMLInputElement>(null);
	const read = useRead(ownSuppression);
	const [reason, setReason] = useState("");
	const [reasonError, setReasonError] = useState<string | undefined>();
	const [restored, setRestored] = useState<Notice | null>(null);
	const [pending, start] = useTransition();
	const report = read.value?.status === "ok" ? read.value.value : null;

	const onRestore = () => {
		const trimmed = reason.trim();
		if (!trimmed) {
			setReasonError("Say why church email should reach you again.");
			reasonRef.current?.focus();
			return;
		}
		setReasonError(undefined);
		start(async () => {
			const result = await restoreOwnSuppression(keys.take("restore"), trimmed).catch(() => lost);
			keys.settle("restore", result);
			if (result.status !== "ok") {
				setRestored({ text: outcomeText(result) ?? "Church email was not turned back on.", tone: "alert" });
				return;
			}
			setRestored({ text: restoreText(result.value), tone: "status" });
			setReason("");
			const fresh = await readOwnSuppression().catch(() => lost);
			if (fresh.status === "ok") ownSuppression.patch(() => fresh);
		});
	};

	if (read.value === undefined)
		return (
			<p role="status" className="text-md text-text-2">
				{checking}
			</p>
		);
	if (read.value.status === "failed" || read.value.status === "lost")
		return (
			<InlineAlert
				actions={
					<Button size="sm" variant="outline" onClick={read.retry}>
						Try again
					</Button>
				}
			>
				{unavailable}
			</InlineAlert>
		);
	if (!report) return null;
	const off = ownEmailOff(report);
	return (
		<div className="flex flex-col gap-4">
			{off ? (
				<Card variant="callout" tone="ink">
					<CalloutLabel tone="ink" icon={Mail01Icon}>
						Email is paused
					</CalloutLabel>
					<CalloutText>{report.address}</CalloutText>
					<CalloutText>{ownEmailText(report, zone)}</CalloutText>
				</Card>
			) : (
				<div className="flex flex-col gap-1">
					<p className="text-md text-ink">{report.address}</p>
					<p className="text-md text-ink">{ownEmailText(report, zone)}</p>
				</div>
			)}
			{restored ? (
				<p
					role={restored.tone}
					className={restored.tone === "alert" ? "text-sm font-medium text-magenta-600" : "text-md text-ink"}
				>
					{restored.text}
				</p>
			) : null}
			{off ? (
				<div className="flex flex-col items-start gap-4">
					<Field label="Reason" hint="Say why church email should reach you again." error={reasonError}>
						<Input
							ref={reasonRef}
							value={reason}
							maxLength={500}
							onChange={(event) => {
								setReason(event.target.value);
								setReasonError(undefined);
							}}
						/>
					</Field>
					<Button variant="primary" onClick={onRestore} loading={pending} disabled={pending}>
						Turn church email back on
					</Button>
				</div>
			) : null}
		</div>
	);
}
