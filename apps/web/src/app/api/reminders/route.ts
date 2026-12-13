import { z } from "zod";
import { phoneEnabled, phoneTask, setPhone } from "@everyfield/domain/notifications";
import { viewerActor } from "@/server/request-context";
import { requestDatabase } from "@/server/database";
import { mutatingRoute, safeResponse, loggedRoute, privateHeaders } from "@/server/platform/boundary";
import { pushKeys } from "@/features/notifications/push";

export const POST = mutatingRoute(async (request: Request) => {
	const actor = await viewerActor();
	const context = actor?.actor.context;
	if (!actor || context?.kind !== "seat" || context.owner.kind !== "plant" || context.role !== "owner")
		return safeResponse({}, 403);
	const db = requestDatabase();
	const input = await request.json().catch(() => null);
	if (!input) return safeResponse({}, 400);
	if (input.receive) {
		const id = z.uuid().safeParse(input.receive);
		return safeResponse({ show: id.success && !!(await phoneTask(db, actor, id.data, true)) });
	}
	if (input.account !== actor.actor.accountId) return safeResponse({}, 403);
	if (input.action === "check")
		return safeResponse({
			enabled: await phoneEnabled(db, actor, input.subscription),
			publicKey: pushKeys().publicKey,
		});
	const result = await setPhone(db, actor, {
		requestKey: crypto.randomUUID(),
		subscription: input.subscription,
		enabled: input.enabled,
	});
	return result.status === "ok" ? safeResponse({ enabled: result.value }) : safeResponse({}, 400);
});

export const GET = loggedRoute(async (request: Request) => {
	const actor = await viewerActor();
	const id = z.uuid().safeParse(new URL(request.url).searchParams.get("open"));
	const task = actor && id.success ? await phoneTask(requestDatabase(), actor, id.data, false) : null;
	return new Response(null, {
		status: 303,
		headers: { ...privateHeaders, Location: task ? `/tasks?task=${task}` : "/home" },
	});
});
