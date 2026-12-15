"use client";

import { dayText, lost } from "@everyfield/contracts/common";
import { ArrowLeft01Icon, ArrowRight01Icon, Edit02Icon, LockKeyIcon } from "@hugeicons/core-free-icons";
import {
	CARE_AREAS,
	careLevel,
	NOTE_MAX,
	type CareAnswers,
	type CareArea,
	type CareError,
	type CareLevel,
	type CarePage,
	type CareWeek,
	type CareWriteResult,
} from "@everyfield/contracts/intelligence";
import {
	Alert,
	Button,
	CalloutLabel,
	CalloutText,
	Card,
	CardDescription,
	CardHeader,
	CardHeading,
	CardTitle,
	Field,
	IconButton,
	InlineAlert,
	Textarea,
} from "@everyfield/ui/controls";
import { cn, Icon, prefersReducedMotion } from "@everyfield/ui/foundations";
import { RadioGroup } from "radix-ui";
import { startTransition, useActionState, useOptimistic, useRef, useState, useTransition } from "react";
import { correctCheckIn, saveCheckIn } from "./actions.ts";
import { readCheckInHistory } from "./fetch.ts";
import {
	AREA,
	complete,
	draftOf,
	historyOf,
	LEVEL_LABEL,
	missingAreas,
	refusalText,
	savedAt,
	savedTime,
	submitLabel,
	supportNote,
	thisWeekOf,
	weekNote,
	withAnswer,
	withResult,
	type Draft,
	type Outcome,
} from "./model.ts";
import { CheckInHeader } from "./Header.tsx";
import { READ_FAILED } from "../../components/read-failed.ts";
import type { ReadFailure } from "../../components/get-reads.ts";

type FormDraft = Draft & { origin: object };
type Failure = { error: CareError | null; failed?: true };
type Notice = {
	origin: object | null;
	status: { text: string; draft: FormDraft } | null;
	failure: Failure | null;
	incomplete: boolean;
};
type Intent =
	| { kind: "save"; draft: FormDraft; answers: CareAnswers; week: CareWeek; correcting: boolean; revision: string }
	| { kind: "incomplete"; origin: object }
	| { kind: "failed"; origin: object; failure: Failure };

const QUIET: Notice = { origin: null, status: null, failure: null, incomplete: false };
const formOf = (week: CareWeek): FormDraft => ({ ...draftOf(week), origin: {} });
const failureOf = <T,>(result: Outcome<T> | ReadFailure): Failure =>
	result.status === "failed"
		? { error: null, failed: true }
		: { error: result.status === "refused" ? result.error : null };
const savedText = (result: CareWriteResult, correcting: boolean) =>
	result.outcome === "unchanged"
		? "Nothing changed, so nothing new was saved."
		: correcting
			? "Correction saved. Your earlier answer stays in your history."
			: "Check-in saved.";

export function CheckInScreen({ initial, name }: { initial: CarePage; name: string }) {
	const [strip, setStrip] = useState(initial);
	const [older, setOlder] = useState<CarePage | null>(null);
	const [target, setTarget] = useState<CareWeek | null>(null);
	const [draft, setDraft] = useState<FormDraft>(() => formOf(thisWeekOf(initial)));
	const [pages, showAnswer] = useOptimistic(
		{ strip, older },
		(p, a: { week: CareWeek; answers: CareAnswers; note: string; at: string }) => ({
			strip: withAnswer(p.strip, a.week, a.answers, a.note, a.at),
			older: p.older ? withAnswer(p.older, a.week, a.answers, a.note, a.at) : null,
		}),
	);
	const [paging, startPaging] = useTransition();
	const sent = useRef<{ payload: string; key: string } | null>(null);
	const formRef = useRef<HTMLHeadingElement>(null);
	const cardRef = useRef<HTMLDivElement>(null);

	const [notice, act, pending] = useActionState(async (prev: Notice, intent: Intent): Promise<Notice> => {
		if (intent.kind === "incomplete")
			return {
				...prev,
				origin: intent.origin,
				failure: prev.origin === intent.origin ? prev.failure : null,
				incomplete: true,
			};
		if (intent.kind === "failed")
			return {
				...prev,
				origin: intent.origin,
				failure: intent.failure,
				incomplete: prev.origin === intent.origin && prev.incomplete,
			};
		const { draft: sentDraft, answers, week, correcting, revision } = intent;
		showAnswer({ week, answers, note: sentDraft.note, at: new Date().toISOString() });
		const payload = JSON.stringify({ id: week.id, revision, answers, note: sentDraft.note });
		if (sent.current?.payload !== payload) sent.current = { payload, key: crypto.randomUUID() };
		const key = sent.current.key;
		let result: Outcome<CareWriteResult>;
		try {
			result = correcting
				? await correctCheckIn(key, revision, week.id, answers, sentDraft.note)
				: await saveCheckIn(key, revision, answers, sentDraft.note);
		} catch {
			result = lost;
		}
		if (result.status !== "ok")
			return { origin: sentDraft.origin, status: null, failure: failureOf(result), incomplete: false };
		sent.current = null;
		const confirmed = result.value;
		const next = formOf(confirmed.week);
		setStrip((s) => withResult(s, confirmed));
		setOlder((o) => (o ? withResult(o, confirmed) : o));
		setDraft(next);
		if (correcting) setTarget(confirmed.week);
		return {
			origin: next.origin,
			status: { text: savedText(confirmed, correcting), draft: next },
			failure: null,
			incomplete: false,
		};
	}, QUIET);

	const thisWeek = thisWeekOf(pages.strip);
	const support = supportNote(pages.strip.weeks);
	const shown = pages.older ?? pages.strip;
	const editing = target ?? thisWeek;
	const correcting = target !== null;
	const current = notice.origin === draft.origin;
	const failure = !pending && current ? notice.failure : null;
	const incomplete = !pending && current && notice.incomplete;
	const status = pending ? "Saving…" : notice.status?.draft === draft ? notice.status.text : null;

	const choose = (week: CareWeek | null) => {
		setTarget(week && week.ordinal !== thisWeek.ordinal ? week : null);
		setDraft(formOf(week ?? thisWeek));
		formRef.current?.focus({ preventScroll: true });
		cardRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? "instant" : "smooth", block: "start" });
	};
	const answer = (area: CareArea, level: CareLevel) =>
		setDraft((d) => ({ ...d, answers: { ...d.answers, [area]: level } }));
	const write = (note: string) => setDraft((d) => ({ ...d, note }));

	const submit = () => {
		if (pending) return;
		startTransition(() =>
			complete(draft)
				? act({
						kind: "save",
						draft,
						answers: draft.answers,
						week: editing,
						correcting,
						revision: strip.revision,
					})
				: act({ kind: "incomplete", origin: draft.origin }),
		);
	};

	const load = (page: number) => {
		const origin = draft.origin;
		startPaging(async () => {
			const result = await readCheckInHistory(page).catch((): Outcome<CarePage> | ReadFailure => lost);
			if (result.status !== "ok") {
				startTransition(() => act({ kind: "failed", origin, failure: failureOf(result) }));
				return;
			}
			if (page === 1) {
				setStrip(result.value);
				setOlder(null);
			} else {
				setOlder(result.value);
				setStrip((s) => ({ ...s, revision: result.value.revision }));
			}
		});
	};

	const missing = incomplete ? missingAreas(draft) : [];
	const conflict = failure?.error?.code === "revision_conflict";
	const saved = savedTime(editing);
	const history = historyOf(editing, shown.zone);

	return (
		<>
			<CheckInHeader
				name={name}
				subtitle={`A short check-in for you, not for the church. Week of ${dayText(thisWeek.startsOn, { weekday: "long", month: "long", year: "never" })}.`}
			/>
			<div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] items-start gap-5 max-app-md:grid-cols-1">
				<Card ref={cardRef} className="scroll-mt-28 scroll-mb-6">
					{correcting ? (
						<div className="mb-3 flex items-center gap-3 rounded-md bg-amber-50 px-5 py-[18px] text-sm text-text shadow-[inset_0_0_0_1px_var(--ef-amber-100)] max-app-sm:flex-wrap">
							<Icon icon={Edit02Icon} size={16} className="flex-none text-amber-600" />
							<span className="flex-1 max-app-sm:basis-3/4">
								Correcting the week of <b className="font-semibold">{dayText(editing.startsOn, { year: "never" })}</b>.
								Your earlier answers stay in your history.
							</span>
							<Button variant="ghost" size="sm" onClick={() => choose(null)}>
								Back to this week
							</Button>
						</div>
					) : null}
					<CardHeader>
						{/* Reserve the saved timestamp column before the first save. */}
						<CardHeading className="sm:max-w-[79%]">
							<CardTitle ref={formRef} tabIndex={-1} className="text-text outline-none">
								{correcting ? `Week of ${dayText(editing.startsOn, { year: "never" })}` : "This week"}
							</CardTitle>
							<CardDescription>Pick the word that fits. There is no score.</CardDescription>
						</CardHeading>
						{saved ? <span className="flex-none text-sm text-text-3">Saved {savedAt(saved, shown.zone)}</span> : null}
					</CardHeader>
					<div>
						{CARE_AREAS.map((area, i) => (
							<Question
								key={area}
								area={area}
								first={i === 0}
								value={draft.answers[area]}
								missing={missing.includes(area)}
								onChange={(level) => answer(area, level)}
							/>
						))}
					</div>
					<Field
						label="A note for yourself"
						optional
						className="mt-3"
						hint={
							<span className="flex flex-wrap justify-between gap-x-2">
								<span>Up to {NOTE_MAX.toLocaleString("en-US")} characters.</span>
								<span>
									{draft.note.length.toLocaleString("en-US")} / {NOTE_MAX.toLocaleString("en-US")}
								</span>
							</span>
						}
					>
						<Textarea
							value={draft.note}
							maxLength={NOTE_MAX}
							placeholder="What is on your mind this week?"
							className="min-h-[90px]"
							onChange={(e) => write(e.target.value)}
						/>
					</Field>
					<InlineAlert className="mt-3">
						{missing.length ? `Choose an answer for ${missing.map((a) => AREA[a].title).join(", ")}.` : null}
					</InlineAlert>
					{failure ? (
						<Alert
							role="alert"
							className="mt-4"
							actions={
								conflict ? (
									<Button size="sm" variant="secondary" loading={paging} onClick={() => load(1)}>
										Load the latest
									</Button>
								) : null
							}
						>
							{failure.error
								? correcting
									? "Your correction was not saved. "
									: "Your check-in was not saved. "
								: null}
							{failure.failed ? READ_FAILED : refusalText(failure.error)}
						</Alert>
					) : null}
					<div className="mt-4 flex items-center justify-between gap-3 max-app-sm:flex-col-reverse max-app-sm:items-stretch">
						<span className="min-w-0 flex-1 text-sm text-text-3">
							{correcting
								? "A correction becomes the current answer. The earlier one stays in this week's history."
								: "You can change this week until Sunday. After that, a correction keeps the earlier answer."}
						</span>
						<Button variant="primary" loading={pending} onClick={submit}>
							{submitLabel(editing, correcting)}
						</Button>
					</div>
					<p role="status" className="mt-2 text-right text-sm text-text-3 empty:sr-only">
						{status}
					</p>
					{history.length ? (
						<section aria-labelledby="care-history" className="mt-2 border-t border-line pt-4">
							<h3 id="care-history" className="text-sm font-semibold text-ink">
								This week’s history
							</h3>
							<ol className="mt-2 flex flex-col gap-3">
								{history.map((entry) => (
									<li key={entry.revision} className="text-sm">
										<div>
											<span className="font-medium text-ink">{entry.title}</span>
											<span className="text-text-3">
												{" "}
												· {entry.who}, {entry.when}
											</span>
										</div>
										{entry.changes.length ? (
											<ul className="mt-0.5 text-text-2">
												{entry.changes.map((change) => (
													<li key={change}>{change}</li>
												))}
											</ul>
										) : null}
									</li>
								))}
							</ol>
						</section>
					) : null}
				</Card>
				<div className="flex flex-col gap-5">
					<Card variant="callout" tone="violet">
						<CalloutLabel tone="violet" icon={LockKeyIcon}>
							Private to you
						</CalloutLabel>
						<CalloutText>
							Only you can read your check-ins. They are never shown to your team, other Admins, your network or sending
							church, and never sent to Evry. They do not affect Plant Intelligence or any score. Evry is off while this
							page is open.
						</CalloutText>
					</Card>
					<Card>
						<CardHeader>
							<CardHeading>
								<CardTitle size="sm">{older ? `Earlier weeks, page ${older.page}` : "Your last 12 weeks"}</CardTitle>
								<CardDescription>Select the pencil to correct a past week</CardDescription>
							</CardHeading>
						</CardHeader>
						<Strip page={shown} editing={editing.ordinal} onCorrect={choose} />
						<Legend />
						{shown.pageCount > 1 ? (
							<div className="mt-2 flex flex-wrap items-center justify-between gap-3">
								<Button
									size="sm"
									variant="ghost"
									icon={ArrowLeft01Icon}
									disabled={shown.page >= shown.pageCount || paging}
									onClick={() => load(shown.page + 1)}
								>
									Older weeks
								</Button>
								<span className="text-xs whitespace-nowrap text-text-3 max-app-sm:sr-only">
									Page {shown.page} of {shown.pageCount}
								</span>
								<Button
									size="sm"
									variant="ghost"
									disabled={shown.page === 1 || paging}
									onClick={() => (shown.page === 2 ? setOlder(null) : load(shown.page - 1))}
								>
									Newer weeks
									<Icon icon={ArrowRight01Icon} size={16} />
								</Button>
							</div>
						) : null}
					</Card>
					{support ? (
						<Card as="section" aria-labelledby="support-heading" data-support={support.current ? "current" : "earlier"}>
							<CardHeading>
								<CardTitle id="support-heading" size="sm">
									{support.title}
								</CardTitle>
								<CardDescription className="leading-(--text-sm--line-height)">{support.body}</CardDescription>
							</CardHeading>
						</Card>
					) : null}
				</div>
			</div>
		</>
	);
}

function Question({
	area,
	first,
	value,
	missing,
	onChange,
}: {
	area: CareArea;
	first: boolean;
	value: CareLevel | undefined;
	missing: boolean;
	onChange: (level: CareLevel) => void;
}) {
	const { title, question } = AREA[area];
	return (
		<div
			className={cn(
				"grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-[18px] max-app-sm:grid-cols-1 max-app-sm:gap-3",
				!first && "border-t border-line",
			)}
		>
			<div>
				<div id={`care-${area}`} className="text-[16px] font-semibold text-ink">
					{title}
				</div>
				<div className="mt-[3px] text-sm text-text-2">{question}</div>
			</div>
			<RadioGroup.Root
				aria-labelledby={`care-${area}`}
				aria-invalid={missing || undefined}
				orientation="horizontal"
				value={value ?? ""}
				onValueChange={(v) => onChange(v as CareLevel)}
				className={cn("flex gap-1.5", missing && "rounded-md shadow-[0_0_0_2px_var(--ef-magenta-500)]")}
			>
				{careLevel.options.map((level) => (
					<RadioGroup.Item
						key={level}
						value={level}
						className="inline-flex h-10 flex-1 items-center justify-center gap-[7px] rounded-md bg-surface-2 px-3.5 text-[14px] font-medium text-ink-2 transition-[background-color,box-shadow] duration-150 hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ef-focus)] data-[state=checked]:bg-surface-raised data-[state=checked]:text-ink data-[state=checked]:underline data-[state=checked]:underline-offset-4 data-[state=checked]:shadow-[inset_0_0_0_1.5px_var(--ef-line-2),var(--ef-shadow-raised)] max-app-sm:px-2"
					>
						<Dot level={level} className="size-[9px] flex-none rounded-full" />
						{LEVEL_LABEL[level]}
					</RadioGroup.Item>
				))}
			</RadioGroup.Root>
		</div>
	);
}

const DOT: Record<CareLevel | "none", string> = {
	steady: "bg-green-500",
	strained: "bg-amber-500",
	struggling: "bg-magenta-500",
	none: "bg-transparent shadow-[inset_0_0_0_1px_var(--ef-line-2)]",
};
function Dot({ level, className, title }: { level: CareLevel | "none"; className: string; title?: string }) {
	return <span aria-hidden={title ? undefined : true} title={title} className={cn(DOT[level], className)} />;
}

function Strip({ page, editing, onCorrect }: { page: CarePage; editing: number; onCorrect: (week: CareWeek) => void }) {
	return (
		<div className="@container">
			<div className="-mx-2.5 -my-1.5 @max-md:-mx-0.5">
				<table
					aria-label="Your answers by week, newest first"
					className="w-full table-fixed border-separate border-spacing-x-2.5 border-spacing-y-1.5 text-sm @max-md:table-auto @max-md:border-spacing-x-0.5"
				>
					<thead>
						<tr>
							<th scope="col" className="w-[110px] text-left text-xs font-semibold text-text-3 @max-md:w-20">
								Week of
							</th>
							{CARE_AREAS.map((a) => (
								<th key={a} scope="col" className="text-left text-xs font-semibold text-text-3">
									{AREA[a].short}
								</th>
							))}
							<th scope="col" className="w-7">
								<span className="sr-only">Correct</span>
							</th>
						</tr>
					</thead>
					<tbody>
						{page.weeks.map((week) => {
							const note = weekNote(week, page.zone);
							return (
								<tr key={week.ordinal} aria-current={week.ordinal === editing ? "true" : undefined}>
									<th scope="row" className="text-left align-middle font-medium text-ink">
										{dayText(week.startsOn, { year: "never" })}
										{note ? (
											<small
												className={cn(
													"block text-[11.5px] font-normal",
													note.tone === "amber" ? "text-amber-600" : "text-text-3",
												)}
											>
												{note.text}
											</small>
										) : null}
									</th>
									{CARE_AREAS.map((a) => {
										const level = week.answer?.answers[a];
										return (
											<td key={a} className="align-middle">
												<Dot
													level={level ?? "none"}
													className="block h-2.5 w-full rounded-pill"
													title={`${AREA[a].title}: ${level ? LEVEL_LABEL[level] : "No answer"}`}
												/>
											</td>
										);
									})}
									<td className="align-middle">
										{week.answer && week.id ? (
											<IconButton
												icon={Edit02Icon}
												size="sm"
												label={`Correct the week of ${dayText(week.startsOn, { year: "never" })}`}
												title="Correct this week"
												onClick={() => onCorrect(week)}
												className="size-7 text-text-3 shadow-none hover:text-ink"
											/>
										) : null}
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</div>
	);
}

function Legend() {
	return (
		<div className="mt-4 flex flex-wrap gap-4 text-xs text-text-3">
			{(["steady", "strained", "struggling", "none"] as const).map((level) => (
				<span key={level} className="inline-flex items-center gap-2">
					<Dot level={level} className="block h-2.5 w-4 rounded-pill" />
					{level === "none" ? "Skipped" : LEVEL_LABEL[level]}
				</span>
			))}
		</div>
	);
}
