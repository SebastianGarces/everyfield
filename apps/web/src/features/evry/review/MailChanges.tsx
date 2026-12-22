import { draftOutcome, DRAFT_APPROVAL } from "@everyfield/evry/labels";
import { counted, countWord } from "@everyfield/contracts/common";
import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { cn, Icon } from "@everyfield/ui/foundations";
import type { MailReport } from "@everyfield/contracts/communication";
import type { ReactNode } from "react";
import { useChurchZone } from "@/components/church-zone";
import {
	audienceText,
	LEFT_OUT_REASON,
	RECIPIENT_OUTCOME,
	reportTime,
	sendTimeFull,
	sendTimeOf,
	sendTimeShort,
	stoppedReason,
	zonedText,
	type Change,
	type Review,
} from "./model.ts";

const find = (review: Review, field: string): Change | undefined =>
	review.review.changes.find((c) => c.field === field);
const text = (value: unknown) => (typeof value === "string" ? value : "");

function Row({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="grid grid-cols-[minmax(88px,auto)_1fr] items-baseline gap-x-3">
			<dt className="text-text-2">{label}</dt>
			<dd className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">{children}</dd>
		</div>
	);
}
const Then = () => (
	<>
		<Icon icon={ArrowRight02Icon} size={16} className="text-text-3" />
		<span className="sr-only"> to </span>
	</>
);
const Old = ({ children }: { children: ReactNode }) => <span className="text-text-2 line-through">{children}</span>;
const New = ({ children }: { children: ReactNode }) => (
	<span className="font-medium break-words text-ink">{children}</span>
);

function Block({ label, children, muted }: { label: string; children: string; muted?: boolean }) {
	return (
		<div className="flex flex-col gap-1">
			<dt className="text-text-2">{label}</dt>
			<dd>
				<p
					className={cn(
						"rounded-md bg-surface-raised px-3 py-2 whitespace-pre-line shadow-[inset_0_0_0_1px_var(--ef-line)]",
						muted && "text-text-2",
					)}
				>
					{children}
				</p>
			</dd>
		</div>
	);
}

function People({ label, names }: { label: string; names: { name: string; note?: string }[] }) {
	return (
		<div className="flex flex-col gap-1">
			<dt className="text-text-2">
				{label} <span className="tabular-nums">({names.length})</span>
			</dt>
			<dd>
				{names.length ? (
					<ul className="flex flex-col gap-0.5">
						{names.map((p, n) => (
							<li key={`${p.name}:${n}`} className="flex flex-wrap items-baseline gap-x-2">
								<span className="font-medium text-ink">{p.name}</span>
								{p.note ? <span className="text-xs text-text-2">{p.note}</span> : null}
							</li>
						))}
					</ul>
				) : (
					<span className="text-text-3 italic">Nobody</span>
				)}
			</dd>
		</div>
	);
}

const leftOutNames = (rows: { name: string; reason: string }[]) =>
	rows.map((r) => ({ name: r.name, note: LEFT_OUT_REASON[r.reason] ?? r.reason }));

const SENDS = new Set([
	"communication.scheduleReviewed",
	"communication.sendReviewed",
	"communication.executeResend",
	"communication.retryProvenFailed",
]);
const CATEGORY: Record<string, string> = {
	meeting_invitation: "Meeting invitation",
	meeting_reminder: "Meeting reminder",
	follow_up: "Follow-up",
	announcement: "Announcement",
};
type Meeting = { title: string; at: string; zone: string };
const asMeeting = (value: unknown): Meeting | null =>
	value && typeof value === "object" && "title" in value ? (value as Meeting) : null;

function RemoveTemplate({ review }: { review: Review }) {
	const template = find(review, "template");
	const used = Number(find(review, "usedBy")?.after ?? 0);
	return (
		<dl className="flex flex-col gap-3 rounded-md bg-surface-2 px-3 py-2.5 text-sm">
			<Row label="Template">
				<New>{text(template?.before)}</New>
			</Row>
			<Row label="Change">
				<New>
					{template?.after === "deleted"
						? "Deleted. No email used it."
						: `Archived instead of deleted: hidden from the template list, and kept on the ${counted(used, "email", "emails")} that used it.`}
				</New>
			</Row>
		</dl>
	);
}

function TemplateChanges({ review }: { review: Review }) {
	if (review.operation === "communication.templates.archiveOrDelete") return <RemoveTemplate review={review} />;
	const name = find(review, "name");
	const subject = find(review, "subject");
	const body = find(review, "body");
	const kind = text(find(review, "category")?.after);
	const copyOf = text(find(review, "copyOf")?.after);
	const pair = (c: Change | undefined) =>
		c?.before != null && c.before !== c.after ? (
			<>
				<Old>{text(c.before)}</Old>
				<Then />
				<New>{text(c.after)}</New>
			</>
		) : (
			<New>{text(c?.after)}</New>
		);
	return (
		<dl className="flex flex-col gap-3 rounded-md bg-surface-2 px-3 py-2.5 text-sm">
			{copyOf ? (
				<Row label="Copy of">
					<New>{copyOf} (system)</New>
				</Row>
			) : null}
			<Row label="Name">{pair(name)}</Row>
			{kind ? (
				<Row label="Kind">
					<New>{CATEGORY[kind] ?? kind}</New>
				</Row>
			) : null}
			{subject ? <Row label="Subject">{pair(subject)}</Row> : null}
			{body?.before != null ? (
				<Block label="Body now" muted>
					{text(body.before)}
				</Block>
			) : null}
			{body ? <Block label={body.before != null ? "Body after" : "Body"}>{text(body.after)}</Block> : null}
		</dl>
	);
}

export function MailChanges({ review }: { review: Review }) {
	if (review.operation.startsWith("communication.templates.")) return <TemplateChanges review={review} />;
	if (review.operation === "communication.deleteDraft")
		return (
			<dl className="flex flex-col gap-3 rounded-md bg-surface-2 px-3 py-2.5 text-sm">
				<Row label="Draft">
					<New>{text(find(review, "draft")?.before)}</New>
				</Row>
				<Row label="Audience">
					<New>{audienceText(find(review, "audience")?.after) ?? "Not chosen"}</New>
				</Row>
			</dl>
		);
	const subject = text(find(review, "subject")?.after);
	const time = sendTimeOf(review, "after");
	const was = sendTimeOf(review, "before");
	const body = find(review, "body");
	const audience = find(review, "audience");
	const count = find(review, "recipientCount")?.after;
	const recipients = find(review, "recipients")?.after;
	const leftOut = find(review, "leftOut")?.after;
	const content = find(review, "content")?.after;
	const meeting = asMeeting(find(review, "meeting")?.after);
	const op = review.operation;
	return (
		<dl className="flex flex-col gap-3 rounded-md bg-surface-2 px-3 py-2.5 text-sm">
			<Row label="Subject">
				<New>{subject || "Untitled draft"}</New>
			</Row>
			{op === "communication.saveDraft" ? (
				<>
					<Row label="Audience">
						<New>{audienceText(audience?.after) ?? "Not chosen"}</New>
					</Row>
					<Block label="Body">{text(body?.after)}</Block>
				</>
			) : null}
			{meeting ? (
				<Row label="About">
					<New>
						{meeting.title}, {sendTimeShort(meeting)}
					</New>
				</Row>
			) : null}
			{SENDS.has(op) ? (
				<>
					<People
						label="Will get it"
						names={(Array.isArray(recipients) ? recipients : []).map((r: { name: string }) => ({ name: r.name }))}
					/>
					<People label="Left out" names={leftOutNames(Array.isArray(leftOut) ? leftOut : [])} />
					<Block label="What each person sees">{text(content)}</Block>
				</>
			) : null}
			{op === "communication.rescheduleReviewed" ||
			op === "communication.cancelScheduledReviewed" ||
			op === "communication.replaceScheduledReviewed" ? (
				<Row label="People">
					<New>
						{String(count ?? 0)} {countWord(Number(count), "person", "people")}
					</New>
				</Row>
			) : null}
			{op === "communication.replaceScheduledReviewed" && Array.isArray(leftOut) ? (
				<People label="Left out" names={leftOutNames(leftOut)} />
			) : null}
			{op === "communication.replaceScheduledReviewed" && audience ? (
				<Row label="Audience">
					<Old>{audienceText(audience.before)}</Old>
					<Then />
					<New>{audienceText(audience.after)}</New>
				</Row>
			) : null}
			{op === "communication.replaceScheduledReviewed" && body ? (
				<>
					<Block label="Body now" muted>
						{text(body.before)}
					</Block>
					<Block label={review.receipt?.report?.kind === "replace_stopped" ? "New body, not scheduled" : "Body after"}>
						{text(body.after)}
					</Block>
				</>
			) : null}
			{time ? (
				<Row label="Sends">
					{op === "communication.rescheduleReviewed" && was ? (
						<>
							<Old>{sendTimeFull(was)}</Old>
							<Then />
						</>
					) : null}
					<New>{sendTimeFull(time)}</New>
				</Row>
			) : null}
			{op === "communication.cancelScheduledReviewed" && was ? (
				<Row label="Was set for">
					<New>{sendTimeFull(was)}</New>
				</Row>
			) : null}
		</dl>
	);
}

export function mailConsequence(review: Review) {
	const draft = draftOutcome(review);
	if (draft) return draft.state === "awaiting_approval" ? DRAFT_APPROVAL : null;
	return MAIL_CONSEQUENCE[review.operation];
}
export const MAIL_CONSEQUENCE: Record<string, string> = {
	"communication.scheduleReviewed":
		"Everyfield keeps the email until this time, then hands it to the email service. Anyone who unsubscribes before then doesn't get it.",
	"communication.rescheduleReviewed":
		"Recipients and content stay the same. The new time shows only once it is confirmed for every recipient.",
	"communication.cancelScheduledReviewed": "It says Cancelled only once every recipient's send is confirmed cancelled.",
	"communication.replaceScheduledReviewed":
		"The old send is cancelled first. The new one is scheduled at the same time only after every cancel is confirmed. If any cancel is not confirmed or already sent, nothing new is scheduled.",
	"communication.sendReviewed":
		"It goes to the email service as soon as you approve, to exactly these people. Accepted is not delivered: Messages shows each delivery when the email service reports it.",
	"communication.executeResend":
		"A new copy goes to these people only. Open tracking isn't reliable: some people who read it show no open, and some opens are automatic.",
	"communication.retryProvenFailed":
		"A new copy goes only to these people, whose email the email service refused or bounced. Anyone still being checked is not sent again.",
	"communication.deleteDraft": "The draft is removed from Messages. Nothing is sent.",
	"communication.templates.create": "The template is saved as the church's own in Messages. Nothing is sent.",
	"communication.templates.fork":
		"A church copy is made that you can edit. The system template stays as it is. Nothing is sent.",
	"communication.templates.update": "The church template changes in Messages. Nothing is sent.",
	"communication.templates.archiveOrDelete":
		"Only the church's own template changes. Emails already sent keep their content. Nothing is sent.",
};

function Tally({ items }: { items: [string, number][] }) {
	return (
		<ul className="flex flex-wrap gap-x-4 gap-y-1">
			{items.map(([label, n]) => (
				<li key={label}>
					<span className="text-text-2">{label} </span>
					<span className="font-medium tabular-nums text-ink">{n}</span>
				</li>
			))}
		</ul>
	);
}

const handoffTally = (report: { accepted: number; refused: number; unknown: number }) => (
	<Tally
		items={[
			["Accepted", report.accepted],
			["Refused", report.refused],
			["Unknown", report.unknown],
		]}
	/>
);
const cancelTally = (report: { cancelled: number; sent: number; open: number }) => (
	<Tally
		items={[
			["Cancelled", report.cancelled],
			["Already sent", report.sent],
			["Not confirmed", report.open],
		]}
	/>
);

type Handoff = { confirmation: string; unknown: number; waiting?: number | undefined; leftOut?: number | undefined };
const waits = (report: Handoff) => report.confirmation === "confirmed" && report.waiting !== undefined;

function handoffCounts(report: Handoff & { accepted: number; refused: number }) {
	return waits(report) ? (
		<Tally
			items={[
				["Waiting", report.waiting ?? 0],
				["Left out", report.leftOut ?? 0],
			]}
		/>
	) : (
		handoffTally(report)
	);
}

function handoffText(report: Handoff, at: string | null): string {
	if (waits(report))
		return `Everyfield keeps this email until ${at}, then hands it to the email service. Anyone who unsubscribes before then doesn't get it.`;
	return report.confirmation === "confirmed"
		? `The email service accepted these for ${at}. Accepted does not mean the email arrived. The email service reports what happens next.`
		: `The email service has not answered for ${report.unknown} ${countWord(report.unknown, "recipient")}, so they may or may not get this email at ${at}. Check again asks it again.`;
}

function stoppedText(report: Extract<MailReport, { kind: "replace_stopped" }>, at: string | null) {
	if (report.confirmation === "not_confirmed")
		return `Nothing new was scheduled. The email service did not confirm every cancel, so the original email still goes out${at ? ` ${at}` : ""} to anyone not cancelled. Check again asks it again.`;
	if (report.confirmation === "blocked")
		return "Nothing new was scheduled. At least one recipient could not be cancelled because the email already went out.";
	return `The old send is cancelled, and the new one was not scheduled. ${stoppedReason(report.code)} Nobody gets this email unless you schedule it again.`;
}

export function MailResult({ review }: { review: Review }) {
	const report = review.receipt?.report;
	if (!report) return null;
	const time = sendTimeOf(review, "after") ?? sendTimeOf(review, "before");
	const sendAt = time ? sendTimeShort(time) : null;
	let lines: ReactNode = null;
	switch (report.kind) {
		case "schedule":
			lines = (
				<>
					{handoffCounts(report)}
					<p className="text-text-2">
						{report.confirmation === "refused"
							? report.code
								? `Messages shows this message as scheduled, but the email service was not asked, so no email is on its way. ${stoppedReason(report.code)}`
								: "The email service refused every recipient, so no email is on its way. Messages shows what it refused."
							: handoffText(report, reportTime(report.scheduledAt, review))}
					</p>
				</>
			);
			break;
		case "replace":
			lines = (
				<>
					{handoffCounts(report)}
					<p className="text-text-2">
						The old send is cancelled. {handoffText(report, reportTime(report.scheduledAt, review))}
					</p>
				</>
			);
			break;
		case "reschedule":
			lines =
				report.confirmation === "confirmed" ? (
					<p>
						The new time is confirmed: {reportTime(report.scheduledAt, review)}. The earlier time is gone.
						{report.sent ? ` ${report.sent} ${countWord(report.sent, "recipient")} had already been sent.` : ""}
					</p>
				) : report.confirmation === "none" ? (
					<p>No recipient of this message is still waiting to send, so no time changed.</p>
				) : (
					<p>
						The email service did not confirm the new time for {report.open} {countWord(report.open, "recipient")}. They
						may still hold the earlier time. Check again asks it again.
					</p>
				);
			break;
		case "cancel":
			lines = (
				<>
					{cancelTally(report)}
					{report.confirmation === "not_confirmed" ? (
						<>
							<p>
								{`The email service hasn't confirmed the cancel. It may still go out${sendAt ? ` ${sendAt}` : ""}. Check again to ask it.`}
							</p>
							{report.people ? (
								<People
									label="Affected"
									names={report.people.map((p) => ({ name: p.name, note: RECIPIENT_OUTCOME[p.outcome] }))}
								/>
							) : null}
						</>
					) : null}
				</>
			);
			break;
		case "send":
			lines = (
				<>
					<Tally
						items={[
							["Accepted", report.accepted],
							["Refused", report.refused],
							["Unknown", report.unknown],
							["Left out", report.leftOut],
						]}
					/>
					<p className="text-text-2">
						{report.confirmation === "confirmed"
							? `The email service accepted ${report.accepted} ${countWord(report.accepted, "recipient")}. Accepted does not mean delivered: Messages shows each delivery when the email service reports it.`
							: report.confirmation === "not_confirmed"
								? `The email service has not answered for ${report.unknown} ${countWord(report.unknown, "recipient")}, so they may or may not get this email. Check again asks it again; nothing is sent twice.`
								: report.code
									? `No email went out. ${stoppedReason(report.code)}`
									: "The email service refused every recipient, so no email went out. Messages shows what it refused."}
					</p>
				</>
			);
			break;
		case "replace_stopped":
			lines = (
				<>
					{cancelTally(report)}
					<p>{stoppedText(report, sendAt)}</p>
					<People
						label="Affected"
						names={report.people.map((p) => ({ name: p.name, note: RECIPIENT_OUTCOME[p.outcome] }))}
					/>
				</>
			);
			break;
	}
	return <div className="flex flex-col gap-2 rounded-md bg-surface-2 px-3 py-2.5 text-sm">{lines}</div>;
}

type InvitedMeeting = { title: string; when: string; venue: string | null; isNew: boolean };
const asInvited = (value: unknown): InvitedMeeting | null =>
	value && typeof value === "object" && "when" in value ? (value as InvitedMeeting) : null;
const listOf = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
	return (
		<li className="flex flex-col gap-2 rounded-md bg-surface-2 px-3 py-2.5 text-sm">
			<h3 className="font-medium text-ink">
				<span className="tabular-nums text-text-2">{n}.</span> {title}
			</h3>
			<dl className="flex flex-col gap-3">{children}</dl>
		</li>
	);
}

export function InvitationChanges({ review }: { review: Review }) {
	const zone = useChurchZone();
	const meeting = asInvited(find(review, "meeting")?.after);
	const guests = listOf<{ name: string; note?: string }>(find(review, "guests")?.after);
	const added = guests.filter((g) => !g.note).length;
	return (
		<ol className="flex flex-col gap-2" aria-label="Every step in this review">
			<Step n={1} title={meeting?.isNew ? "Create the meeting" : "The meeting"}>
				<Row label="Meeting">
					<New>{meeting?.title ?? "Not found"}</New>
				</Row>
				<Row label="When">
					<New>{zonedText(meeting?.when ?? "", zone)}</New>
				</Row>
				{meeting?.venue ? (
					<Row label="Venue">
						<New>{meeting.venue}</New>
					</Row>
				) : null}
			</Step>
			<Step n={2} title={`Add ${counted(added, "guest")}`}>
				<People label="Guests" names={guests} />
			</Step>
			<Step n={3} title="Send the invitation email">
				<Row label="Subject">
					<New>{text(find(review, "subject")?.after)}</New>
				</Row>
				<People label="Will get it" names={listOf<{ name: string }>(find(review, "recipients")?.after)} />
				<People
					label="Left out"
					names={leftOutNames(listOf<{ name: string; reason: string }>(find(review, "leftOut")?.after))}
				/>
				<Block label="What each person sees">{text(find(review, "content")?.after)}</Block>
			</Step>
		</ol>
	);
}
