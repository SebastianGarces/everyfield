"use client";

import { useChurchZone } from "../../components/church-zone.ts";
import {
	ArrowDown01Icon,
	Bug01Icon,
	Comment01Icon,
	HelpCircleIcon,
	Idea01Icon,
	InformationCircleIcon,
	SentIcon,
} from "@hugeicons/core-free-icons";
import type { FeedbackCategory, SubmittedFeedback } from "@everyfield/contracts/feedback";
import {
	Button,
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	InlineAlert,
	Textarea,
} from "@everyfield/ui/controls";
import { cn, EvryBot, Icon, type IconSvgElement } from "@everyfield/ui/foundations";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useId, useState, useTransition, type ReactNode } from "react";
import { createRead, useRead } from "../../components/read.tsx";
import { sendFeedback, type DialogContext, type Run } from "./actions.ts";
import { loadSendContext } from "./fetch.ts";
import { CATEGORIES, counter, pageDetails, PROMPT, type PageDetails } from "./model.ts";
import { churchTime, lost } from "@everyfield/contracts/common";

const ICON: Record<FeedbackCategory, IconSvgElement> = {
	bug: Bug01Icon,
	suggestion: Idea01Icon,
	question: HelpCircleIcon,
	other: Comment01Icon,
};

type Failure =
	| Exclude<Run<unknown>, { status: "ok" } | { status: "refused" }>["status"]
	| Extract<Run<unknown>, { status: "refused" }>["code"];

const FAILURE: Record<Failure, string> = {
	lost: "We could not confirm it was sent. Send again: it is saved only once.",
	signed_out: "You are signed out. Sign in again to send your feedback.",
	email_unconfirmed: "Confirm your email address first: open the link we sent you, then send your feedback.",
	access_denied: "This account cannot send feedback. Email hello@everyfield.app and we will look into it.",
	invalid_input: "Part of this message could not be saved. Check what you wrote and send again.",
	unavailable: "We could not save your feedback just now. Send again, or email hello@everyfield.app.",
};

export function FeedbackDialog({
	open,
	onOpenChange,
	name,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	name: string;
}) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			{open ? <FeedbackPanel name={name} onClose={() => onOpenChange(false)} /> : null}
		</Dialog>
	);
}

const readPageDetails = (): PageDetails =>
	pageDetails({
		heading: document.querySelector("#main h1")?.textContent?.trim() || null,
		theme: document.querySelector("[data-product-root]")?.getAttribute("data-theme") ?? null,
		pathname: window.location.pathname,
		userAgent: navigator.userAgent,
		width: window.innerWidth,
		height: window.innerHeight,
		openedAt: new Date(),
	});

const sendContexts = createRead(() => loadSendContext(), {
	failed: () => lost,
});

function FeedbackPanel({ name, onClose }: { name: string; onClose: () => void }) {
	const [details] = useState<PageDetails>(readPageDetails);
	const [category, setCategory] = useState<FeedbackCategory | null>(null);
	const [sent, setSent] = useState<SubmittedFeedback | null>(null);
	const loaded = useRead(sendContexts).value;
	const context = loaded?.status === "ok" ? loaded.value : null;
	const blocked: Failure | null =
		loaded?.status === "refused" ? loaded.code : loaded?.status === "signed_out" ? "signed_out" : null;
	const page = details.page ?? "this page";
	const first = name.split(/\s+/)[0] || name;

	if (sent)
		return (
			<DialogContent style={{ maxWidth: 620 }} aria-describedby={undefined}>
				<div className="flex flex-col items-center gap-2.5 px-[30px] pt-[34px] pb-[30px] text-center">
					<EvryBot size="xl" mood="happy" />
					<DialogTitleText>Thank you, {first}</DialogTitleText>
					<p className="m-0 max-w-[380px] text-md text-text-2">
						Your feedback is saved, together with the details from <b className="font-semibold text-ink">{page}</b>.
						Only the Everyfield team sees it, not your church. If we have a question, we reply to {sent.replyTo}.
					</p>
					<p className="m-0 text-sm text-text-2">
						Reference <span className="font-mono text-ink">{sent.reference}</span>
					</p>
					<div className="mt-3 flex gap-2">
						<Button variant="secondary" onClick={() => setSent(null)}>
							Send more
						</Button>
						<Button variant="primary" onClick={onClose}>
							Done
						</Button>
					</div>
				</div>
			</DialogContent>
		);

	return (
		<FeedbackForm
			details={details}
			context={context}
			blocked={blocked}
			category={category}
			onCategory={setCategory}
			onSent={setSent}
			onClose={onClose}
		/>
	);
}

function FeedbackForm({
	details,
	context,
	blocked,
	category,
	onCategory,
	onSent,
	onClose,
}: {
	details: PageDetails;
	context: DialogContext | null;
	blocked: Failure | null;
	category: FeedbackCategory | null;
	onCategory: (category: FeedbackCategory) => void;
	onSent: (sent: SubmittedFeedback) => void;
	onClose: () => void;
}) {
	const zone = useChurchZone();
	const [text, setText] = useState("");
	const [requestKey, setRequestKey] = useState(() => crypto.randomUUID());
	const [failure, setFailure] = useState<Failure | "no_type" | null>(null);
	const [pending, start] = useTransition();
	const count = counter(text);
	const ids = { count: useId(), type: useId() };

	function edit(change: () => void) {
		change();
		if (failure === "lost") setRequestKey(crypto.randomUUID());
		setFailure(null);
	}

	function send() {
		if (count.problem || blocked || pending) return;
		if (!category) return setFailure("no_type");
		setFailure(null);
		start(async () => {
			const r = await sendFeedback({
				requestKey,
				category,
				description: text,
				page: details.page,
				address: details.address,
				browser: details.browser,
				screenWidth: details.screenWidth,
				screenHeight: details.screenHeight,
				theme: details.theme,
			}).catch(() => lost);
			if (r.status === "ok") return onSent(r.value);
			const next = r.status === "refused" ? r.code : r.status;
			if (next === "unavailable") setRequestKey(crypto.randomUUID());
			setFailure(next);
		});
	}

	const page = details.page ?? "this page";
	const noType = failure === "no_type";
	const shown = noType ? blocked : (failure ?? blocked);

	const none = context ? "None" : "Unknown";
	const rows: [string, string | null, string?][] = [
		["Page", details.page],
		["Address", details.address],
		["Church", context?.church ?? null, none],
		["Your role", context?.role ?? null, none],
		["Browser", details.browser],
		["Screen", details.screenWidth && details.screenHeight ? `${details.screenWidth} × ${details.screenHeight}` : null],
		["Theme", details.theme === "dark" ? "Dark" : details.theme === "light" ? "Light" : null],
		["App version", context?.appVersion ?? null],
		["Time", churchTime(details.openedAt, zone)],
	];

	return (
		<DialogContent style={{ maxWidth: 620 }}>
			<DialogHeader
				title="Send feedback"
				description="Tell us what went wrong or what would help. The Everyfield team reads every message."
			/>
			<DialogBody className="flex flex-col gap-4 pb-1">
				<div className="flex flex-col gap-1.5">
					<div
						role="radiogroup"
						aria-label="Type"
						aria-invalid={noType || undefined}
						aria-describedby={noType ? `${ids.type}-problem` : undefined}
						className="grid grid-cols-4 gap-2"
					>
						{CATEGORIES.map((c) => (
							<label
								key={c.value}
								className={cn(
									"flex flex-col items-start gap-2 rounded-card px-3 pt-3 pb-[11px] text-sm font-medium transition-[background-color,box-shadow] duration-150 has-[:focus-visible]:shadow-[0_0_0_1.5px_var(--ef-ink),0_0_0_4px_color-mix(in_srgb,var(--ef-focus)_28%,transparent)]",
									category === c.value
										? "bg-surface-raised text-ink shadow-[inset_0_0_0_1.5px_var(--ef-ink),var(--ef-shadow-raised)]"
										: "bg-surface-2 text-ink-2 hover:bg-surface-raised hover:shadow-[inset_0_0_0_1px_var(--ef-line-2)]",
								)}
							>
								<input
									type="radio"
									name="feedback-type"
									value={c.value}
									checked={category === c.value}
									onChange={() => edit(() => onCategory(c.value))}
									className="sr-only"
								/>
								<Icon icon={ICON[c.value]} size={18} className={category === c.value ? "text-ink" : "text-text-2"} />
								{c.label}
							</label>
						))}
					</div>
					<InlineAlert id={`${ids.type}-problem`}>
						{noType ? "Choose a type: something broke, an idea, a question or other." : null}
					</InlineAlert>
				</div>
				<div className="flex flex-col gap-1.5">
					<label htmlFor={`${ids.count}-text`} className="text-sm font-medium text-ink-2">
						{category ? PROMPT[category] : "What would you like to tell us?"}
					</label>
					<Textarea
						id={`${ids.count}-text`}
						value={text}
						onChange={(e) => edit(() => setText(e.target.value))}
						placeholder="Describe it in your own words."
						className="min-h-[130px]"
						aria-describedby={`${ids.count}-hint ${ids.count}-count`}
						invalid={count.problem !== null && text.length > 0}
						autoFocus
					/>
					<div className="flex items-start justify-between gap-3 text-xs">
						<span id={`${ids.count}-hint`} className="text-text-3">
							Please do not include passwords or private details about people.
						</span>
						<span
							id={`${ids.count}-count`}
							aria-live="polite"
							className={cn(
								"flex-none tabular-nums",
								count.problem && text ? "font-medium text-magenta-600" : "text-text-3",
							)}
						>
							{count.problem && text ? `${count.problem} · ${count.text}` : count.text}
						</span>
					</div>
				</div>
				<details className="group rounded-card bg-surface-2 px-4 py-1">
					<summary className="flex list-none items-center gap-2.5 py-3 text-sm font-medium text-ink-2 [&::-webkit-details-marker]:hidden">
						<Icon icon={InformationCircleIcon} size={18} />
						<span>
							Sent with your feedback: <b className="font-semibold">{page}</b> and 8 more details
						</span>
						<Icon
							icon={ArrowDown01Icon}
							size={16}
							className="ml-auto text-text-3 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
						/>
					</summary>
					<dl className="mt-0 mb-3.5 grid grid-cols-[130px_minmax(0,1fr)] gap-x-3.5 gap-y-[7px] text-sm">
						{rows.map(([k, v, empty = "Unknown"]) => (
							<div key={k} className="contents">
								<dt className="text-text-2">{k}</dt>
								<dd className={cn("m-0 [overflow-wrap:anywhere]", v ? "text-ink" : "text-text-3")}>
									{k === "Address" && v ? <code className="text-[12.5px]">{v}</code> : (v ?? empty)}
								</dd>
							</div>
						))}
					</dl>
				</details>
				<InlineAlert>{shown ? FAILURE[shown] : null}</InlineAlert>
			</DialogBody>
			<DialogFooter>
				<span className="grow text-sm text-text-3">No screenshot is sent.</span>
				<Button variant="ghost" onClick={onClose}>
					Cancel
				</Button>
				<Button
					variant="primary"
					icon={SentIcon}
					onClick={send}
					disabled={count.problem !== null || blocked !== null}
					loading={pending}
				>
					Send
				</Button>
			</DialogFooter>
		</DialogContent>
	);
}

function DialogTitleText({ children }: { children: ReactNode }) {
	return (
		<DialogPrimitive.Title className="mt-2 font-title text-title-md leading-[1.2] tracking-[-0.02em] text-balance text-ink">
			{children}
		</DialogPrimitive.Title>
	);
}
