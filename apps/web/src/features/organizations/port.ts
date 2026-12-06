import type {
	OrganizationOperations,
	answerReceivedInvitationRequest,
	RelationshipPair,
	expiredInvitationResult,
	invitationResult,
	receivedInvitation,
	relationshipHistoryResult,
	relationshipProjection,
	sharingChoices,
	sharingDisclosure,
	withdrawnInvitation,
} from "@everyfield/contracts/organizations";
import type { z } from "zod";

type Ops = OrganizationOperations;
export type OperationName = keyof Ops;

export type Run = <K extends OperationName>(operation: K, input: Ops[K]["input"]) => Promise<Ops[K]["output"]>;

export type SendOperation = "associations.invite" | "associations.resendInvitation";
export type SentInvitation = { invitation: Invitation; mailDelayed: boolean };
export type SendInvitation = <K extends SendOperation>(operation: K, input: Ops[K]["input"]) => Promise<SentInvitation>;

export type Relationship = z.infer<typeof relationshipProjection>;
export type Invitation = z.infer<typeof invitationResult>;
export type ReceivedInvitation = z.infer<typeof receivedInvitation>;
export type ExpiredInvitation = z.infer<typeof expiredInvitationResult>;
export type Disclosure = z.infer<typeof sharingDisclosure>;
export type Choices = z.infer<typeof sharingChoices>;
export type Category = keyof Choices;
export type History = Extract<z.infer<typeof relationshipHistoryResult>, { status: "available" }>;
export type HistoryItem = History["items"][number];
export type Withdrawn = z.infer<typeof withdrawnInvitation>;
export type Organization = RelationshipPair["organization"];
export type { RelationshipPair };

export type NameOf = (
	endpoint: { kind: "account"; id: string } | { kind: "plant" | "organization"; id: string },
) => string;

export type AnswerReceived = (
	command: z.input<typeof answerReceivedInvitationRequest>,
) => Promise<Ops["associations.acceptInvitation"]["output"] | Ops["associations.declineInvitation"]["output"]>;
