"use client";

import { joinLink, type EarlyAccessInvitation } from "@everyfield/contracts/identity";
import { Button, ConfirmDialog, Field, InlineAlert, Input } from "@everyfield/ui/controls";
import { StatusBadge } from "@everyfield/ui/display";
import { useState, type FormEvent } from "react";
import { ShareCode } from "./ShareCode.tsx";
import { formatStamp } from "./time.ts";

type Code = Pick<EarlyAccessInvitation, "code" | "state" | "maxUses" | "uses" | "expiresAt" | "revokedAt">;

const STATE = {
	open: { label: "Open", status: "positive" },
	used: { label: "Used", status: "measured" },
	expired: { label: "Expired", status: "attention" },
	revoked: { label: "Revoked", status: "risk" },
} as const satisfies Record<Code["state"], { label: string; status: string }>;

function usesText(code: Pick<Code, "uses" | "maxUses">): string {
	return `Used ${code.uses.length} of ${code.maxUses}`;
}

function whole(value: FormDataEntryValue | null, max: number, min = 1): number | null {
	const text = typeof value === "string" ? value.trim() : "";
	if (!/^\d{1,3}$/.test(text)) return null;
	const n = Number(text);
	return n >= min && n <= max ? n : null;
}

export function CodeRow({
	code,
	zone,
	origin,
	usedLabel = STATE.used.label,
	shareClosed = false,
	noun,
	revokeNote,
	usesLabel,
	onRevoke,
}: {
	code: Code;
	zone: string;
	origin: string;
	usedLabel?: string;
	shareClosed?: boolean;
	noun: string;
	revokeNote: string;
	usesLabel: string;
	onRevoke: () => Promise<void>;
}) {
	const state = code.state === "used" ? { ...STATE.used, label: usedLabel } : STATE[code.state];
	return (
		<li className="flex flex-col gap-2.5 border-t border-line py-4 first:border-t-0">
			<div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
				<p className="text-lg font-semibold text-ink tabular-nums">{code.code}</p>
				<StatusBadge status={state.status} size="sm">
					{state.label}
				</StatusBadge>
				<p className="min-w-0 flex-1 basis-48 text-sm text-text-3">
					{usesText(code)} ·{" "}
					{code.state === "revoked" && code.revokedAt
						? `revoked ${formatStamp(code.revokedAt, zone)}`
						: `${code.state === "expired" ? "expired" : "expires"} ${formatStamp(code.expiresAt, zone)}`}
				</p>
				{code.state === "open" ? (
					<ConfirmDialog
						title={`Revoke this ${noun}?`}
						description={`The code ${code.code} and its link stop working at once. ${revokeNote}`}
						confirmLabel={`Revoke ${noun}`}
						onConfirm={onRevoke}
						trigger={
							<Button variant="ghost" size="sm" aria-label={`Revoke the ${noun} ${code.code}`}>
								Revoke
							</Button>
						}
					/>
				) : null}
			</div>
			{shareClosed || code.state === "open" ? <ShareCode code={code.code} link={joinLink(origin, code.code)} /> : null}
			{code.uses.length ? (
				<ul className="flex flex-col gap-1.5 text-sm" aria-label={usesLabel}>
					{code.uses.map((use, n) => (
						<li key={n} className="min-w-0 text-pretty text-text-2">
							<span className="font-medium text-ink">{use.displayName ?? "Removed account"}</span>
							{use.email ? (
								<>
									{" · "}
									<span className="break-all">{use.email}</span>
								</>
							) : null}{" "}
							· joined {formatStamp(use.at, zone)}
						</li>
					))}
				</ul>
			) : null}
		</li>
	);
}
export function NewCode({
	code,
	zone,
	origin,
	noun,
	label,
}: {
	code: Code;
	zone: string;
	origin: string;
	noun: string;
	label: string;
}) {
	return (
		<div className="mt-4" role="group" aria-label={label}>
			<p className="mb-2 text-sm text-text-2" role="status">
				{noun} created: {usesText(code).toLowerCase()}, expires {formatStamp(code.expiresAt, zone)}.
			</p>
			<ShareCode code={code.code} link={joinLink(origin, code.code)} />
		</div>
	);
}

type Limits = { min: number; max: number; initial: number; hint: string };
export function CodeForm({
	uses,
	days,
	fieldClassName,
	submitLabel,
	create,
}: {
	uses: Limits;
	days: Limits;
	fieldClassName: string;
	submitLabel: string;
	create: (input: { maxUses: number; days: number }) => Promise<string | null>;
}) {
	const [errors, setErrors] = useState<{ uses?: string; days?: string; form?: string }>({});
	const [busy, setBusy] = useState(false);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (busy) return;
		const data = new FormData(event.currentTarget);
		const maxUses = whole(data.get("uses"), uses.max, uses.min);
		const dayCount = whole(data.get("days"), days.max, days.min);
		setErrors({
			uses: maxUses === null ? `Enter a whole number from ${uses.min} to ${uses.max}.` : undefined,
			days: dayCount === null ? `Enter a whole number of days from ${days.min} to ${days.max}.` : undefined,
		});
		if (maxUses === null || dayCount === null) return;
		setBusy(true);
		try {
			const form = await create({ maxUses, days: dayCount });
			if (form) setErrors({ form });
		} finally {
			setBusy(false);
		}
	}

	return (
		<>
			<form
				noValidate
				onSubmit={submit}
				className="mt-4 flex items-start gap-3 max-app-sm:flex-col max-app-sm:items-stretch"
			>
				<Field label="Uses" hint={uses.hint} error={errors.uses} className={fieldClassName}>
					<Input name="uses" defaultValue={String(uses.initial)} inputMode="numeric" autoComplete="off" maxLength={3} />
				</Field>
				<Field label="Expires after" hint={days.hint} error={errors.days} className={fieldClassName}>
					<Input name="days" defaultValue={String(days.initial)} inputMode="numeric" autoComplete="off" maxLength={3} />
				</Field>
				<Button type="submit" variant="primary" loading={busy} className="mt-[22px] max-app-sm:mt-0">
					{submitLabel}
				</Button>
			</form>
			<InlineAlert className="mt-3">{errors.form ?? null}</InlineAlert>
		</>
	);
}
