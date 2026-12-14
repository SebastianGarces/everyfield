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
import { meetingCalendar } from "./calendar.ts";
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

	const reply = shown.state === "answered" && shown.rsvp !== "pending" ? shown.rsvp : null;
	return (
		<Shell>
			{reply ? (
				<Receipt answer={reply} name={name} meeting={m}>
					<p className="text-sm text-text-3">
						{pending
							? "Saving…"
							: asked
								? "Not confirmed yet."
								: "This link is now closed. To change your answer, contact the person who invited you."}
					</p>
					{!pending && !asked && saved.state === "answered" && saved.rsvp === "confirmed" ? (
						<Button className="mt-4 w-full" icon={Calendar03Icon} onClick={() => downloadCalendar(m)}>
							Add to calendar
						</Button>
					) : null}
				</Receipt>
			) : (
				<>
					<Hero>{shown.state === "closed" ? m.displayTitle : `You're invited to ${m.displayTitle}`}</Hero>
					<div className="px-[18px] pt-[18px] pb-3">
						<Details meeting={m} />
						{shown.state === "closed" ? (
							<Notice icon={Alert02Icon} title="This meeting is closed">
								It was cancelled or has already happened, so it takes no more answers. Contact the person who invited
								you with any questions.
							</Notice>
						) : shown.state === "expired" ? (
							<Notice icon={Alert02Icon} title="This link has expired">
								A link works for 7 days after it is sent, or until the meeting starts if that is later. Ask the person
								who invited you for a new one.
							</Notice>
						) : shown.state === "answered" && shown.rsvp === "pending" ? (
							<Notice icon={Alert02Icon} title="This link is closed">
								Your invitation changed after this link was sent. Ask the person who invited you for a new one.
							</Notice>
						) : (
							<Choices onAnswer={answer}>Hi {name}, will you come?</Choices>
						)}
					</div>
				</>
			)}
			<div className="px-[18px] pb-5">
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
			{answer ? (
				<Receipt answer={answer}>
					<p className="text-sm text-text-3">This is a preview, so nothing was saved.</p>
					<Button className="mt-4" size="sm" onClick={() => setAnswer(null)}>
						Show the question again
					</Button>
				</Receipt>
			) : (
				<>
					<Hero>{"You're invited to the meeting"}</Hero>
					<div className="px-[18px] pt-[18px] pb-3">
						<Details />
						<Choices onAnswer={setAnswer}>Hi, will you come?</Choices>
					</div>
				</>
			)}
			<Alert tone="warning" title="Invitation preview">
				This is how a guest&apos;s RSVP page looks. Each guest gets their own link with the meeting&apos;s details.
				Nothing you choose here is saved.
			</Alert>
		</Shell>
	);
}

function downloadCalendar(meeting: Open["meeting"]) {
	const link = document.createElement("a");
	link.download = "meeting.ics";
	link.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(meetingCalendar(meeting));
	link.click();
}

function Hero({ children }: { children: ReactNode }) {
	return (
		<header className="bg-ink-fixed px-[22px] pt-[66px] pb-[26px] text-cream">
			<LogoMark className="inline-block size-[34px] align-baseline text-green-500" />
			<h1 className="mt-[18px] font-display text-[24px] leading-[1.15] tracking-[-0.02em]">{children}</h1>
		</header>
	);
}

function Choices({ children, onAnswer }: { children: ReactNode; onAnswer: (answer: Answer) => void }) {
	return (
		<>
			<p className="mt-4 font-semibold">{children}</p>
			<div className="mt-3 flex flex-col gap-2">
				<Button variant="primary" onClick={() => onAnswer("confirmed")}>
					Yes, I&apos;ll come
				</Button>
				<Button className="w-[calc(50%-4px)] min-w-fit self-end" onClick={() => onAnswer("declined")}>
					Can&apos;t make it
				</Button>
			</div>
		</>
	);
}

function Receipt({
	answer,
	name,
	meeting,
	children,
}: {
	answer: Answer;
	name?: string;
	meeting?: Open["meeting"];
	children: ReactNode;
}) {
	const confirmed = answer === "confirmed";
	return (
		<section className="bg-frame px-[18px] pt-[58px] pb-[18px]" aria-live="polite">
			<LogoMark className="size-[30px] text-green-600" />
			<div className="mt-[22px] mb-1.5 text-center">
				<span className="mx-auto grid size-[52px] place-items-center rounded-full bg-green-500 text-ink-fixed">
					<Icon icon={Tick02Icon} size={24} />
				</span>
				<h1 className="mt-2.5 font-display text-[24px] tracking-[-0.02em]">
					{confirmed ? "See you there" : "Thanks for letting us know"}
					{name ? `, ${name}` : ""}
				</h1>
				<p className="text-sm text-text-3">
					{meeting ? `${meeting.displayTitle} · ${meetingWhenText(meeting)}` : "The meeting's date and time"}
				</p>
			</div>
			<Details meeting={meeting} hideTime />
			<div className="mt-4 text-center">
				<p className="mb-2 font-semibold">
					{confirmed ? "Your answer: Yes, I'll come" : "Your answer: I can't make it"}
				</p>
				{children}
			</div>
		</section>
	);
}

function Details({ meeting, hideTime = false }: { meeting?: Open["meeting"]; hideTime?: boolean }) {
	const [date, time] = meeting ? meetingWhenText(meeting).split(" · ") : ["The meeting's date and time"];
	const venue = meeting?.venue;
	return (
		<dl>
			{hideTime ? null : (
				<Row icon={Calendar03Icon} label="When" value={time}>
					{date}
				</Row>
			)}
			<Row
				icon={Location01Icon}
				label="Where"
				value={
					venue?.address ? (
						<a
							href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.address)}`}
							target="_blank"
							rel="noreferrer noopener"
							className="block text-blue-600 underline underline-offset-2 hover:text-blue-700"
						>
							{venue.address}
							<span className="sr-only"> (opens a map in a new tab)</span>
						</a>
					) : null
				}
			>
				{venue ? venue.name : meeting ? "The place will follow" : "The meeting's place"}
			</Row>
		</dl>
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
		<main className="flex min-h-dvh justify-center bg-frame">
			<div className="w-full max-w-[306px] self-start wrap-anywhere">{children}</div>
		</main>
	);
}

function Row({
	icon,
	label,
	children,
	value,
}: {
	icon: typeof Calendar03Icon;
	label: string;
	children: ReactNode;
	value: ReactNode;
}) {
	return (
		<div className="border-t border-line py-2.5 first:border-t-0">
			<dt className="sr-only">{label}</dt>
			<dd className="flex items-center justify-between gap-3">
				<span className="flex items-center gap-2 text-text-2">
					<Icon icon={icon} size={18} className="shrink-0" />
					{children}
				</span>
				{value ? <span className="text-right text-sm">{value}</span> : null}
			</dd>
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
