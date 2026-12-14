import "server-only";
import { z } from "zod";
import { requestDatabase } from "@/server/database";
import { viewerActor } from "@/server/request-context";
import { defineReads } from "../../../server/platform/reads.ts";
import { readReminders } from "./reminder.ts";

export const GET = defineReads(viewerActor, "access_denied", (get) => ({
	panel: get(z.string(), async (authority, context) => ({
		status: "ok" as const,
		value: await readReminders(requestDatabase(), authority, context),
	})),
}));
