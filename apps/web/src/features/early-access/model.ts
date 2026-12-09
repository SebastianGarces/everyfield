import type { EarlyAccessInvitation } from "@everyfield/contracts/identity";

export const STATE = {
	open: { label: "Open", status: "positive" },
	used: { label: "Used", status: "measured" },
	expired: { label: "Expired", status: "attention" },
	revoked: { label: "Revoked", status: "risk" },
} as const satisfies Record<EarlyAccessInvitation["state"], { label: string; status: string }>;

export function usesText(invitation: EarlyAccessInvitation): string {
	return `Used ${invitation.uses.length} of ${invitation.maxUses}`;
}

export function whole(value: FormDataEntryValue | null, max: number): number | null {
	const text = typeof value === "string" ? value.trim() : "";
	if (!/^\d{1,3}$/.test(text)) return null;
	const n = Number(text);
	return n >= 1 && n <= max ? n : null;
}
