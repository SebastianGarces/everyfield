import type { Database } from "@everyfield/db/client";
import type { Level } from "@everyfield/contracts/oversight";
import {
	getPlant,
	sharedSections,
	getSendingChurch,
	listPlants,
	listSendingChurches,
	readIntelligence,
} from "@everyfield/domain/oversight";
import "server-only";
import type { OrganizationSeat } from "../../server/request-context";
import { logFailure } from "@everyfield/domain/log";
import { readDb } from "../../server/platform/tx.ts";
import type { Lost } from "@everyfield/contracts/common";
import { serverConfig } from "../../server/config.ts";

export const churchSettingsLink = () => `${serverConfig().IDENTITY_ORIGIN}/settings/church`;

export type Loaded<T> = { status: "ok"; value: T } | { status: "missing" } | Lost;

function load<T>(read: (db: Database) => Promise<T | null>): Promise<Loaded<T>> {
	return readDb("oversight", async (db) => {
		const value = await read(db);
		return value === null ? { status: "missing" } : { status: "ok", value };
	});
}

export const loadDirectory = (v: OrganizationSeat) => load((db) => listPlants(db, v.authority));
export const loadPlant = (v: OrganizationSeat, plantId: string) =>
	load((db) =>
		getPlant(db, v.authority, plantId, (section, error) =>
			logFailure({ component: "oversight", outcome: "section_failed", section }, error),
		),
	);
export const loadRoster = (v: OrganizationSeat) => load((db) => listSendingChurches(db, v.authority));
export const loadSendingChurch = (v: OrganizationSeat, churchId: string) =>
	load((db) => getSendingChurch(db, v.authority, churchId));
export const loadIntelligence = (v: OrganizationSeat, level: Level, runId: string | null) =>
	load((db) => readReport(db, v, level, runId));

export async function readReport(db: Database, v: OrganizationSeat, level: Level, runId: string | null) {
	const view = await readIntelligence(db, v.authority, { level, runId });
	if (!view) return null;
	const month = new Intl.DateTimeFormat("sv-SE", { timeZone: view.timeZone, year: "numeric", month: "2-digit" }).format(
		new Date(),
	);
	const ids = new Set(view.groups.flatMap((g) => g.rows.map((r) => r.plantId)));
	if (!ids.size) return { ...view, month, plants: [] };
	const directory = await listPlants(db, v.authority);
	if (!directory) return null;
	const sections = await sharedSections(db, v.authority);
	return {
		...view,
		month,
		plants: directory.plants
			.filter((p) => ids.has(p.plantId))
			.map(({ plantId, phase, path }) => ({ plantId, phase, path, sections: sections.get(plantId) ?? [] })),
	};
}
