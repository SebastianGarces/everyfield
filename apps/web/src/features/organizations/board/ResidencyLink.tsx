"use client";

import type { PipelinePersonRecord } from "@everyfield/contracts/organizations";
import { Mail01Icon } from "@hugeicons/core-free-icons";
import {
	Button,
	Card,
	CardBody,
	CardHeader,
	CardHeading,
	CardTitle,
	ConfirmDialog,
	InlineAlert,
} from "@everyfield/ui/controls";
import { StatusBadge } from "@everyfield/ui/display";
import { useState } from "react";
import { runLinkInvitation } from "./actions";
import { dayText } from "@everyfield/contracts/common";

type Record = PipelinePersonRecord;

const PROBLEM: { [code: string]: string } = {
	address_blocked: "Email to this address bounced before, so nothing was sent. Check the address on the record.",
	invitation_rate_limited: "This address has had three invitations this month. Try again later.",
	invitation_cooldown: "It was just sent. Wait a minute before sending it again.",
	conflict: "Something changed while you were working. Reload the page, then try again.",
};
const problemText = (code: string) =>
	PROBLEM[code] ?? "This invitation couldn’t be changed. Reload the page and try again.";

export function ResidencyLink({ record, onChanged }: { record: Record; onChanged: () => Promise<void> }) {
	const admin = record.audience === "administrator";
	const link = record.residency;
	const [busy, setBusy] = useState<"invite" | "resend" | null>(null);
	const [problem, setProblem] = useState<string | null>(null);
	const [notice, setNotice] = useState<{
		operation: "invite" | "resend" | "revoke";
		email: string;
		delayed: boolean;
	} | null>(null);
	const delayed = notice?.delayed === true && notice.operation !== "revoke";

	async function run(operation: "invite" | "resend" | "revoke") {
		setProblem(null);
		setNotice(null);
		const email = link.status === "pending" ? link.recipientEmail : (record.email ?? "");
		const command =
			operation === "invite"
				? {
						requestKey: crypto.randomUUID(),
						expectedRevision: record.organizationRevision,
						input: { personId: record.personId, recipientEmail: record.email },
					}
				: link.status === "pending"
					? {
							requestKey: crypto.randomUUID(),
							expectedRevision: link.revision,
							input: { invitationId: link.invitationId },
						}
					: null;
		if (!command) return;
		const reply = await runLinkInvitation(operation, command).catch(() => null);
		if (!reply) setProblem("We couldn’t reach Everyfield. Nothing was changed. Try again.");
		else if (reply.status === "refused" && operation !== "invite" && reply.code === "invitation_unavailable") {
			await onChanged();
			setProblem(`This invitation was already answered or ended, so nothing changed. The status above is current.`);
		} else if (reply.status === "refused") setProblem(problemText(reply.code));
		else {
			setNotice({ operation, email, delayed: reply.mailDelayed === true });
			await onChanged();
		}
	}
	const send = (operation: "invite" | "resend") => async () => {
		setBusy(operation);
		await run(operation);
		setBusy(null);
	};

	return (
		<Card>
			<CardHeader>
				<CardHeading>
					<CardTitle>Everyfield account</CardTitle>
				</CardHeading>
				{link.status === "linked" ? (
					<StatusBadge status="positive" size="sm" fill="soft">
						Linked
					</StatusBadge>
				) : link.status === "pending" ? (
					<StatusBadge status="attention" size="sm" fill="soft">
						Invitation pending
					</StatusBadge>
				) : (
					<StatusBadge status="unknown" size="sm" fill="soft">
						Not linked
					</StatusBadge>
				)}
			</CardHeader>
			<CardBody className="flex flex-col gap-3 text-sm">
				{link.status === "linked" ? (
					<p className="text-ink-2">
						{record.name} linked their own account to your residency. They choose what you see of their progress, and
						they have no seat here.
					</p>
				) : link.status === "pending" ? (
					<>
						{delayed ? (
							<p role="status" className="text-ink-2">
								The invitation to <span className="text-ink [overflow-wrap:anywhere]">{link.recipientEmail}</span> is
								saved, but its email is delayed. It works for 30 days. You do not need to send it again unless it
								expires.
							</p>
						) : notice?.operation === "resend" ? (
							<p role="status" className="text-ink-2">
								A new link went to <span className="text-ink [overflow-wrap:anywhere]">{link.recipientEmail}</span>.
								It works until {dayText(link.expiresOn)}.
							</p>
						) : (
							<p className="text-ink-2">
								Sent {dayText(link.sentOn)} to{" "}
								<span className="text-ink [overflow-wrap:anywhere]">{link.recipientEmail}</span>. It works until{" "}
								{dayText(link.expiresOn)}.
							</p>
						)}
						<div className="flex flex-wrap gap-2">
							<Button
								variant="secondary"
								size="sm"
								loading={busy === "resend"}
								disabled={busy !== null}
								onClick={send("resend")}
							>
								Resend
							</Button>
							<ConfirmDialog
								tone="danger"
								title="Revoke this invitation?"
								description={`The link in the email to ${link.recipientEmail} stops working. You can invite ${record.name} again later.`}
								confirmLabel="Revoke invitation"
								onConfirm={() => run("revoke")}
								trigger={
									<Button variant="ghost" size="sm" disabled={busy !== null}>
										Revoke
									</Button>
								}
							/>
						</div>
					</>
				) : (
					<>
						{notice?.operation === "revoke" ? (
							<p role="status" className="text-ink-2">
								The invitation to <span className="text-ink [overflow-wrap:anywhere]">{notice.email}</span> was
								revoked. Its link no longer works.
							</p>
						) : null}
						<p className="text-ink-2">
							{record.name} has no account linked to your residency. Once linked, they see their program, meetings,
							milestones and reading, and choose what you see.
						</p>
						{admin && !record.retired ? (
							record.email ? (
								<div>
									<Button
										variant="secondary"
										size="sm"
										icon={Mail01Icon}
										loading={busy === "invite"}
										disabled={busy !== null}
										onClick={send("invite")}
									>
										Invite to link account
									</Button>
								</div>
							) : (
								<p className="text-text-3">Add an email to their details to invite them.</p>
							)
						) : null}
					</>
				)}
				<InlineAlert live="polite">{problem}</InlineAlert>
			</CardBody>
		</Card>
	);
}
