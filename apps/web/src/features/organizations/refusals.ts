const REFUSED: Record<string, string> = {
	pending_invitation: "A request to this organization is already waiting. Resend it from the list instead.",
	address_pending:
		"An invitation to this email address is already waiting for an answer. Enter another Owner or Admin's email.",
	already_active: "You are already connected with this organization.",
	invitation_limit: "This address has had 3 invitations in the last 30 days. Ask another Owner or Admin there.",
	stale_revision: "Your details changed since this page loaded. Close this, then try again.",
};

export function invitationRefusal(code: string | null) {
	return REFUSED[code ?? ""] ?? "This invitation was not sent. Nothing changed.";
}
export const acceptRefusal =
	"This request can no longer be answered. It may have expired, been withdrawn or answered already.";
export const endRefusal =
	"The connection did not end. It may have changed or ended already. Close this and check the list again.";
