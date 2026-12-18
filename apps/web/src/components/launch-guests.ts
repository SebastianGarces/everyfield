import { counted } from "@everyfield/contracts/common";

export function submittedGuestBalance(remaining: number | null) {
	return remaining === null
		? "Every guest is in People."
		: `${counted(remaining, "guest still needs", "guests still need")} to be entered in People.`;
}
