import { z } from "zod";
import { held, invitationRead, reply, type Held } from "./model.ts";

async function post<T>(schema: z.ZodType<T>, body: unknown): Promise<T> {
	const response = await fetch("/api/invitation", {
		method: "POST",
		credentials: "same-origin",
		cache: "no-store",
		headers: { "content-type": "application/json" },
		body: JSON.stringify(body),
	});
	if (!response.ok) throw new Error("unavailable");
	const parsed = schema.safeParse(await response.json().catch(() => undefined));
	if (!parsed.success) throw new Error("unavailable");
	return parsed.data;
}

export const readInvitation = (proof: string) => post(invitationRead, { op: "read", proof });
export const acceptSeatInvitation = (command: unknown) => post(reply, { op: "accept_seat", command });
export const acceptOfferedSeatInvitation = (command: unknown) => post(reply, { op: "accept_offered_seat", command });
export const respondResidentInvitation = (command: unknown) => post(reply, { op: "respond_resident", command });

const switching = z.object({ proof: z.string(), email: z.string() });
const HELD = "ef-invitation-held";
const JOINING = "ef-invitation-joining";
const SWITCHING = "ef-invitation-switching";

export const tabStore = {
	held(proof: string): Held | null {
		try {
			const raw = sessionStorage.getItem(HELD);
			const value = raw ? held.safeParse(JSON.parse(raw)) : null;
			return value?.success && value.data.proof === proof ? value.data : null;
		} catch {
			return null;
		}
	},
	hold(value: Held) {
		sessionStorage.setItem(HELD, JSON.stringify(value));
	},
	release() {
		sessionStorage.removeItem(HELD);
	},
	joining(): string | null {
		return typeof window === "undefined" ? null : sessionStorage.getItem(JOINING);
	},
	setJoining(email: string | null) {
		if (email) sessionStorage.setItem(JOINING, email);
		else sessionStorage.removeItem(JOINING);
	},
	switching(proof: string): string | null {
		try {
			const raw = sessionStorage.getItem(SWITCHING);
			const value = raw ? switching.safeParse(JSON.parse(raw)) : null;
			return value?.success && value.data.proof === proof ? value.data.email : null;
		} catch {
			return null;
		}
	},
	switchTo(proof: string, email: string) {
		sessionStorage.setItem(SWITCHING, JSON.stringify({ proof, email }));
	},
};
