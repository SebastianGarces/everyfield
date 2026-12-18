import "../platform/setup.mts";
import assert from "node:assert/strict";
import { sql } from "../../../packages/db/src/query.ts";
import { after } from "node:test";
import { church } from "../intelligence/assessment-church.mts";
import { accountId, tenantId } from "../../../packages/contracts/src/common/index.ts";
import { fixture } from "../identity/invitations-support.mts";
import { APP_ORIGIN, appCookie, appModule, closeAppPools, inRequest, useApp } from "../target/wp-056/security-web.mts";

const world = await church("guest");
export const f = await fixture({ database: world.database });
after(async () => {
	await closeAppPools();
	await f.close();
});
process.env.VERCEL = "1";
useApp(f.runtimeUrl);
await world.release("methodology-2026.11");
const plant = await world.plant("Harbor Plant");
export const w = { kind: "plant" as const, id: tenantId.parse(plant.id) };
const sender = { ...plant.owner, id: accountId.parse(plant.owner.id) };
const recipient = await f.account("active", "sebastian@everyfield.app");
const invitation = await f.invitation({ w, sender, recipient });
assert.deepEqual(
	f.effects.map((m) => m.to),
	[recipient.email],
);
export const owner = { cookie: await appCookie(f.admin, sender.session) };
export const guest = { cookie: await appCookie(f.admin, recipient.session) };
export const authority = () => f.actor(sender.session);
const { invitationRoute } = await appModule<
	typeof import("../../../apps/web/src/features/identity/invitation/handler.ts")
>("features/identity/invitation/handler.ts");
const { getViewer } =
	await appModule<typeof import("../../../apps/web/src/server/request-context.ts")>("server/request-context.ts");

// Keep the same verified recipient from the mail landing through every attempted action.
export function asGuest<T>(attempt: () => Promise<T>) {
	return inRequest(guest, async () => {
		const viewer = await getViewer();
		assert.ok(viewer.status === "active" && viewer.accountId === recipient.id && viewer.verified && !viewer.people);
		return attempt();
	});
}

export async function openInvitation() {
	const response = await asGuest(() =>
		invitationRoute(
			new Request(APP_ORIGIN + "/api/invitation", {
				method: "POST",
				headers: { "x-vercel-forwarded-for": "127.0.0.41", "content-type": "application/json", origin: APP_ORIGIN },
				body: JSON.stringify({ op: "read", proof: invitation.proof }),
			}),
		),
	);
	assert.equal(response.status, 200);
	const read = await response.json();
	assert.partialDeepStrictEqual(read, {
		session: "active",
		fit: { fit: "recipient" },
		description: {
			status: "pending",
			invitationId: invitation.result.invitation.invitationId,
			recipientEmail: recipient.email,
			subject: { purpose: "seat", workspace: w },
		},
	});
	return read;
}
export async function pending() {
	const offer = (await f.invitations.offered(recipient.session))?.offer;
	assert.ok(offer?.status === "pending" && offer.invitationId === invitation.result.invitation.invitationId);
	assert.deepEqual((await f.admin.execute(sql`SELECT role FROM seat WHERE account_id=${recipient.id}`)).rows, []);
}
