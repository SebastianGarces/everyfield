"use client";

import { ArrowDown01Icon, ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import {
	Alert,
	Button,
	Field,
	IconButton,
	Input,
	Menu,
	MenuContent,
	MenuItem,
	MenuSeparator,
	MenuTrigger,
	Select,
} from "@everyfield/ui/controls";
import { useViewerNow, useViewerZone } from "@everyfield/ui/foundations";
import { useState } from "react";
import { useChurchZone } from "../../components/church-zone.ts";
import { PreviewStage } from "./EmailFrame.tsx";
import { MailingAddressPrompt } from "./MailingAddressPrompt.tsx";
import { textToBody } from "./body.ts";
import { insideWindow, windowBounds } from "./scheduleWindow.ts";
import { listed, toLine, type Form } from "./composeModel.ts";
import {
	GUARDIAN_LABEL,
	leftOutOf,
	noRecipientReason,
	type AudienceSummary,
	type MeetingContext,
	type Team,
	type Template,
} from "./model.ts";

function presets(now = new Date()): { label: string; at: Date }[] {
	const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0);
	const toSunday = (7 - now.getDay()) % 7 || 7;
	const sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + toSunday, 8, 0);
	return [
		{ label: "Tomorrow, 9:00 AM", at: tomorrow },
		{ label: "Sunday, 8:00 AM", at: sunday },
	];
}

export type SendPlan = { kind: "now" } | { kind: "at"; at: Date };

export function ReviewStep({
	form,
	templates,
	teams,
	summary,
	meeting,
	churchName,
	mailingAddress,
	origin,
	sampleName,
	canSend,
	blanks,
	unwritten,
	busy,
	onPlan,
	onSaveDraft,
	onBack,
}: {
	form: Form;
	templates: Template[];
	teams: Team[];
	summary: AudienceSummary | null;
	meeting: MeetingContext | null;
	churchName: string;
	mailingAddress: string | null;
	origin: string;
	sampleName: string;
	canSend: boolean;
	blanks: readonly string[];
	unwritten: string | null;
	busy: boolean;
	onPlan: (plan: SendPlan) => void;
	onSaveDraft: () => void;
	onBack: () => void;
}) {
	const recipients = summary?.recipients ?? [];
	const [index, setIndex] = useState(0);
	const [picking, setPicking] = useState(false);
	const [custom, setCustom] = useState("");
	const [customError, setCustomError] = useState<string | undefined>();
	const now = useViewerNow();
	const zone = useViewerZone();
	const bounds = now === null || zone === null ? null : windowBounds(now, zone);
	const safe = Math.min(index, Math.max(0, recipients.length - 1));
	const name = recipients[safe]?.displayName ?? sampleName;
	const guardianOf = recipients[safe]?.guardianOf;
	const eligible = summary?.eligibleRecipients ?? 0;
	const template = templates.find((t) => t.templateId === form.templateKey);
	const routed = summary?.guardianRoutes ?? [];
	const churchZone = useChurchZone();
	const left = leftOutOf(summary, churchZone);
	const ready = canSend && blanks.length === 0 && unwritten === null;

	const schedulePicked = () => {
		const at = custom ? new Date(custom) : null;
		if (!at || !insideWindow(at)) {
			setCustomError("Choose a send time from now through the next 30 days.");
			return;
		}
		setCustomError(undefined);
		onPlan({ kind: "at", at });
	};

	return (
		<div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
			<PreviewStage
				input={{
					bodyHtml: textToBody(form.text),
					name,
					hasMeeting: form.meetingId !== null,
					origin,
					churchName,
					mailingAddress,
					guardianOf,
				}}
				chrome={{ from: churchName, to: name, subject: form.subject }}
				toolbar={
					<div className="flex items-center gap-2">
						<div className="w-56">
							<Select
								aria-label="Preview as"
								value={String(safe)}
								onValueChange={(value) => setIndex(Number(value))}
								options={
									recipients.length > 0
										? recipients.map((r, i) => ({ value: String(i), label: r.displayName }))
										: [{ value: "0", label: `${sampleName} (sample)` }]
								}
							/>
						</div>
						<IconButton
							icon={ArrowLeft01Icon}
							label="Previous recipient"
							disabled={safe <= 0}
							onClick={() => setIndex(safe - 1)}
						/>
						<span aria-live="polite" className="text-sm text-text-2 tabular-nums">
							{recipients.length === 0 ? "0 of 0" : `${safe + 1} of ${recipients.length}`}
						</span>
						<IconButton
							icon={ArrowRight01Icon}
							label="Next recipient"
							disabled={safe >= recipients.length - 1}
							onClick={() => setIndex(safe + 1)}
						/>
					</div>
				}
			/>
			<aside aria-label="Ready to send?" className="flex flex-col gap-5 rounded-lg bg-surface p-5">
				<h2 className="font-title text-title-md leading-[1.2] tracking-[-0.02em] text-ink">Ready to send?</h2>
				<dl className="flex flex-col gap-3 text-md">
					<Row label="From" value={churchName} />
					<Row label="To" value={toLine(form, summary, teams)} />
					<div className="grid grid-cols-[84px_minmax(0,1fr)] gap-3">
						<dt className="text-sm text-text-3">Left out</dt>
						<dd className="min-w-0 text-ink">
							{left.length === 0 ? (
								"No one"
							) : (
								<ul
									tabIndex={0}
									className="flex max-h-40 flex-col gap-0.5 overflow-y-auto rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
									aria-label="Left out"
								>
									{left.map((n) => (
										<li key={n.key}>
											{n.name}
											<span className="text-text-3">, {n.why}</span>
										</li>
									))}
								</ul>
							)}
						</dd>
					</div>
					{routed.length > 0 ? (
						<div className="grid grid-cols-[84px_minmax(0,1fr)] gap-3">
							<dt className="text-sm text-text-3">{GUARDIAN_LABEL}</dt>
							<dd className="min-w-0 text-ink">
								<ul
									tabIndex={0}
									className="flex max-h-40 flex-col gap-0.5 overflow-y-auto rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
									aria-label={GUARDIAN_LABEL}
								>
									{routed.map((route) => (
										<li key={route.id}>
											{route.displayName}
											<span className="text-text-3">
												, to {listed(route.guardians.map((guardian) => guardian.displayName))}
											</span>
										</li>
									))}
								</ul>
							</dd>
						</div>
					) : null}
					<Row label="Subject" value={form.subject} />
					<Row label="Template" value={template?.name ?? "None"} />
					<Row label="Meeting" value={meeting ? `${meeting.title}` : "None"} />
				</dl>
				{mailingAddress === null ? (
					<MailingAddressPrompt>
						Every email from your church shows its mailing address at the bottom. Add it in Church profile, then send or
						schedule this email.
					</MailingAddressPrompt>
				) : null}
				{unwritten ? (
					<Alert
						tone="warning"
						title="Finish the message before you send"
						actions={
							<Button variant="secondary" size="sm" onClick={onBack}>
								Back to Write
							</Button>
						}
					>
						{unwritten}
					</Alert>
				) : null}
				{blanks.length > 0 ? (
					<Alert
						tone="warning"
						title="Fill in the blanks before you send"
						actions={
							<Button variant="secondary" size="sm" onClick={onBack}>
								Back to Write
							</Button>
						}
					>
						<p>Guests would see these words in brackets. Replace each one in the message:</p>
						<ul aria-label="Blanks to fill" className="mt-1 flex flex-col gap-0.5 font-medium">
							{blanks.map((blank) => (
								<li key={blank}>{blank}</li>
							))}
						</ul>
					</Alert>
				) : null}
				{!canSend ? (
					<p className="text-sm text-text-2">
						{noRecipientReason(summary, "Choose at least one person who can get email before you send.")}
					</p>
				) : null}
				<div className="flex">
					<Button
						variant="primary"
						className="rounded-r-none"
						disabled={!ready || busy}
						onClick={() => onPlan({ kind: "now" })}
					>
						{`Send now to ${eligible}`}
					</Button>
					<Menu>
						<MenuTrigger asChild>
							<Button
								variant="primary"
								icon={ArrowDown01Icon}
								aria-label="More ways to send"
								className="rounded-l-none border-l border-on-ink/30"
								disabled={busy}
							/>
						</MenuTrigger>
						<MenuContent align="end">
							{presets().map((preset) => (
								<MenuItem key={preset.label} disabled={!ready} onSelect={() => onPlan({ kind: "at", at: preset.at })}>
									{`Schedule: ${preset.label}`}
								</MenuItem>
							))}
							<MenuItem disabled={!ready} onSelect={() => setPicking(true)}>
								Schedule: pick a date and time
							</MenuItem>
							<MenuSeparator />
							<MenuItem onSelect={onSaveDraft}>Save draft</MenuItem>
							<MenuItem onSelect={onBack}>Back to Write</MenuItem>
						</MenuContent>
					</Menu>
				</div>
				{picking ? (
					<div className="flex flex-col gap-3">
						<Field label="Send time" hint="From now through the next 30 days." error={customError}>
							<Input
								type="datetime-local"
								value={custom}
								min={bounds?.min}
								max={bounds?.max}
								onChange={(event) => {
									setCustom(event.target.value);
									setCustomError(undefined);
								}}
							/>
						</Field>
						<Button variant="secondary" onClick={schedulePicked} disabled={!ready || busy}>
							Schedule
						</Button>
					</div>
				) : null}
				<p className="text-xs text-text-3">Scheduling does not send the email.</p>
			</aside>
		</div>
	);
}

function Row({ label, value }: { label: string; value: string }) {
	return (
		<div className="grid grid-cols-[84px_minmax(0,1fr)] gap-3">
			<dt className="text-sm text-text-3">{label}</dt>
			<dd className="min-w-0 break-words text-ink">{value}</dd>
		</div>
	);
}
