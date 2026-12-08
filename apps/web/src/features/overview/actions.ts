"use server";

import { requestDatabase } from "@/server/database";
import { plantSeat, viewerActor } from "@/server/request-context";
import type { WriteTx } from "@everyfield/domain/access";
import { dashboardWriter } from "@everyfield/domain/dashboard";
import { withTaskWrite, type TaskContext, type TaskReply, type TaskWriter } from "@everyfield/domain/tasks";
import { tasksMount } from "../tasks/mount.ts";
import { guardedWrite } from "../../server/platform/tx.ts";
import { transient } from "../../server/platform/transient.ts";

export async function dismissPrompt(prompt: unknown): Promise<{ status: "ok" | "failed" }> {
	const authority = await viewerActor();
	if (!authority) return { status: "failed" };
	const db = requestDatabase();
	return transient(
		{ component: "overview", outcome: "dismiss_failed" },
		async () => {
			const reply = await dashboardWriter.dismissPrompt(db, authority, { prompt });
			return { status: reply.status === "ok" ? "ok" : "failed" };
		},
		{ status: "failed" },
	);
}

async function taskWrite<T>(run: (writer: TaskWriter, tx: WriteTx, context: TaskContext) => Promise<TaskReply<T>>) {
	const seat = await plantSeat();
	if (!seat) return { status: "failed" as const, code: "unavailable" as const };
	const mount = tasksMount();
	return guardedWrite("overview", async () => {
		const reply = await withTaskWrite(mount.db, seat.authority, (tx, ctx) => run(mount.writer, tx, ctx));
		return reply.status === "ok"
			? { status: "ok" as const, value: reply.value }
			: { status: "failed" as const, code: reply.error.code };
	});
}

export async function answerUpNext(requestKey: string, stepKey: string, answer: unknown) {
	return taskWrite((w, tx, ctx) => w.answerUpNext(tx, ctx, { requestKey, input: { stepKey, answer } }));
}

export async function dismissPhaseReady(requestKey: string, phase: number) {
	return taskWrite((w, tx, ctx) => w.dismissPhaseReady(tx, ctx, { requestKey, input: { phase } }));
}

export async function answerCatchUp(requestKey: string, stepKeys: unknown, answer: unknown) {
	return taskWrite((w, tx, ctx) => w.answerCatchUp(tx, ctx, { requestKey, input: { stepKeys, answer } }));
}

export async function dismissCatchUp(requestKey: string) {
	return taskWrite((w, tx, ctx) => w.dismissCatchUp(tx, ctx, { requestKey, input: {} }));
}
