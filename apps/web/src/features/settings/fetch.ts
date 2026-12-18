import { readsFrom, type ReadResult } from "../../components/get-reads.ts";
import type { DeletionStatus, GetSectionRequest, Locality, Reply, SuggestBrandColors } from "./port";
import type { GET as DELETION } from "./deletion-read.ts";
import type { GET } from "./read.ts";
import { FailedRead } from "../../components/read-failed.ts";

const get = readsFrom<typeof GET>("/settings/read", "access_denied");

function value<T>(r: ReadResult<{ status: "ok"; value: T }, string>): T {
	if (r.status === "failed") throw new FailedRead("settings");
	if (r.status !== "ok") throw new Error(`settings read ${r.status}`);
	return r.value;
}

export async function getSection(request: GetSectionRequest) {
	const reply = await get("section", request);
	if (request.section === "plant" && reply.status === "refused" && reply.code === "access_denied")
		return { status: "profile_unavailable" } as const;
	return value(reply);
}

export const getBrand = () => get("brand").then(value);
export const suggestColors = (request: SuggestBrandColors) => get("colors", request).then(value);
export const readRegion = () => get("region").then(value);
export const readLead = () => get("lead").then(value);
export const suggestRegion = (raw: Locality) => get("regions", raw).then(value);

const deletion = readsFrom<typeof DELETION>("/organization-deletion/read");

export async function getOrganizationDeletionStatus(): Promise<Reply<DeletionStatus>> {
	const r = await deletion("organization");
	if (r.status === "ok" || (r.status === "refused" && "error" in r)) return r;
	throw new Error(`organization deletion read ${r.status}`);
}
