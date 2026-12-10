import type { Database } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import "server-only";
import type { RequestActor } from "../access/session.ts";
import { deny, plantViewer, settle, type PlantViewer, type Reader } from "./access.ts";
import { library } from "./catalog.ts";
import { churchWriter } from "./church-writes.ts";
import { docTemplateById } from "./doc-templates.ts";
import { gateSql, plantScope } from "./scope.ts";

export const MINISTRY_TEMPLATES: Readonly<Record<string, readonly string[]>> = {
	leadership: [
		"board-meeting-agenda",
		"bylaws",
		"conflict-of-interest-policy",
		"financial-controls-policy",
		"first-year-budget",
		"budget-worksheet",
	],
	administration: ["first-year-budget", "budget-worksheet", "financial-controls-policy"],
	worship: ["launch-sunday-checklists"],
	childrens_ministry: ["child-protection-policy", "launch-sunday-checklists"],
	assimilation: ["response-card", "guest-sign-in-sheet", "follow-up-letter", "launch-sunday-checklists"],
	small_groups: ["member-expectations"],
	facilities: ["launch-sunday-checklists"],
	technology: ["launch-sunday-checklists"],
	prayer: ["prayer-letter", "launch-sunday-checklists"],
	promotion: [],
};

export async function ministryTemplateIds(db: Reader, viewer: PlantViewer, teamId: string): Promise<readonly string[]> {
	const found = await db.execute(sql`SELECT g.ok, t.template_key
		FROM (SELECT ${gateSql(plantScope(viewer), false)} AS ok) g
		LEFT JOIN team t ON g.ok AND t.id = ${teamId}::uuid AND t.plant_id = ${viewer.plantId}::uuid`);
	const row = found.rows[0] as { ok?: unknown; template_key?: string | null } | undefined;
	if (row?.ok !== true) deny("unavailable");
	return (row.template_key && MINISTRY_TEMPLATES[row.template_key]) || [];
}

export type MinistryDocuments = {
	templates: { id: string; name: string; opensIn: "library" | "church" }[];
	documents: { id: string; title: string }[];
};

export async function readMinistryDocuments(db: Database, authority: RequestActor, teamId: string) {
	return settle(async (): Promise<MinistryDocuments> => {
		const viewer = plantViewer(authority);
		if (!viewer) deny("unavailable");
		const [ids, church, { templates }] = await Promise.all([
			ministryTemplateIds(db, viewer, teamId),
			churchWriter.listChurch(db, authority, {}),
			library(),
		]);
		if (church.status !== "ok") deny("unavailable");
		return {
			templates: ids.flatMap((id): MinistryDocuments["templates"] => {
				const listed = templates.find((template) => template.id === id);
				if (listed) return [{ id, name: listed.name, opensIn: "library" }];
				const file = viewer.access.role === "member" ? undefined : docTemplateById(id);
				return file ? [{ id, name: file.title, opensIn: "church" }] : [];
			}),
			documents: church.value.documents
				.filter((doc) => ids.includes(doc.templateId))
				.map(({ id, title }) => ({ id, title })),
		};
	});
}
