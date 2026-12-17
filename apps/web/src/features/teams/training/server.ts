import type { TeamsReply } from "@everyfield/contracts/teams";
import type { Database } from "@everyfield/db/client";
import { readTeamTraining, trainingReader } from "@everyfield/domain/teams";
import "server-only";
import { outcomeOf } from "@everyfield/contracts/common";
import type { Viewer as Seat } from "../server.ts";
import type { PersonLoad } from "./model.ts";
import { readDb } from "../../../server/platform/tx.ts";

type Authority = Seat["authority"];

async function read<T>(viewer: Seat, run: (db: Database, authority: Authority) => Promise<TeamsReply<T>>) {
	return readDb("training", (db) => run(db, viewer.authority));
}

export const readAssignmentHistory = (viewer: Seat, teamId: string) =>
	read(viewer, (db, authority) => trainingReader.readAssignmentHistory(db, authority, { teamId }));

export async function loadTraining(viewer: Seat, teamId: string) {
	return outcomeOf(await read(viewer, (db, authority) => readTeamTraining(db, authority, teamId)));
}

export async function loadPersonTraining(viewer: Seat, personId: string): Promise<PersonLoad> {
	const [summary, history] = await Promise.all([
		read(viewer, (db, authority) => trainingReader.readPersonTraining(db, authority, { personId })),
		read(viewer, (db, authority) => trainingReader.readTrainingHistory(db, authority, { personId })),
	]);
	const credits = outcomeOf(history);
	return {
		summary: outcomeOf(summary),
		credits: credits.status === "ok" ? { status: "ok", value: credits.value.credits } : credits,
	};
}

export async function readRosterPreview(viewer: Seat, programId: string, personIds: unknown) {
	return outcomeOf(
		await read(viewer, (db, authority) =>
			trainingReader.readRequiredTrainingPreview(db, authority, { programId, personIds }),
		),
	);
}
