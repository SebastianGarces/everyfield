"use client";

import {
	joinLink,
	ORGANIZATION_CODE_DEFAULT_DAYS,
	ORGANIZATION_CODE_DEFAULT_USES,
	ORGANIZATION_CODE_MAX_DAYS,
	ORGANIZATION_CODE_MAX_USES,
	ORGANIZATION_CODE_MIN_USES,
	type OrganizationCode,
} from "@everyfield/contracts/identity";
import {
	Button,
	Card,
	CardDescription,
	CardTitle,
	ConfirmDialog,
	Field,
	InlineAlert,
	Input,
} from "@everyfield/ui/controls";
import { StatusBadge } from "@everyfield/ui/display";
import { useState, type FormEvent } from "react";
import { STATE, usesText, whole } from "../../components/code-state.ts";
import { ShareCode } from "../../components/ShareCode.tsx";
import { formatStamp } from "../../components/time.ts";
import { createSignupCode, revokeSignupCode } from "./actions";

const LABEL = { ...STATE, used: { ...STATE.used, label: "Used up" } };
const REFUSED = "Nothing changed. Reload the page and try again.";
const OFFLINE = "We could not confirm that. Check your connection, then reload the page.";

type Saved = { status: "ok"; value: OrganizationCode } | { status: "refused"; code: string };

export function SignupCodes({
	initial,
	zone,
	origin,
	revision,
}: {
	initial: OrganizationCode[];
	zone: string;
	origin: string;
	revision: string;
}) {
	const [items, setItems] = useState(initial);
	const [made, setMade] = useState<string | null>(null);
	const fresh = items.find((i) => i.codeId === made && i.state === "open") ?? null;
	const replace = (code: OrganizationCode) => setItems((now) => now.map((i) => (i.codeId === code.codeId ? code : i)));
	return (
		<Card as="section" aria-labelledby="signup-codes-title">
			<CardTitle id="signup-codes-title" size="sm">
				Sign-up codes
			</CardTitle>
			<CardDescription>
				Share one code with the planters you invite, for example at an assessment weekend. Each new account confirms its
				email, and its church plant or Discovery account is connected with you at once, with no approval step.
			</CardDescription>
			<CreateForm
				revision={revision}
				onMade={(code) => {
					setItems((now) => [code, ...now]);
					setMade(code.codeId);
				}}
			/>
			{fresh ? (
				<div className="mt-4" role="group" aria-label="New sign-up code">
					<p className="mb-2 text-sm text-text-2" role="status">
						Code created: {usesText(fresh).toLowerCase()}, expires {formatStamp(fresh.expiresAt, zone)}.
					</p>
					<ShareCode code={fresh.code} link={joinLink(origin, fresh.code)} />
				</div>
			) : null}
			<CodeList items={items} zone={zone} origin={origin} revision={revision} onChanged={replace} />
		</Card>
	);
}

function CreateForm({ revision, onMade }: { revision: string; onMade: (code: OrganizationCode) => void }) {
	const [errors, setErrors] = useState<{ uses?: string; days?: string; form?: string }>({});
	const [busy, setBusy] = useState(false);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (busy) return;
		const data = new FormData(event.currentTarget);
		const maxUses = whole(data.get("uses"), ORGANIZATION_CODE_MAX_USES, ORGANIZATION_CODE_MIN_USES);
		const days = whole(data.get("days"), ORGANIZATION_CODE_MAX_DAYS);
		setErrors({
			uses:
				maxUses === null
					? `Enter a whole number from ${ORGANIZATION_CODE_MIN_USES} to ${ORGANIZATION_CODE_MAX_USES}.`
					: undefined,
			days: days === null ? `Enter a whole number of days from 1 to ${ORGANIZATION_CODE_MAX_DAYS}.` : undefined,
		});
		if (maxUses === null || days === null) return;
		setBusy(true);
		try {
			const reply: Saved = await createSignupCode({
				requestKey: crypto.randomUUID(),
				expectedRevision: revision,
				input: { maxUses, days },
			});
			if (reply.status === "ok") onMade(reply.value);
			else setErrors({ form: `The code was not created. ${REFUSED}` });
		} catch {
			setErrors({ form: OFFLINE });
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
				<Field
					label="Uses"
					hint={`Accounts it creates, ${ORGANIZATION_CODE_MIN_USES} to ${ORGANIZATION_CODE_MAX_USES}`}
					error={errors.uses}
					className="w-[200px] max-app-sm:w-full"
				>
					<Input
						name="uses"
						defaultValue={String(ORGANIZATION_CODE_DEFAULT_USES)}
						inputMode="numeric"
						autoComplete="off"
						maxLength={3}
					/>
				</Field>
				<Field
					label="Expires after"
					hint={`Days from now, 1 to ${ORGANIZATION_CODE_MAX_DAYS}`}
					error={errors.days}
					className="w-[200px] max-app-sm:w-full"
				>
					<Input
						name="days"
						defaultValue={String(ORGANIZATION_CODE_DEFAULT_DAYS)}
						inputMode="numeric"
						autoComplete="off"
						maxLength={3}
					/>
				</Field>
				<Button type="submit" variant="primary" loading={busy} className="mt-[22px] max-app-sm:mt-0">
					Create code
				</Button>
			</form>
			<InlineAlert className="mt-3">{errors.form ?? null}</InlineAlert>
		</>
	);
}

function CodeList({
	items,
	zone,
	origin,
	revision,
	onChanged,
}: {
	items: OrganizationCode[];
	zone: string;
	origin: string;
	revision: string;
	onChanged: (code: OrganizationCode) => void;
}) {
	const [problem, setProblem] = useState<string | null>(null);

	async function revoke(code: OrganizationCode) {
		setProblem(null);
		try {
			const reply: Saved = await revokeSignupCode({
				requestKey: crypto.randomUUID(),
				expectedRevision: revision,
				input: { codeId: code.codeId },
			});
			if (reply.status === "ok") onChanged(reply.value);
			else setProblem(`The code was not revoked. ${REFUSED}`);
		} catch {
			setProblem(OFFLINE);
		}
	}

	return (
		<div className="mt-6 border-t border-line pt-4">
			<div className="flex items-baseline justify-between gap-3">
				<h3 className="font-semibold text-ink">Your codes</h3>
				<span className="text-sm text-text-3">{items.length}</span>
			</div>
			<p className="text-sm text-text-3">Times are in your organization&rsquo;s time zone.</p>
			<InlineAlert className="mt-3">{problem}</InlineAlert>
			{items.length === 0 ? (
				<p className="mt-2 text-sm text-text-3">No sign-up codes yet.</p>
			) : (
				<ul className="mt-2 flex flex-col">
					{items.map((code) => {
						const state = LABEL[code.state];
						return (
							<li key={code.codeId} className="flex flex-col gap-2.5 border-t border-line py-4 first:border-t-0">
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
											title="Revoke this code?"
											description={`The code ${code.code} and its link stop working at once. Connections already made with it stay.`}
											confirmLabel="Revoke code"
											onConfirm={() => revoke(code)}
											trigger={
												<Button variant="ghost" size="sm" aria-label={`Revoke the code ${code.code}`}>
													Revoke
												</Button>
											}
										/>
									) : null}
								</div>
								<ShareCode code={code.code} link={joinLink(origin, code.code)} />
								{code.uses.length ? (
									<ul className="flex flex-col gap-1.5 text-sm" aria-label={`People who joined with ${code.code}`}>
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
					})}
				</ul>
			)}
		</div>
	);
}
