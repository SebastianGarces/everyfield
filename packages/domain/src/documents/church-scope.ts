import { sql, type SQL } from "@everyfield/db/query";
import { createHash } from "node:crypto";
import "server-only";
import type { RequestActor } from "../access/session.ts";
import { deny, plantViewer } from "./access.ts";
import { plantScope } from "./scope.ts";

export function stableId(...parts: string[]) {
	const h = createHash("sha256").update(parts.join("\0")).digest();
	h[6] = (h.readUInt8(6) & 0x0f) | 0x50;
	h[8] = (h.readUInt8(8) & 0x3f) | 0x80;
	const x = h.subarray(0, 16).toString("hex");
	return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
}

export function adminScope(authority: RequestActor) {
	const viewer = plantViewer(authority);
	if (!viewer || viewer.access.role === "member") deny("access_denied");
	return plantScope(viewer);
}
export function readerScope(authority: RequestActor) {
	const viewer = plantViewer(authority);
	if (!viewer) deny("access_denied");
	return plantScope(viewer);
}

export const seatedName = (account: SQL) => sql`(SELECT i.display_name FROM seat_identity(${account}) i
	WHERE EXISTS (SELECT FROM seat s WHERE s.account_id = ${account} AND s.plant_id = d.tenant_id AND s.ended_at IS NULL))`;
