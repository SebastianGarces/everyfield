"use client";

import Link from "next/link";
import { lost, meetingWhenText } from "@everyfield/contracts/common";

import { Alert02Icon, Calendar03Icon, Location01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import type * as c from "@everyfield/contracts/meetings";
import { Alert, Button, InlineAlert } from "@everyfield/ui/controls";
import { Icon, LogoMark } from "@everyfield/ui/foundations";
import { useOptimistic, useState, useTransition, type ReactNode } from "react";
import type { z } from "zod";
import { answerRsvp, readRsvpLink } from "./actions.ts";
import { problemText } from "./model.ts";

type View = z.infer<typeof c.rsvpTokenView>;
type Open = Extract<View, { meeting: unknown }>;
type Answer = "confirmed" | "declined";

export function RsvpScreen({ token, view }: { token: string; view: View }) {
	if (view.state === "unavailable")
		return (
			<Shell>
				<Notice icon={Alert02Icon} title="This link does not work" level="h1" onward>
					It may be mistyped, or the invitation was withdrawn. Ask the person who invited you for a new link.
				</Notice>
			</Shell>
		);
	return <Invitation token={token} view={view} />;
}

function Invitation({ token, view }: { token: string; view: Open }) {
	const [saved, setSaved] = useState<{ state: Open["state"]; rsvp: Open["rsvp"] }>({
		state: view.state,
		rsvp: view.rsvp,
	});
	const [optimistic, show] = useOptimistic(saved);
	const [problem, setProblem] = useState<string | null>(null);
	const [asked, setAsked] = useState<Answer | null>(null);
	const shown = asked ? { state: "answered" as const, rsvp: asked } : optimistic;
	const [pending, startTransition] = useTransition();
	const { meeting: m, guestFirstName: name } = view;

	async function settle() {
		const r = await readRsvpLink(token).catch(() => lost);
		if (r.status !== "ok") return setProblem("unknown");
		setAsked(null);
		const v = r.value;
		if (v.state === "unavailable") return setProblem("unavailable");
		startTransition(() => setSaved({ state: v.state, rsvp: v.rsvp }));
		if (v.state === "pending") setProblem("not_recorded");
	}
	const answer = (rsvp: Answer) =>
		startTransition(async () => {
			setProblem(null);
			show({ state: "answered", rsvp });
			const r = await answerRsvp(token, rsvp).catch(() => lost);
			if (r.status === "ok") return startTransition(() => setSaved({ state: "answered", rsvp }));
			if (r.status === "refused" && r.code !== "token_closed") return setProblem(r.code);
			setAsked(rsvp);
			await settle();
		});
	const checkAgain = () =>
		startTransition(async () => {
			setProblem(null);
			await settle();
		});

	return (
		<Shell>
			<header className="relative bg-ink-fixed px-6 pt-14 pb-7 text-cream max-app-sm:pt-12">
				<LogoMark className="h-8 w-8 text-green-500" />
				<h1 className="mt-5 font-display text-[26px] leading-[1.15] tracking-[-0.02em] text-balance">
					{shown.state === "closed"
						? m.displayTitle
						: shown.state === "answered" && shown.rsvp === "confirmed"
							? `See you there, ${name}`
							: shown.state === "answered" && shown.rsvp === "declined"
								? `Thanks for letting us know, ${name}`
								: `You're invited to ${m.displayTitle}`}
				</h1>
				{shown.state === "answered" ? <p className="mt-1.5 text-sm text-cream/75">{m.displayTitle}</p> : null}
			</header>
			<div className="flex flex-col gap-5 px-6 py-6">
				<dl className="flex flex-col">
					<Row icon={Calendar03Icon} label="When">
						{meetingWhenText(m)}
					</Row>
					<Row icon={Location01Icon} label="Where">
						{m.venue ? (
							<span className="flex flex-col">
								<span>{m.venue.name}</span>
								<a
									href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.venue.address)}`}
									target="_blank"
									rel="noreferrer noopener"
									className="text-sm text-blue-600 underline underline-offset-2 hover:text-blue-700"
								>
									{m.venue.address}
									<span className="sr-only"> (opens a map in a new tab)</span>
								</a>
							</span>
						) : (
							<span className="text-text-3">The place will follow</span>
						)}
					</Row>
				</dl>

				{shown.state === "closed" ? (
					<Notice icon={Alert02Icon} title="This meeting is closed">
						It was cancelled or has already happened, so it takes no more answers. Contact the person who invited you
						with any questions.
					</Notice>
				) : shown.state === "expired" ? (
					<Notice icon={Alert02Icon} title="This link has expired">
						A link works for 7 days after it is sent, or until the meeting starts if that is later. Ask the person who
						invited you for a new one.
					</Notice>
				) : shown.state === "answered" && shown.rsvp === "pending" ? (
					<Notice icon={Alert02Icon} title="This link is closed">
						Your invitation changed after this link was sent. Ask the person who invited you for a new one.
					</Notice>
				) : shown.state === "answered" ? (
					<div className="flex flex-col items-center gap-2 text-center" aria-live="polite">
						<span className="grid size-12 place-items-center rounded-full bg-green-500 text-ink-fixed">
							<Icon icon={Tick02Icon} size={24} />
						</span>
						<p className="font-semibold text-ink">
							{shown.rsvp === "confirmed" ? "Your answer: Yes, I'll come" : "Your answer: I can't make it"}
						</p>
						<p className="text-sm text-text-3">
							{pending
								? "Saving…"
								: asked
									? "Not confirmed yet."
									: "This link is now closed. To change your answer, contact the person who invited you."}
						</p>
					</div>
				) : (
					<div className="flex flex-col gap-3">
						<p className="font-semibold text-ink">Hi {name}, will you come?</p>
						<Button variant="primary" onClick={() => answer("confirmed")} className="w-full">
							Yes, I&apos;ll come
						</Button>
						<Button variant="secondary" onClick={() => answer("declined")} className="w-full">
							Can&apos;t make it
						</Button>
					</div>
				)}
				<InlineAlert
					actions={
						problem === "unknown" ? (
							<Button variant="secondary" size="sm" loading={pending} onClick={checkAgain}>
								Check again
							</Button>
						) : undefined
					}
				>
					{problem ? (LINK_PROBLEM[problem] ?? problemText(problem)) : null}
				</InlineAlert>
				<p className="text-center text-xs text-text-3">
					No account needed. This link is only for you, so please do not share it.
				</p>
			</div>
		</Shell>
	);
}

export function RsvpPreview() {
	const [answer, setAnswer] = useState<Answer | null>(null);
	return (
		<Shell>
			<Alert tone="warning" title="Invitation preview" className="rounded-none px-6">
				This is how a guest&apos;s RSVP page looks. Each guest gets their own link with the meeting&apos;s details.
				Nothing you choose here is saved.
			</Alert>
			<header className="relative bg-ink-fixed px-6 pt-10 pb-7 text-cream">
				<LogoMark className="h-8 w-8 text-green-500" />
				<h1 className="mt-5 font-display text-[26px] leading-[1.15] tracking-[-0.02em] text-balance">
					{answer === "confirmed"
						? "See you there"
						: answer === "declined"
							? "Thanks for letting us know"
							: "You're invited to the meeting"}
				</h1>
			</header>
			<div className="flex flex-col gap-5 px-6 py-6">
				<dl className="flex flex-col">
					<Row icon={Calendar03Icon} label="When">
						<span className="text-text-3">The meeting&apos;s date and time</span>
					</Row>
					<Row icon={Location01Icon} label="Where">
						<span className="text-text-3">The meeting&apos;s place</span>
					</Row>
				</dl>
				{answer ? (
					<div className="flex flex-col items-center gap-2 text-center" aria-live="polite">
						<span className="grid size-12 place-items-center rounded-full bg-green-500 text-ink-fixed">
							<Icon icon={Tick02Icon} size={24} />
						</span>
						<p className="font-semibold text-ink">
							{answer === "confirmed" ? "Your answer: Yes, I'll come" : "Your answer: I can't make it"}
						</p>
						<p className="text-sm text-text-3">This is a preview, so nothing was saved.</p>
						<Button variant="secondary" size="sm" onClick={() => setAnswer(null)}>
							Show the question again
						</Button>
					</div>
				) : (
					<div className="flex flex-col gap-3">
						<p className="font-semibold text-ink">Hi, will you come?</p>
						<Button variant="primary" onClick={() => setAnswer("confirmed")} className="w-full">
							Yes, I&apos;ll come
						</Button>
						<Button variant="secondary" onClick={() => setAnswer("declined")} className="w-full">
							Can&apos;t make it
						</Button>
					</div>
				)}
			</div>
		</Shell>
	);
}

const LINK_PROBLEM: Record<string, string> = {
	not_recorded: "Your answer did not reach us. Choose again.",
	unknown:
		"Your answer may already be saved. We did not hear back from the server. Check again to find out; it will not be saved twice.",
	unavailable: "This link no longer works. Ask the person who invited you for a new link.",
};

function Shell({ children }: { children: ReactNode }) {
	return (
		<main className="flex min-h-dvh justify-center bg-frame sm:px-4 sm:py-10">
			<div className="w-full max-w-[440px] self-start overflow-hidden bg-surface sm:rounded-card sm:shadow-card">
				{children}
			</div>
		</main>
	);
}

function Row({ icon, label, children }: { icon: typeof Calendar03Icon; label: string; children: ReactNode }) {
	return (
		<div className="flex items-start gap-3 border-t border-line py-3 first:border-t-0">
			<dt className="flex-none pt-0.5 text-text-3">
				<Icon icon={icon} size={18} />
				<span className="sr-only">{label}</span>
			</dt>
			<dd className="min-w-0 flex-1 text-md text-ink">{children}</dd>
		</div>
	);
}

function Notice({
	icon,
	title,
	level: Heading = "h2",
	onward = false,
	children,
}: {
	icon: typeof Alert02Icon;
	title: string;
	level?: "h1" | "h2";
	onward?: boolean;
	children: ReactNode;
}) {
	return (
		<div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
			<span className="grid size-12 place-items-center rounded-full bg-amber-100 text-amber-600">
				<Icon icon={icon} size={22} />
			</span>
			<Heading className="font-semibold text-ink">{title}</Heading>
			<p className="max-w-[320px] text-md text-text-2">{children}</p>
			{onward ? (
				<Button asChild variant="secondary" className="mt-4">
					<Link href="/" prefetch={false}>
						Go to Everyfield
					</Link>
				</Button>
			) : null}
		</div>
	);
}
