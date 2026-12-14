import "server-only";
import { run } from "./server.ts";

export async function checkInReminder() {
	const result = await run((care, db, authority) => care.readCurrent(db, authority));
	if (result.status === "refused" && result.code === "personal_timezone_confirmation_required") return "zone";
	return result.status === "ok" && !result.value.week.answer ? "due" : null;
}
