import "server-only";
import { z } from "zod";
import { requestDatabase } from "@/server/database";
import { viewerActor } from "@/server/request-context";
import { defineReads } from "../../../server/platform/reads.ts";
import { readLeaderReminder } from "./reminder.ts";

export const GET = defineReads(viewerActor, "access_denied", (get) => ({
	leaders: get(z.string(), async (authority, context) => ({
		status: "ok" as const,
		value: await readLeaderReminder(requestDatabase(), authority, context),
	})),
}));
