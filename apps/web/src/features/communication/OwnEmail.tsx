"use client";
import { type Outcome, lost } from "@everyfield/contracts/common";
import { Mail01Icon } from "@hugeicons/core-free-icons";
import {
	buttonVariants,
	IntentLink,
	Button,
	CalloutLabel,
	CalloutText,
	Card,
	Field,
	InlineAlert,
	Input,
} from "@everyfield/ui/controls";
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
	settings = false,
	checking = "Checking your email address.",
	unavailable = "Your email status is not available right now.",
}: {
	settings?: boolean;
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
			setReason("");
			const fresh = await ownSuppression.refresh();
			const text = restoreText(result.value, fresh.status === "ok" ? fresh.value : undefined);
			setRestored(text ? { text, tone: "status" } : null);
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
	const feedback = restored ? (
		<p
			role={restored.tone}
			className={restored.tone === "alert" ? "text-sm font-medium text-magenta-600" : "text-md text-ink"}
		>
			{restored.text}
		</p>
	) : null;
	const details = (
		<>
			{off ? (
				<CalloutLabel tone={settings ? "amber" : "ink"} icon={Mail01Icon}>
					Email is paused
				</CalloutLabel>
			) : null}
			<CalloutText>{report.address}</CalloutText>
			<CalloutText>{ownEmailText(report, zone)}</CalloutText>
		</>
	);
	const restore = off ? (
		<div
			className={
				settings
					? "flex min-w-0 flex-col items-start gap-3 max-app-md:items-stretch"
					: "flex flex-col items-start gap-4"
			}
		>
			<Field
				label="Reason"
				hint={settings && reasonError ? undefined : "Say why church email should reach you again."}
				error={reasonError}
			>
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
			<Button
				variant={settings ? "secondary" : "primary"}
				size={settings ? "sm" : undefined}
				onClick={onRestore}
				loading={pending}
				disabled={pending}
			>
				Turn church email back on
			</Button>
		</div>
	) : null;
	if (settings)
		return (
			<Card variant="callout" tone={off ? "amber" : "ink"} as="section" aria-labelledby="own-email-title">
				<div className="flex flex-col gap-4 app-md:flex-row app-md:gap-6">
					<div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
						<h3 id="own-email-title" className="mb-2 font-medium text-ink">
							Church email to you
						</h3>
						{details}
						{feedback ? <div className="mt-1.5">{feedback}</div> : null}
					</div>
					{restore}
				</div>
			</Card>
		);
	return (
		<div className="flex flex-col gap-4">
			{off ? (
				<Card variant="callout" tone="ink">
					{details}
				</Card>
			) : (
				<div className="flex flex-col gap-1">
					<p className="text-md text-ink">{report.address}</p>
					<p className="text-md text-ink">{ownEmailText(report, zone)}</p>
				</div>
			)}
			{feedback}
			{restore}
		</div>
	);
}

export function EmailPause() {
	const zone = useChurchZone();
	const { value } = useRead(ownSuppression);
	if (value?.status !== "ok" || !ownEmailOff(value.value)) return null;
	return (
		<Card variant="callout" tone="ink">
			<CalloutLabel tone="ink" icon={Mail01Icon}>
				Email is paused
			</CalloutLabel>
			<CalloutText>{ownEmailText(value.value, zone)}</CalloutText>
			<IntentLink
				className={buttonVariants({ variant: "secondary", size: "sm", className: "mt-3 self-start" })}
				href="/settings/notifications"
			>
				Fix in settings
			</IntentLink>
		</Card>
	);
}
