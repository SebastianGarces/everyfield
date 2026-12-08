import { getViewer } from "@/server/request-context";
import "server-only";
import { describeInvitationRequest, invitationDescriptionResult } from "@everyfield/contracts/identity";
import { z } from "zod";
import { invitationService } from "@/server/invitations";
import { requestMailDelay } from "@/server/switches";
import { answer, refused, type Reply } from "../server";
import { workspaceZoneOf } from "../../organizations/mount";
import type { InvitationRead } from "./model";
import { mutatingRoute } from "../../../server/platform/boundary.ts";
import { parseJson } from "../../../server/platform/json.ts";
import { privateNoStore } from "../../../server/platform/cache-control.ts";

const request = z.discriminatedUnion("op", [
	z.strictObject({ op: z.literal("read"), proof: z.string() }),
	z.strictObject({ op: z.literal("accept_seat"), command: z.unknown() }),
	z.strictObject({ op: z.literal("accept_offered_seat"), command: z.unknown() }),
	z.strictObject({ op: z.literal("respond_resident"), command: z.unknown() }),
]);
const headers = { ...privateNoStore, "Referrer-Policy": "no-referrer" };
const json = (value: unknown, status = 200) => Response.json(value, { status, headers });

async function read(proof: string): Promise<InvitationRead> {
	const service = invitationService();
	const input = describeInvitationRequest.safeParse({ proof });
	const [description, session] = await Promise.all([
		input.success
			? service.describe(input.data)
			: Promise.resolve(invitationDescriptionResult.parse({ status: "unavailable" })),
		getViewer(),
	]);
	const subject = description.status === "pending" ? description.subject : null;
	const zone = subject
		? await workspaceZoneOf(
				subject.purpose === "seat"
					? subject.workspace
					: subject.purpose === "residency_link"
						? subject.organization
						: subject.pair.organization,
			)
		: "UTC";
	if (session.status === "unauthenticated") return { description, zone, session: "signed_out" };
	const fit =
		description.status === "pending" && input.success ? await service.fit(session.sessionId, input.data) : null;
	return { description, zone, session: session.status, ...(fit ? { fit } : {}), ...(await requestMailDelay()) };
}

async function asSelf(call: (sessionId: string) => Promise<unknown>): Promise<Reply> {
	const session = await getViewer();
	if (session.status === "unauthenticated") return refused("unauthenticated");
	return answer(() => call(session.sessionId));
}

export const invitationRoute = mutatingRoute(async function invitationRoute(incoming: Request): Promise<Response> {
	if (incoming.headers.get("content-type")?.split(";")[0] !== "application/json")
		return json(refused("invalid_input"), 415);
	const text = await incoming.text();
	if (text.length > 24576) return json(refused("invalid_input"), 413);
	const raw = parseJson(text);
	if (raw === undefined) return json(refused("invalid_input"), 400);
	const body = request.safeParse(raw);
	if (!body.success) return json(refused("invalid_input"), 400);
	const service = invitationService();
	const v = body.data;
	if (v.op === "read") return json(await read(v.proof));
	return json(
		await asSelf((session) =>
			v.op === "accept_seat"
				? service.accept(session, v.command)
				: v.op === "accept_offered_seat"
					? service.acceptOffered(session, v.command)
					: service.respondResident(session, v.command),
		),
	);
});
