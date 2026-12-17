import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { mount } from "../evry/fake-dom.mts";

const { InvitationScreen } = await import("../../../apps/web/src/features/identity/invitation/InvitationScreen.tsx");
const organization = { kind: "organization", id: randomUUID(), organizationKind: "sending_church" };
const personId = randomUUID();
const invitationId = randomUUID();
const description = {
	status: "pending",
	invitationId,
	revision: "1",
	subject: { purpose: "residency_link", organization, personId },
	workspaceName: "Grace Austin",
	inviterDescription: "Luis",
	recipientEmail: "casey@example.test",
	expiresAt: "2027-01-03T00:00:00.000Z",
};

async function openInvitation(session: "signed_out" | "active", reply?: object) {
	const storage = new Map([["ef-invitation-proof", "example"]]);
	Object.assign(globalThis, {
		location: new URL("https://app.example.test/invitation"),
		sessionStorage: {
			getItem: (key: string) => storage.get(key) ?? null,
			setItem: (key: string, value: string) => storage.set(key, value),
			removeItem: (key: string) => storage.delete(key),
		},
		fetch: async (_url: string, init: { body: string }) => {
			const { op } = JSON.parse(init.body);
			if (op === "read") return Response.json({ description, zone: "UTC", session });
			assert.equal(op, "respond_resident");
			return Response.json(reply);
		},
	});
	return mount(InvitationScreen, {});
}

test("INV-residency: signed-out visitors must sign in before accepting", async () => {
	const screen = await openInvitation("signed_out");
	assert.match(screen.text(), /Sign in to answer/);
	assert.doesNotMatch(screen.text(), /Accept and join/);
	await screen.unmount();
});

test("INV-residency: a refused resident invitation explains the account cannot accept", async () => {
	const screen = await openInvitation("active", { status: "refused", code: "invitation_unavailable", retryAt: null });
	await screen.click("Accept and join");
	assert.match(screen.text(), /This invitation can't be accepted with this account/);
	await screen.unmount();
});

test("INV-residency: the invited resident sees the organization they joined", async () => {
	const screen = await openInvitation("active", {
		status: "ok",
		value: {
			status: "accepted",
			invitationId,
			organization,
			personId,
			linkId: randomUUID(),
			consentRevision: "1",
			choices: { shareFoundations: false, shareMilestones: true },
		},
	});
	await screen.click("Accept and join");
	assert.match(screen.text(), /You joined the residency at Grace Austin/);
	await screen.unmount();
});
