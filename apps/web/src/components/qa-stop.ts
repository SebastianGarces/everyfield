export const QA_STOP_MESSAGE =
	"Writes are stopped on this QA preview: STOP-P0 was raised (STOP-P0.md in the run folder). Do read-only checks only.";
export const QA_STOP_HEADER = "X-QA-Stop";

export type QaRefusal = { kind: "STOP-P0" | "drive-silent"; message: string };

const ET = new Intl.DateTimeFormat("en-US", {
	timeZone: "America/New_York",
	month: "short",
	day: "numeric",
	hour: "numeric",
	minute: "2-digit",
	second: "2-digit",
});

export const driveSilentMessage = (heardAt: Date | null): string =>
	`Writes are refused on this QA preview: it has ${heardAt ? `not heard from bin/qa drive since ${ET.format(heardAt).replace(/\s/g, " ")} ET` : "never heard from bin/qa drive"}. Writes resume once drive runs again (for example bin/qa drive --run <run folder>).`;
