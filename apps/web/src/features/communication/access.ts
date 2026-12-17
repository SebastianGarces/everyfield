import { canWrite } from "../../components/seat-role.ts";

export function messagesAccess<T extends { role: string }>(seat: {
	signedOut: boolean;
	viewer: T | null;
	ok: boolean;
}) {
	if (seat.signedOut) return { kind: "signIn" } as const;
	if (seat.viewer && canWrite(seat.viewer)) return { kind: "open", viewer: seat.viewer } as const;
	if (seat.viewer) return { kind: "member", title: "Your seat can't see Messages" } as const;
	if (seat.ok) return { kind: "noPlant", title: "Messages are not part of your seat" } as const;
	return { kind: "error", title: "Messages did not load" } as const;
}
