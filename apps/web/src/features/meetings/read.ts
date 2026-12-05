import { plantSeat } from "@/server/request-context";
import { outcomeOf } from "@everyfield/contracts/common";
import { listVenuesRequest } from "@everyfield/contracts/meetings";
import { recordId } from "@everyfield/contracts/common";
import { taskReader } from "@everyfield/domain/tasks";
import { attendanceReader, rosterReader, venuesReader } from "@everyfield/domain/meetings";
import { searchPeople } from "@everyfield/domain/people";
import "server-only";
import { z } from "zod";
import { defineReads } from "../../server/platform/reads.ts";
import { readTx } from "../../server/platform/tx.ts";
import { read as readPeople } from "../people/server.ts";
import { readMinistries } from "../teams/server.ts";
import type { Outcome } from "./model.ts";
import { loadCheckIn, loadMeeting, loadReport, outcome, read } from "./server.ts";

const PEOPLE_FOUND = 8;

export const GET = defineReads(plantSeat, "unavailable", (get) => ({
	people: get(
		z.string().trim().max(255),
		async (viewer, query): Promise<Outcome<{ id: string; name: string; detail: string }[]>> =>
			outcomeOf(await readPeople(viewer, (tx, ctx) => searchPeople(tx, ctx, query, PEOPLE_FOUND))),
	),
	ministries: get(z.undefined(), (viewer) => readMinistries(viewer)),
	roster: get(z.strictObject({ meetingId: z.string() }), async (viewer, v) =>
		outcome(await read(viewer, (db, a) => rosterReader.previewRosterImport(db, a, v))),
	),
	venues: get(listVenuesRequest, async (viewer, request) =>
		outcome(await read(viewer, (db, a) => venuesReader.list(db, a, request))),
	),
	venue: get(z.strictObject({ venueId: z.string() }), async (viewer, v) =>
		outcome(await read(viewer, (db, a) => venuesReader.get(db, a, v))),
	),
	meeting: get(z.strictObject({ meetingId: z.string() }), async (viewer, v) => ({
		status: "ok" as const,
		value: await loadMeeting(viewer, v.meetingId),
	})),
	report: get(z.undefined(), async (viewer) => ({ status: "ok" as const, value: await loadReport(viewer) })),
	checkIn: get(z.strictObject({ meetingId: z.string() }), async (viewer, v) => ({
		status: "ok" as const,
		value: await loadCheckIn(viewer, v.meetingId),
	})),
	linkedTasks: get(z.strictObject({ meetingId: recordId }), (viewer, v) =>
		readTx("tasks", async (tx) =>
			outcomeOf(await taskReader.list(tx, viewer.authority, { meetingId: v.meetingId, sort: "created", limit: 3 })),
		),
	),
	evaluations: get(z.strictObject({ meetingId: z.string() }), async (viewer, v) =>
		outcome(await read(viewer, (db, a) => attendanceReader.evaluationHistory(db, a, v))),
	),
}));
