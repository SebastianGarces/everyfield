"use client";

import type { AppAssetPath } from "@everyfield/contracts/common";
import {
	Activity01Icon,
	Award01Icon,
	BookOpen01Icon,
	Briefcase01Icon,
	Calendar03Icon,
	Call02Icon,
	CheckListIcon,
	CheckmarkCircle02Icon,
	Clock01Icon,
	Edit02Icon,
	GitMergeIcon,
	Note01Icon,
	Location01Icon,
	File01Icon,
	Flag01Icon,
	File02Icon,
	Home01Icon,
	LayoutTemplateIcon,
	Link01Icon,
	Mail01Icon,
	MailSend01Icon,
	Notification01Icon,
	Key01Icon,
	Settings02Icon,
	Mortarboard01Icon,
	Tag01Icon,
	Task01Icon,
	UserGroupIcon,
	UserIcon,
	UserMultipleIcon,
} from "@hugeicons/core-free-icons";
import { Button, buttonVariants, IntentLink } from "@everyfield/ui/controls";
import { cn, Icon, type IconSvgElement } from "@everyfield/ui/foundations";
import { Avatar, StageChip, Tag } from "@everyfield/ui/display";
import { useState } from "react";
import { STAGE_KEY, STAGE_LABEL } from "../../people/model.ts";
import { useChurchZone } from "@/components/church-zone";
import type { SourceResult } from "./model.ts";
import { OwnPhoto } from "./OwnPhoto.tsx";
import { cardView, type Glyph, type RowView } from "./resultView.ts";
import { TemplatePreview } from "./TemplatePreview.tsx";
import { ShareCode } from "@/components/ShareCode";
import { signupCodeSourceRow } from "@everyfield/evry/labels";
import type { InvitationShare, SignupShare } from "../review/model.ts";

const isStage = (value: string): value is keyof typeof STAGE_KEY => value in STAGE_KEY;
const GLYPH: Record<Glyph, IconSvgElement> = {
	retired_person: UserIcon,
	person: UserIcon,
	people: UserMultipleIcon,
	household: Home01Icon,
	tag: Tag01Icon,
	skill: Award01Icon,
	activity: Clock01Icon,
	file: File01Icon,
	message: Mail01Icon,
	task: Task01Icon,
	tally: Task01Icon,
	history: Clock01Icon,
	follow_up: Call02Icon,
	contact: Call02Icon,
	account: UserIcon,
	record: Note01Icon,
	merge: GitMergeIcon,
	correction: Edit02Icon,
	article: BookOpen01Icon,
	notice: Notification01Icon,
	setting: Settings02Icon,
	digest: CheckListIcon,
	team: UserGroupIcon,
	role: Briefcase01Icon,
	training: Mortarboard01Icon,
	meeting: Calendar03Icon,
	responsibility: CheckListIcon,
	document: File02Icon,
	template: LayoutTemplateIcon,
	phase: Flag01Icon,
	criterion: CheckListIcon,
	signal: Activity01Icon,
	venue: Location01Icon,
	item: CheckListIcon,
	seat: UserIcon,
	invitation: MailSend01Icon,
	signup_code: Key01Icon,
	connection: Link01Icon,
	step: CheckmarkCircle02Icon,
	relationship: Link01Icon,
	stage: UserMultipleIcon,
	date: Calendar03Icon,
	milestone: CheckmarkCircle02Icon,
};

function Mark({ mark }: { mark: RowView["mark"] }) {
	if (!mark) return null;
	if (mark.kind === "status") return <Tag tone={mark.warn ? "amber" : undefined}>{mark.text}</Tag>;
	if (mark.kind === "match")
		return <Tag tone={mark.exact ? "amber" : undefined}>{mark.exact ? "Same email or phone" : "Similar name"}</Tag>;
	return isStage(mark.stage) ? <StageChip stage={STAGE_KEY[mark.stage]}>{STAGE_LABEL[mark.stage]}</StageChip> : null;
}

const FIRST_ROWS = 6;
const withLiveCodes = (result: SourceResult, codes: Readonly<Record<string, SignupShare>>): SourceResult =>
	result.operation === "associations.listCodes"
		? {
				...result,
				rows: result.rows.map((r) => {
					const live = codes[r.id];
					return live ? signupCodeSourceRow(live) : r;
				}),
			}
		: result;

export function ResultCard({
	operation,
	input,
	result,
	originalTotal,
	photos,
	shares,
	signupCodes,
}: {
	operation: string;
	input?: unknown;
	result: SourceResult;
	originalTotal: number | null;
	photos: Readonly<Record<string, AppAssetPath>>;
	shares: Readonly<Record<string, InvitationShare>>;
	signupCodes: Readonly<Record<string, SignupShare>>;
}) {
	const [all, setAll] = useState(false);
	const { title, summary, icon, lead, rows, facts, links, whole, showAll } = cardView(
		operation,
		withLiveCodes(result, signupCodes),
		originalTotal,
		input,
		useChurchZone(),
	);
	const shown = rows.length;
	const wrapName = operation === "launch.readWorkspace" || operation === "phases.readHistory";
	const rowClass = "flex min-h-11 items-center gap-3 rounded-md px-2 py-2 text-ink";

	return (
		<section
			aria-label={summary ? `${title}, ${summary}` : title}
			className="overflow-hidden rounded-card bg-surface-raised shadow-[inset_0_0_0_1px_var(--ef-line),var(--ef-shadow-raised)]"
		>
			<header className="flex items-center gap-2.5 border-b border-line px-4 py-3 text-sm font-semibold text-ink">
				<Icon icon={GLYPH[icon]} size={16} className="text-text-3" />
				<span className="flex-1">{title}</span>
				<span className="font-medium text-text-3 tabular-nums">{summary}</span>
			</header>
			{lead || shown ? (
				<ul className="flex flex-col px-2 py-1.5">
					{[...(lead ? [lead] : []), ...(all ? rows : rows.slice(0, FIRST_ROWS))].map((view) => {
						const body = (
							<>
								{view.avatar === "person" ? (
									<Avatar
										name={view.name}
										src={view.photoFor ? photos[view.photoFor] : undefined}
										size="sm"
										decorative
									/>
								) : null}
								{view.avatar && view.avatar !== "person" ? (
									<span
										aria-hidden="true"
										className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-text-3"
									>
										<Icon icon={GLYPH[view.avatar]} size={16} />
									</span>
								) : null}
								<span className="min-w-0 flex-1">
									<span
										className={cn(
											"block font-medium",
											operation === "meetings.listKit"
												? "text-pretty break-words"
												: view.signupCode || wrapName
													? "text-pretty"
													: "truncate",
										)}
									>
										{view.name}
									</span>
									{view.line ? (
										<span className="line-clamp-2 block text-xs break-words text-text-3">{view.line}</span>
									) : null}
								</span>
								<Mark mark={view.mark} />
							</>
						);
						const full = view.details?.length ? (
							<dl className="mx-2 mb-2 grid grid-cols-[minmax(3rem,max-content)_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-md bg-surface-2 px-3 py-2 text-sm">
								{view.details.map((d) => (
									<div key={d.label} className="contents">
										<dt className="max-w-32 text-text-2">{d.label}</dt>
										<dd className="min-w-0 break-words text-ink">{d.value}</dd>
									</div>
								))}
							</dl>
						) : null;
						const share = view.invitation
							? shares[view.invitation]
							: view.signupCode
								? signupCodes[view.signupCode]
								: undefined;
						return (
							<li key={view.key}>
								{view.href && view.download ? (
									<a
										href={view.href}
										data-focus-inset=""
										className={cn(rowClass, "transition-[background-color] hover:bg-hover")}
									>
										{body}
									</a>
								) : view.href && view.newTab ? (
									<a
										href={view.href}
										target="_blank"
										rel="noopener noreferrer"
										data-focus-inset=""
										className={cn(rowClass, "transition-[background-color] hover:bg-hover")}
									>
										{body}
									</a>
								) : view.href ? (
									<IntentLink
										href={view.href}
										data-focus-inset=""
										className={cn(rowClass, "transition-[background-color] hover:bg-hover")}
									>
										{body}
									</IntentLink>
								) : view.file ? (
									<a
										href={view.file}
										download
										data-focus-inset=""
										className={cn(rowClass, "transition-[background-color] hover:bg-hover")}
									>
										{body}
									</a>
								) : (
									<div className={rowClass}>{body}</div>
								)}
								{view.ownPhoto ? <OwnPhoto name={view.name} /> : null}
								{view.preview ? <TemplatePreview fill={view.preview} /> : null}
								{share ? <ShareCode className="mx-2 mb-2" code={share.code} link={share.link} /> : null}
								{view.people ? (
									<div className="mx-2 mb-2 flex flex-col gap-1 text-sm text-text-2">
										<ul className="flex flex-col gap-1" aria-label="Who joined with this code">
											{view.people.map((person, n) => (
												<li key={n} className="[overflow-wrap:anywhere] text-pretty">
													{person}
												</li>
											))}
										</ul>
										{view.peopleShown ? <p className="text-text-3">{view.peopleShown}</p> : null}
									</div>
								) : null}
								{full}
								{view.quote ? (
									<blockquote className="mx-2 mb-2 border-l-2 border-line-2 pl-3 text-sm whitespace-pre-line text-ink-2">
										{view.quote}
									</blockquote>
								) : null}
							</li>
						);
					})}
				</ul>
			) : null}
			{(shown > FIRST_ROWS && !all) || showAll ? (
				<div className="flex flex-wrap items-center gap-2 px-2 pb-2">
					{shown > FIRST_ROWS && !all ? (
						<Button size="sm" variant="ghost" onClick={() => setAll(true)}>
							{whole ? "Show all" : "Show these"} {shown}
						</Button>
					) : null}
					{showAll ? (
						<IntentLink href={showAll.href} className={buttonVariants({ variant: "secondary", size: "sm" })}>
							{showAll.label}
						</IntentLink>
					) : null}
				</div>
			) : null}
			{facts.length ? (
				<div
					className={cn(
						"flex flex-col gap-1 bg-surface-2 px-4 py-2.5 text-sm text-text-2",
						(lead || shown > 0) && "border-t border-line",
					)}
				>
					{facts.map((fact) => (
						<p key={fact}>{fact}</p>
					))}
					{links.length ? (
						<p className="flex flex-wrap gap-x-4 gap-y-1">
							{links.map((link) => (
								<IntentLink
									key={link.href}
									href={link.href}
									className="font-medium text-ink underline underline-offset-2"
								>
									{link.label}
								</IntentLink>
							))}
						</p>
					) : null}
				</div>
			) : null}
		</section>
	);
}
