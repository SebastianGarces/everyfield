"use client";

import { Mail01Icon } from "@hugeicons/core-free-icons";
import { normalizedEmail } from "@everyfield/contracts/identity";
import { Button, Field, Input } from "@everyfield/ui/controls";
import { Icon } from "@everyfield/ui/foundations";
import { useRef, useSyncExternalStore } from "react";
import { ReadOnlyValue } from "../SectionParts";
import { refusalOf } from "../save";
import type { PendingEmailChange, SettingsError } from "../port";
import { useFlowState, useFlows } from "../store";

function notSent(error: SettingsError | null): string {
	if (!error || error.code === "unknown")
		return "We could not confirm that the link was sent. Send it again: the new link replaces the old one.";
	if (error.code === "temporary")
		return "The link was not sent. You can ask for 3 links in an hour. Wait a while, then try again.";
	return `The link was not sent. ${refusalOf(error).message}`;
}

type State = { step: "idle"; delayed?: string } | { step: "editing"; value: string; error?: string; sending: boolean };

const DISMISSED = "everyfield:email-change-notice-dismissed";
const listeners = new Set<() => void>();

function dismissedRequest(): string | null {
	try {
		return window.localStorage.getItem(DISMISSED);
	} catch {
		return null;
	}
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => void listeners.delete(listener);
}

function dismiss(requestId: string) {
	try {
		window.localStorage.setItem(DISMISSED, requestId);
	} catch {
		return;
	}
	for (const listener of listeners) listener();
}

export function EmailChange({
	currentEmail,
	pending,
	onRequested,
}: {
	currentEmail: string;
	pending: PendingEmailChange | null;
	onRequested: (pending: PendingEmailChange) => void;
}) {
	const port = useFlows();
	const [state, setState] = useFlowState<State>("email-change", { step: "idle" });
	const dismissed = useSyncExternalStore(subscribe, dismissedRequest, () => null);
	const field = useRef<HTMLInputElement>(null);
	const start = () => setState({ step: "editing", value: "", sending: false });
	const refuse = (error: string) => {
		setState((s) => (s.step === "editing" ? { ...s, sending: false, error } : s));
		field.current?.focus();
	};
	const cancel = () => setState({ step: "idle" });
	const notice = state.step === "idle" && pending && pending.requestId !== dismissed ? pending : null;

	const send = async () => {
		if (state.step !== "editing") return;
		const parsed = normalizedEmail.safeParse(state.value);
		if (!parsed.success) return refuse("Enter a full email address, like name@church.org.");
		if (parsed.data === currentEmail) return refuse("This is already your email.");
		setState({ ...state, error: undefined, sending: true });
		let reply;
		try {
			reply = await port.requestEmailChange({ newEmail: parsed.data });
		} catch {
			reply = null;
		}
		if (reply?.status === "ok") {
			onRequested(reply.value.pending);
			return setState({
				step: "idle",
				...(reply.value.mailDelayed ? { delayed: reply.value.pending.requestId } : {}),
			});
		}
		refuse(notSent(reply?.status === "refused" ? reply.error : null));
	};

	return (
		<div className="flex flex-col gap-3">
			<div className="flex flex-wrap items-center gap-3">
				<ReadOnlyValue>
					<span data-current-email>{currentEmail}</span>
				</ReadOnlyValue>
				{state.step === "idle" && !notice ? (
					<Button size="sm" variant="secondary" onClick={start}>
						Change
					</Button>
				) : null}
			</div>
			{state.step === "editing" ? (
				<form
					className="flex flex-wrap items-end gap-3"
					onSubmit={(e) => {
						e.preventDefault();
						void send();
					}}
				>
					<Field label="New email" error={state.error} className="min-w-[240px] flex-1">
						<Input
							ref={field}
							type="email"
							autoComplete="email"
							autoFocus
							value={state.value}
							onChange={(e) => setState({ ...state, value: e.target.value, error: undefined })}
						/>
					</Field>
					<div className="flex gap-2">
						<Button type="submit" variant="primary" size="sm" loading={state.sending}>
							Send link
						</Button>
						<Button variant="ghost" size="sm" onClick={cancel} disabled={state.sending}>
							Cancel
						</Button>
					</div>
				</form>
			) : null}
			{notice ? (
				<div
					role="status"
					className="flex items-start gap-3 rounded-card bg-blue-50 px-4 py-3 text-sm text-ink-2"
					data-pending-email
				>
					<Icon icon={Mail01Icon} size={18} className="mt-px text-blue-600" />
					<div className="min-w-0 flex-1">
						{state.step === "idle" && state.delayed === notice.requestId ? (
							<p>
								The email to <b className="font-semibold [overflow-wrap:anywhere] text-ink">{notice.email}</b> is
								delayed. Its link works for 24 hours from your request, so ask again only if it has expired. Until you
								open the link, you sign in with {currentEmail}.
							</p>
						) : (
							<p>
								We sent a link to <b className="font-semibold [overflow-wrap:anywhere] text-ink">{notice.email}</b>.
								Open it within 24 hours to finish. Until then you sign in with {currentEmail}.
							</p>
						)}
						<p className="mt-1 text-text-3">A new request replaces this one, and only the newest link works.</p>
						<div className="mt-1.5 -ml-2.5 flex flex-wrap gap-1">
							<Button size="sm" variant="ghost" onClick={start}>
								Use a different address
							</Button>
							<Button size="sm" variant="ghost" onClick={() => dismiss(notice.requestId)}>
								Dismiss
							</Button>
						</div>
					</div>
				</div>
			) : null}
		</div>
	);
}
