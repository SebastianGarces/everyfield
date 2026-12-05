import "server-only";
import {
	command,
	invitationFor,
	namesFor,
	subjectFacts,
	viewerOf,
	withdrawnInvitationFor,
	type RefusalCode,
	type Reply,
} from "../mount";
import { z } from "zod";
import { viewerZone, ZONE_COOKIE } from "../../../components/viewer-zone";
import type { RelationshipInvitationRead } from "../model";
import { mutatingRoute } from "../../../server/platform/boundary.ts";
import { parseJson } from "../../../server/platform/json.ts";
import { privateNoStore } from "../../../server/platform/cache-control.ts";

const request = z.discriminatedUnion("op", [
	z.strictObject({ op: z.literal("read"), invitationId: z.string().max(200), proof: z.string().max(4096) }),
	z.strictObject({ op: z.literal("respond"), command: z.unknown() }),
]);
const LIMIT = 16384;
const headers = { ...privateNoStore, "Referrer-Policy": "no-referrer" };
const json = (value: unknown, status = 200) => Response.json(value, { status, headers });
const refused = (code: RefusalCode): Reply<never> => ({ status: "refused", code });

const cookieZone = (incoming: Request) => {
	const pair = incoming.headers
		.get("cookie")
		?.split(/;\s*/)
		.find((c) => c.startsWith(`${ZONE_COOKIE}=`));
	let value = pair?.slice(ZONE_COOKIE.length + 1);
	try {
		value = value === undefined ? undefined : decodeURIComponent(value);
	} catch {
		value = undefined;
	}
	return viewerZone(value) ?? "UTC";
};

async function read(invitationId: string, proof: string, deviceZone: string): Promise<RelationshipInvitationRead> {
	const withdrawn = await withdrawnInvitationFor(invitationId, proof);
	if (withdrawn) return { kind: "withdrawn", inviterDescription: withdrawn.inviterDescription };
	const w = await viewerOf();
	if (w.kind === "signed_out") return { kind: "signed_out" };
	if (w.kind !== "viewer") return { kind: "unavailable" };
	const invitation = await invitationFor(w.mount, w.authority, w.viewer, invitationId, proof);
	if (!invitation) return { kind: "unavailable" };
	const p = invitation.pair;
	const [names, facts] = await Promise.all([
		namesFor(w.mount.db, w.viewer, [p.organization.id, p.kind === "discovery" ? p.accountId : p.subject.id]),
		subjectFacts(w.mount.db, w.viewer, deviceZone),
	]);
	return { kind: invitation.status === "expired" ? "expired" : "invitation", invitation, names, zone: facts.zone };
}

async function respond(input: unknown): Promise<Reply<unknown>> {
	const w = await viewerOf();
	if (w.kind !== "viewer") return refused("unavailable");
	return command(w.mount, w.authority, w.viewer.selected, (tx, s, o) =>
		w.mount.adapter["associations.respondInvitation"](tx, s, o, input as never),
	);
}

export const relationshipInvitationRoute = mutatingRoute(async function relationshipInvitationRoute(
	incoming: Request,
): Promise<Response> {
	if (incoming.headers.get("content-type")?.split(";")[0] !== "application/json")
		return json(refused("invalid_input"), 415);
	const text = await incoming.text();
	if (text.length > LIMIT) return json(refused("invalid_input"), 413);
	const raw = parseJson(text);
	if (raw === undefined) return json(refused("invalid_input"), 400);
	const body = request.safeParse(raw);
	if (!body.success) return json(refused("invalid_input"), 400);
	const v = body.data;
	return json(v.op === "read" ? await read(v.invitationId, v.proof, cookieZone(incoming)) : await respond(v.command));
});
