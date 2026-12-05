import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fail } from "./store.ts";

export const STOP_FILE = "STOP-P0.md";
const EXEMPT_FILE = /^STOP-P0-EXEMPT-.*\.md$/;
const PREVIEW_ID = /qa-[a-z0-9]+(?:-[a-z0-9]+)*/g;

export type Stop =
	{ raised: false; file: string } | { raised: true; file: string; since: Date; exempt: ReadonlySet<string> };

export type WriteState = "stopped" | "exempt" | "open";

export function readStop(run: string): Stop {
	const file = join(run, STOP_FILE);
	let since: Date;
	try {
		since = statSync(file).mtime;
	} catch {
		return { raised: false, file };
	}
	const exempt = new Set<string>();
	for (const name of readdirSync(run)
		.filter((name) => EXEMPT_FILE.test(name))
		.sort()) {
		let text: string;
		try {
			text = readFileSync(join(run, name), "utf8");
		} catch {
			continue;
		}
		for (const id of text.match(PREVIEW_ID) ?? []) exempt.add(id);
	}
	return { raised: true, file, since, exempt };
}

export const writeState = (stop: Stop, id: string): WriteState =>
	!stop.raised ? "open" : stop.exempt.has(id) ? "exempt" : "stopped";

const ET = new Intl.DateTimeFormat("en-US", {
	timeZone: "America/New_York",
	month: "short",
	day: "numeric",
	hour: "numeric",
	minute: "2-digit",
	second: "2-digit",
});

export const inEastern = (at: Date): string => `${ET.format(at).replace(/\s/g, " ")} ET`;

export function refuseWhileStopped(run: string | undefined, id: string, command: string): void {
	if (!run) return;
	const stop = readStop(run);
	if (stop.raised && writeState(stop, id) === "stopped")
		fail(
			`${command} refused before writing: STOP-P0 is raised (${stop.file}, since ${inEastern(stop.since)}) and no STOP-P0-EXEMPT-*.md in that folder names ${id}. Do read-only checks only. Writes resume when Jonah removes ${STOP_FILE}.`,
		);
}

export function hookNotice(run: string | undefined, event: string): string {
	if (!run) return "";
	const stop = readStop(run);
	if (!stop.raised) return "";
	const exempt = [...stop.exempt].sort();
	const context = `STOP-P0 is raised: ${stop.file} exists (since ${inEastern(stop.since)}). Stop every write on QA previews now: no form submit, action replay, seed script or writing bin/qa command. Do read-only checks only; QA previews refuse writes until Jonah removes the file. ${exempt.length ? `Exempt previews, where writes still go through: ${exempt.join(", ")}.` : "No preview is exempt."}`;
	return JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: context } });
}
