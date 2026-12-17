"use server";

import { readReport } from "./server.ts";
import type { Report } from "./report.ts";
import { pipelineWrite } from "../organizations/pipeline-mount";
import { requestDatabase } from "@/server/database";
import { organizationSeat } from "@/server/request-context";
import { level } from "@everyfield/contracts/oversight";
import { submitIntelligenceFeedback, requestIntelligenceRefresh } from "@everyfield/domain/oversight";
import { lost, type Lost } from "@everyfield/contracts/common";

export async function refreshIntelligence(
	runId: string,
	shownLevel: string,
): Promise<{ status: "ok"; view: Report } | { status: "refused" } | Lost> {
	const ran = await pipelineWrite((db, authority) => requestIntelligenceRefresh(db, authority, { runId }));
	if (ran.status !== "ok") return ran.status === "lost" ? lost : { status: "refused" };
	const seat = await organizationSeat();
	if (!seat) return { status: "refused" };
	const db = requestDatabase();
	const view = await readReport(db, seat, level.catch("portfolio").parse(shownLevel), runId);
	return view ? { status: "ok", view } : lost;
}

export async function ratePattern(input: unknown) {
	return pipelineWrite((db, authority) => submitIntelligenceFeedback(db, authority, input));
}
