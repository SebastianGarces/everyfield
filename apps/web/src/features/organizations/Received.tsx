"use client";

import { answerReceivedInvitationRequest } from "@everyfield/contracts/organizations";
import { ChurchIcon, HierarchyIcon, UserIcon } from "@hugeicons/core-free-icons";
import { Button, CardIcon, ConfirmDialog } from "@everyfield/ui/controls";
import { useState } from "react";
import { formatDay } from "../../components/dates.ts";
import { useIntent } from "../../components/intent.ts";
import { RequestTerms } from "./InvitationResponse";
import { kindLabel, subjectName } from "./model";
import { ProblemLine } from "./parts";
import type { AnswerReceived, NameOf, ReceivedInvitation } from "./port";

type Answer = ReturnType<typeof answerReceivedInvitationRequest.parse>;
type Decision = Answer["input"]["decision"];

function subjectKind(request: ReceivedInvitation) {
	const pair = request.pair;
	if (pair.kind === "plant") return "Church plant";
	if (pair.kind === "discovery") return "Exploring planting";
	return pair.subject.kind === "organization" ? kindLabel(pair.subject) : "Church";
}

export function ReceivedList({
	requests,
	nameOf,
	zone,
	answer,
	onAnswered,
	onStale,
	stale,
}: {
	requests: ReceivedInvitation[];
	nameOf: NameOf;
	zone: string;
	answer: AnswerReceived;
	onAnswered: (status: string) => void;
	onStale: () => void;
	stale: boolean;
}) {
	const [open, setOpen] = useState<string | null>(null);
	const intent = useIntent<Answer>("relationship-answer");

	const respond = (request: ReceivedInvitation, decision: Decision) =>
		intent.run(
			`${request.invitationId}:${decision}`,
			(requestKey) =>
				answerReceivedInvitationRequest.parse({
					requestKey,
					expectedRevision: request.revision,
					input: { invitationId: request.invitationId, decision },
				}),
			answer,
			(r) => r.status === (decision === "accept" ? "accepted" : "declined"),
		);

	const busyWith = (request: ReceivedInvitation) =>
		[intent.pending, intent.held].find((slot) => slot?.startsWith(request.invitationId))?.split(":")[1] ?? null;

	return (
		<section aria-labelledby="received-requests" className="mt-5">
			<h3 id="received-requests" className="font-semibold text-ink">
				Requests waiting for your answer
			</h3>
			<ul className="mt-1 flex flex-col">
				{requests.map((request) => {
					const id = request.invitationId;
					const subject =
						request.pair.kind === "discovery" ? request.inviterDescription : subjectName(request.pair, nameOf);
					const organization = nameOf(request.pair.organization);
					const expanded = open === id;
					const lockedTo = busyWith(request);
					const elsewhere = (intent.pending ?? intent.held) !== null && lockedTo === null;
					const onAccept = async () => {
						const result = await respond(request, "accept");
						if (result.ok) onAnswered(`${subject} is connected. You see only what it chooses to share.`);
					};
					const onDecline = async () => {
						const result = await respond(request, "decline");
						if (result.ok) return onAnswered(`You declined the request from ${subject}. Nothing is shared.`);
						if (result.problem === "busy") return { refused: "Finish accepting first: use Try again." };
						if (result.problem === "refused") return;
						return { refused: "We could not confirm your answer. Check your connection, then try again." };
					};
					return (
						<li key={id} className="border-t border-line py-3.5 first:border-t-0">
							<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
								<CardIcon
									icon={
										request.pair.kind === "sending_church"
											? HierarchyIcon
											: request.pair.kind === "discovery"
												? UserIcon
												: ChurchIcon
									}
									tone="amber"
									size={36}
								/>
								<div className="min-w-0 flex-1 basis-48">
									<p className="font-semibold text-ink">{subject}</p>
									<p className="text-sm text-text-3">
										{subjectKind(request)} · sent by {request.inviterDescription} on{" "}
										<time dateTime={request.sentAt}>{formatDay(request.sentAt, zone)}</time>
									</p>
									<p className="text-sm text-text-3">
										Expires <time dateTime={request.expiresAt}>{formatDay(request.expiresAt, zone)}</time>
									</p>
								</div>
								<Button
									variant={expanded ? "ghost" : "secondary"}
									size="sm"
									aria-expanded={expanded}
									aria-controls={`received-${id}`}
									onClick={() => setOpen(expanded ? null : id)}
									className="max-app-sm:ml-12"
								>
									{expanded ? "Close" : "Review"}
								</Button>
							</div>
							{expanded ? (
								<div id={`received-${id}`} className="mt-3 pl-12 max-app-sm:pl-0">
									<p className="text-text-2">
										{subject} wants to connect with {organization}.
									</p>
									<RequestTerms plant={request.pair.kind === "plant"} subject={subject} organization={organization} />
									<ProblemLine
										problem={intent.problem}
										refused="This request can no longer be answered. It may have expired, been withdrawn or answered already."
										action={
											intent.problem === "refused" ? (
												<Button
													size="sm"
													variant="secondary"
													onClick={() => {
														intent.release();
														onStale();
													}}
												>
													Reload the list
												</Button>
											) : undefined
										}
									/>
									<div className="mt-4 flex flex-wrap justify-end gap-2.5 max-app-sm:*:flex-1">
										<ConfirmDialog
											layout="consequences"
											title="Decline this request?"
											consequences={[
												`${subject} is not connected with ${organization}.`,
												`${subject} can send a new request later.`,
											]}
											confirmLabel="Decline"
											onConfirm={onDecline}
											trigger={
												<Button variant="secondary" disabled={stale || elsewhere || lockedTo === "accept"}>
													Decline
												</Button>
											}
										/>
										<Button
											variant="primary"
											loading={intent.pending === `${id}:accept`}
											disabled={stale || elsewhere || lockedTo === "decline"}
											onClick={onAccept}
										>
											{intent.held === `${id}:accept` ? "Try again" : "Accept and connect"}
										</Button>
									</div>
								</div>
							) : null}
						</li>
					);
				})}
			</ul>
		</section>
	);
}
