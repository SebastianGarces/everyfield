import { readsFrom, refusalAs } from "../../components/get-reads.ts";
import type { GET } from "./read.ts";
import { lost } from "@everyfield/contracts/common";

const get = readsFrom<typeof GET>("/me/check-in/read");

export const readCheckInHistory = (page: number) => refusalAs(get("history", { page }), () => lost);
export const reloadAttestations = () => refusalAs(get("attestations"), () => lost);
export const resolveAssessmentCitation = (runId: string, key: string) =>
	refusalAs(get("citation", { runId, key }), () => lost);
