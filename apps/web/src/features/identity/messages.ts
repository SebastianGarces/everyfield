import { churchClock, churchDay, dayText } from "@everyfield/contracts/common";
import { INVALID_CODE_LINE } from "@everyfield/contracts/identity";
import type { Refusal } from "./api";

export type Screen = "sign_in" | "register" | "recover" | "reset" | "session" | "confirm";

type Clock = { zone: string; now: Date };

const browserClock = (): Clock => ({ zone: Intl.DateTimeFormat().resolvedOptions().timeZone, now: new Date() });

function retryTime(retryAt: string, { zone, now }: Clock): string {
	const day = churchDay(retryAt, zone);
	if (day === churchDay(now, zone)) return churchClock(retryAt, zone);
	return `${dayText(day, { year: "never" })}, ${churchClock(retryAt, zone)}`;
}

const UNREACHABLE = "Unable to reach Everyfield. Check your connection and try again.";

export function refusalMessage(screen: Screen, error: Refusal, clock: Clock = browserClock()): string {
	if (error.status === "lost") return UNREACHABLE;
	const later = error.retryAt ? ` Try again after ${retryTime(error.retryAt, clock)}.` : " Try again later.";
	switch (error.code) {
		case "invalid_credentials":
		case "unauthenticated":
			return screen === "session" ? "Your session ended. Sign in again." : "Email or password is incorrect.";
		case "rate_limited":
			return screen === "register"
				? `Too many sign-up attempts from this network.${later}`
				: screen === "recover"
					? `Too many reset requests for this email.${later}`
					: screen === "confirm"
						? `Too many confirmation emails for this address.${later}`
						: `Too many attempts.${later}`;
		case "admission_unavailable":
			return screen === "register"
				? "Sign-up is unavailable from this network right now. Try again in a few minutes."
				: "Sign-in is unavailable right now. Try again in a few minutes.";
		case "invalid_code":
			return INVALID_CODE_LINE;
		case "invalid_proof":
			return "This link has expired or was already used.";
		case "invalid_input":
			return screen === "reset"
				? "Choose a password that is different from your current one."
				: "Check the details and try again.";
		default:
			return UNREACHABLE;
	}
}
