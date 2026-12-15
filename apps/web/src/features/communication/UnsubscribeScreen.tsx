"use client";
import Link from "next/link";
import { type Outcome, lost } from "@everyfield/contracts/common";

import { Alert02Icon, MailRemove01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Button, InlineAlert } from "@everyfield/ui/controls";
import { initials } from "@everyfield/ui/display";
import { Icon, LogoMark, type IconSvgElement } from "@everyfield/ui/foundations";
import { useState, useTransition, type ReactNode } from "react";

import { applyUnsubscribe, undoUnsubscribe } from "./unsubscribeActions.ts";

export type UnsubscribeView =
	| { state: "unavailable" }
	| { state: "invalid" }
	| { state: "open"; churchName: string; unsubscribed: boolean; undoToken: string | null };

type Done = { kind: "off"; undoToken: string | null } | { kind: "on" } | { kind: "late" };

export function UnsubscribeScreen({
	token,
	view,
	preferences = false,
}: {
	token: string;
	view: UnsubscribeView;
	preferences?: boolean;
}) {
	if (view.state === "unavailable")
		return (
			<Shell>
				<Notice icon={Alert02Icon} title="Unsubscribe is not available right now">
					Nothing was changed. Try the link again later.
				</Notice>
			</Shell>
		);
	if (view.state === "invalid")
		return (
			<Shell>
				<Notice icon={Alert02Icon} title="This link does not work">
					It may be mistyped or cut short. Nothing was changed. Use the Unsubscribe link in the email again.
				</Notice>
			</Shell>
		);
	return <Choice token={token} view={view} preferences={preferences} />;
}

function Choice({
	token,
	view,
	preferences,
}: {
	token: string;
	view: Extract<UnsubscribeView, { state: "open" }>;
	preferences: boolean;
}) {
	const church = view.churchName.trim() || "this church";
	const [done, setDone] = useState<Done | null>(view.unsubscribed ? { kind: "off", undoToken: view.undoToken } : null);
	const [problem, setProblem] = useState<string | null>(null);
	const [pending, start] = useTransition();

	const run = <T,>(send: () => Promise<Outcome<T>>, next: (value: T) => Done) =>
		start(async () => {
			setProblem(null);
			const r = await send().catch(() => lost);
			if (r.status === "ok") return setDone(next(r.value));
			setProblem(
				r.status === "lost"
					? "We did not hear back. Nothing changes twice, so you can try again."
					: r.code === "unavailable"
						? "Unsubscribe is not available right now. Nothing was changed. Try again later."
						: "This link no longer works. Nothing was changed.",
			);
		});
	const unsubscribe = () =>
		run(
			() => applyUnsubscribe(token),
			(r) => ({ kind: "off", undoToken: r.undoToken }),
		);
	const undoable = done?.kind === "off" ? done.undoToken : null;
	const undo = (undoToken: string) =>
		run(
			() => undoUnsubscribe(undoToken),
			(r) => (r.expired ? { kind: "late" } : { kind: "on" }),
		);

	if (preferences && !done)
		return (
			<Shell compact>
				<header className="flex items-center gap-2.5">
					<span
						aria-hidden="true"
						className="grid size-[30px] shrink-0 place-items-center rounded-card bg-ink text-xs font-bold text-on-ink"
					>
						{initials(church.replace(/\s+\([^()]*\)$/, ""))}
					</span>
					<span className="font-semibold">{church}</span>
				</header>
				<h1 className="mt-[18px] font-display text-[24px] leading-[1.15] tracking-[-0.02em]">
					You get email from {church}
				</h1>
				<p className="mt-2 text-sm text-text-2">
					{church} can send you its messages by email. To stop them, press Unsubscribe. Email from other churches stays
					as it is.
				</p>
				<Button variant="ghost" className="mt-2 w-full text-magenta-600" loading={pending} onClick={unsubscribe}>
					Unsubscribe
				</Button>
				<p className="mt-2 text-center text-xs text-text-3">Email preferences</p>
				<InlineAlert>{problem}</InlineAlert>
			</Shell>
		);
	return (
		<Shell>
			<Header label={preferences ? "Email preferences" : "Unsubscribe"}>
				{done?.kind === "on"
					? `You will get email from ${church} again`
					: done
						? preferences && view.unsubscribed
							? `You do not get email from ${church}`
							: `You will no longer get email from ${church}`
						: `Stop email from ${church}?`}
			</Header>
			<div className="flex flex-col gap-5 px-6 py-6">
				{done ? (
					<div className="flex flex-col items-center gap-2 text-center">
						<span className="grid size-12 place-items-center rounded-full bg-green-500 text-ink-fixed">
							<Icon icon={done.kind === "on" ? Tick02Icon : MailRemove01Icon} size={22} />
						</span>
						<p className="max-w-[320px] text-md text-text-2 text-pretty">
							{done.kind === "on"
								? `${church} can email you again. Nothing else changed.`
								: done.kind === "late"
									? "The hour to undo this has passed, so you stay unsubscribed. Nothing else changed."
									: `${church} will see that you unsubscribed. Email from other churches stays as it is.`}
						</p>
					</div>
				) : (
					<p className="text-md text-text-2 text-pretty">
						{`You will stop getting the messages ${church} sends you by email. Nothing changes until you press Unsubscribe.`}
					</p>
				)}
				{done === null ? (
					<Button variant="primary" className="w-full" loading={pending} onClick={unsubscribe}>
						Unsubscribe
					</Button>
				) : undoable ? (
					<div className="flex flex-col gap-2">
						<Button variant="secondary" className="w-full" loading={pending} onClick={() => undo(undoable)}>
							Undo
						</Button>
						<p className="text-center text-xs text-text-3">You can undo this here for one hour.</p>
					</div>
				) : null}
				<InlineAlert>{problem}</InlineAlert>
			</div>
		</Shell>
	);
}

function Shell({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
	return (
		<main
			className={
				compact ? "flex min-h-dvh justify-center bg-frame" : "flex min-h-dvh justify-center bg-frame sm:px-4 sm:py-10"
			}
		>
			<div
				aria-live="polite"
				className={
					compact
						? "w-full max-w-[306px] px-[18px] pt-[58px] pb-[18px] wrap-anywhere"
						: "w-full max-w-[440px] self-start overflow-hidden bg-surface sm:rounded-card sm:shadow-card"
				}
			>
				{children}
			</div>
		</main>
	);
}

function Header({ label, children }: { label: string; children: ReactNode }) {
	return (
		<header className="bg-ink-fixed px-6 pt-14 pb-7 text-cream max-app-sm:pt-12">
			<LogoMark className="h-8 w-8 text-green-500" />
			<h1 className="mt-5 font-display text-[26px] leading-[1.15] tracking-[-0.02em] text-balance">{children}</h1>
			<p className="mt-1.5 text-sm text-cream/75">{label}</p>
		</header>
	);
}

function Notice({ icon, title, children }: { icon: IconSvgElement; title: string; children: ReactNode }) {
	return (
		<div className="flex flex-col items-center gap-2 px-6 pt-12 pb-8 text-center">
			<LogoMark className="mb-4 h-8 w-8 text-green-600" />
			<span className="grid size-12 place-items-center rounded-full bg-amber-100 text-amber-600">
				<Icon icon={icon} size={22} />
			</span>
			<h1 className="font-semibold text-ink text-balance">{title}</h1>
			<p className="max-w-[320px] text-md text-text-2 text-pretty">{children}</p>
			<Button asChild variant="secondary" className="mt-4">
				<Link href="/" prefetch={false}>
					Go to Everyfield
				</Link>
			</Button>
		</div>
	);
}
