import { createWikiProducer } from "@everyfield/domain/wiki";
import type { WikiArticle } from "@everyfield/contracts/wiki";
import { readPipelineMetrics } from "@everyfield/domain/people";
import type { PipelineMetrics } from "@everyfield/contracts/people";
import type { PlantFacts } from "@everyfield/contracts/intelligence";
import { requestDatabase } from "@/server/database";
import { viewerActor } from "@/server/request-context";
import type { Activity, DashboardReply, Metrics, OverviewFrame } from "@everyfield/contracts/dashboard";
import type { LaunchReply, Plan } from "@everyfield/contracts/launch";
import type { AssessmentReply, AssessmentView } from "@everyfield/contracts/intelligence";
import type { RequestActor } from "@everyfield/domain/access";
import { dashboardReader } from "@everyfield/domain/dashboard";
import { createAssessments, createFacts } from "@everyfield/domain/intelligence";
import { catchUpReader, createUpNextReader } from "@everyfield/domain/tasks";
import type { CatchUp, UpNext } from "./model.ts";
import { createLaunchReader } from "@everyfield/domain/launch";
import { cache } from "react";
import "server-only";
import type { Loaded } from "./model.ts";
import { type LogWord } from "@everyfield/domain/log";
import { transient } from "../../server/platform/transient.ts";
import { lost } from "@everyfield/contracts/common";

const launch = createLaunchReader();
const assessments = createAssessments();
const readFacts = cache(createFacts().readFacts);
const upNext = createUpNextReader({
	criteria: async (db, authority) => {
		const r = await readFacts(db, authority);
		return r.status === "ok" ? r.value.criteria : null;
	},
});

async function load<T, C extends string>(
	card: LogWord<C>,
	run: (
		db: NonNullable<ReturnType<typeof requestDatabase>>,
		authority: RequestActor,
	) => Promise<DashboardReply<T> | LaunchReply<T> | AssessmentReply<T> | { status: "refused" }>,
): Promise<Loaded<T>> {
	const authority = await viewerActor();
	if (!authority) return lost;
	const db = requestDatabase();
	return transient(
		{ component: "overview", card, outcome: "read_failed" },
		async () => {
			const reply = await run(db, authority);
			return reply.status === "ok" ? { status: "ok", value: reply.value } : { status: "denied" };
		},
		lost,
	);
}

export const loadFrame = cache((): Promise<Loaded<OverviewFrame>> =>
	load("frame", (db, a) => dashboardReader.readAvailableActions(db, a)),
);
export const loadMetrics = cache((): Promise<Loaded<Metrics>> =>
	load("metrics", (db, a) => dashboardReader.readMetrics(db, a)),
);
export const loadActivity = (): Promise<Loaded<Activity>> =>
	load("activity", (db, a) => dashboardReader.readActivity(db, a));
export const loadLaunch = (): Promise<Loaded<Plan>> =>
	load("launch", async (db, a) => {
		const r = await launch.readPlan(db, a);
		return r.status === "ok" ? { status: "ok", value: r.value.plan } : r;
	});
export const loadIntelligence = (): Promise<Loaded<AssessmentView>> =>
	load("intelligence", (db, a) => assessments.readAssessment(db, a, {}));
export const loadUpNext = cache((): Promise<Loaded<UpNext>> => load("up_next", (db, a) => upNext.readUpNext(db, a)));
export const loadCatchUp = (): Promise<Loaded<CatchUp>> =>
	load("catch_up", (db, a) => catchUpReader.readCatchUp(db, a));

export const loadFacts = cache((): Promise<Loaded<PlantFacts>> => load("facts", (db, a) => readFacts(db, a)));
export const loadStages = (today: string) =>
	load<PipelineMetrics["currentStageCounts"], "stages">("stages", async (db, a) => {
		const result = await readPipelineMetrics(db, a, {
			asOf: new Date().toISOString(),
			from: today,
			through: today,
			transition: { from: "interviewed", to: "core_group" },
		});
		return result.status === "ok" ? { status: "ok", value: result.value.currentStageCounts } : { status: "refused" };
	});
const wiki = createWikiProducer();
export const loadPlaybook = () =>
	load<WikiArticle[], "playbook">("playbook", async (db, a) => {
		const r = await wiki.recommendForPhase(db, a, {});
		return r.status === "ok" ? { status: "ok", value: r.value.articles.slice(0, 3) } : { status: "refused" };
	});
