"use server";

import type { EarlyAccessInvitation } from "@everyfield/contracts/identity";
import { earlyAccessInvitations } from "@/server/identity";
import { z } from "zod";
import { staffViewer } from "./server";

export type EarlyAccessReply =
	| { status: "ok"; invitation: EarlyAccessInvitation }
	| { status: "refused"; code: "closed" | "invalid_input" | "not_found" };

export async function createEarlyAccessInvitation(input: unknown): Promise<EarlyAccessReply> {
	const viewer = await staffViewer();
	if (viewer.status !== "staff") return { status: "refused", code: "closed" };
	try {
		return { status: "ok", invitation: await earlyAccessInvitations().create(viewer.staff, input) };
	} catch (error) {
		if (error instanceof z.ZodError) return { status: "refused", code: "invalid_input" };
		throw error;
	}
}

export async function revokeEarlyAccessInvitation(input: unknown): Promise<EarlyAccessReply> {
	const viewer = await staffViewer();
	if (viewer.status !== "staff") return { status: "refused", code: "closed" };
	try {
		const invitation = await earlyAccessInvitations().revoke(viewer.staff, input);
		return invitation ? { status: "ok", invitation } : { status: "refused", code: "not_found" };
	} catch (error) {
		if (error instanceof z.ZodError) return { status: "refused", code: "invalid_input" };
		throw error;
	}
}
