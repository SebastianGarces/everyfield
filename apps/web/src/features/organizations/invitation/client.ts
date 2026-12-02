import type { OrganizationOperations as Ops } from "@everyfield/contracts/organizations";
import { z } from "zod";
import { relationshipInvitationRead, replyOf } from "../model.ts";

type Respond = Ops["associations.respondInvitation"];
const respondReply = replyOf(z.custom<Respond["output"]>());

async function post<T>(schema: z.ZodType<T>, body: unknown): Promise<T> {
	const response = await fetch("/api/connections/invitation", {
		method: "POST",
		credentials: "same-origin",
		cache: "no-store",
		headers: { "content-type": "application/json" },
		body: JSON.stringify(body),
	});
	if (!response.ok) throw new Error("unavailable");
	const parsed = schema.safeParse(await response.json().catch(() => undefined));
	if (!parsed.success) throw new Error("unavailable");
	return parsed.data;
}

export const readRelationshipInvitation = (invitationId: string, proof: string) =>
	post(relationshipInvitationRead, { op: "read", invitationId, proof });
export const respondRelationshipInvitation = (command: Respond["input"]) =>
	post(respondReply, { op: "respond", command });
