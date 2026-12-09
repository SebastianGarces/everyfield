type Code = { state: "open" | "used" | "expired" | "revoked"; uses: unknown[]; maxUses: number };

export const STATE = {
	open: { label: "Open", status: "positive" },
	used: { label: "Used", status: "measured" },
	expired: { label: "Expired", status: "attention" },
	revoked: { label: "Revoked", status: "risk" },
} as const satisfies Record<Code["state"], { label: string; status: string }>;

export function usesText(code: Code): string {
	return `Used ${code.uses.length} of ${code.maxUses}`;
}

export function whole(value: FormDataEntryValue | null, max: number, min = 1): number | null {
	const text = typeof value === "string" ? value.trim() : "";
	if (!/^\d{1,3}$/.test(text)) return null;
	const n = Number(text);
	return n >= min && n <= max ? n : null;
}
