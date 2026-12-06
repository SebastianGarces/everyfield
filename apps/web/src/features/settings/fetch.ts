import { readsFrom, type ReadResult } from "../../components/get-reads.ts";
import type { DeletionStatus, GetSectionRequest, Locality, Reply, SuggestBrandColors } from "./port";
import type { GET as DELETION } from "./deletion-read.ts";
import type { GET } from "./read.ts";
import { FailedRead } from "../../components/read-failed.ts";

const get = readsFrom<typeof GET>("/settings/read");

async function value<T>(read: Promise<ReadResult<{ status: "ok"; value: T }, string>>): Promise<T> {
	const r = await read;
	if (r.status === "failed") throw new FailedRead("settings");
	if (r.status !== "ok") throw new Error(`settings read ${r.status}`);
	return r.value;
}

export const getSection = (request: GetSectionRequest) => value(get("section", request));
export const getBrand = () => value(get("brand"));
export const suggestColors = (request: SuggestBrandColors) => value(get("colors", request));
export const readRegion = () => value(get("region"));
export const readLead = () => value(get("lead"));
export const suggestRegion = (raw: Locality) => value(get("regions", raw));

const deletion = readsFrom<typeof DELETION>("/organization-deletion/read");

export async function getOrganizationDeletionStatus(): Promise<Reply<DeletionStatus>> {
	const r = await deletion("organization");
	if (r.status === "ok" || (r.status === "refused" && "error" in r)) return r;
	throw new Error(`organization deletion read ${r.status}`);
}
