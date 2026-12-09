import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	acceptOfferedSeatInvitationRequest,
	acceptSeatInvitationRequest,
	invitationDescriptionResult,
	residentInvitationDecisionResult,
	respondResidentInvitationRequest,
} from "../../../packages/contracts/src/identity/index.ts";
import {
	acceptOfferedSeatInvitation,
	acceptSeatInvitation,
	readInvitation,
	respondResidentInvitation,
	tabStore,
} from "../../../apps/web/src/features/identity/invitation/client.ts";

const INVITATION = "8d0f5f0e-3f43-4c43-9f0b-4d3f6c2f6a11";
const PLANT = "1f6b0c1e-8a52-4d0e-9a35-2b7c4e1f0d22";
const PROOF = "Synthetic-seat-proof-7Qa!";
const sent: unknown[] = [];
function serve(body: string, status = 200) {
	globalThis.fetch = (async (url: string, init?: RequestInit) => {
		sent.push([init?.method, url, JSON.parse(String(init?.body))]);
		return new Response(body, { status });
	}) as typeof fetch;
}

const pending = invitationDescriptionResult.parse({
	status: "pending",
	invitationId: INVITATION,
	subject: { purpose: "seat", workspace: { kind: "plant", id: PLANT }, role: "member" },
	revision: "1",
	inviterDescription: "Ana Ruiz",
	workspaceName: "Grace Church",
	expiresAt: "2026-12-08T15:00:00.000Z",
	recipientEmail: "uma@example.test",
});
const unavailable = invitationDescriptionResult.parse({ status: "unavailable" });
const reads = [
	{ description: pending, zone: "America/Chicago", session: "signed_out" },
	{ description: pending, zone: "America/Chicago", session: "active", mailDelayed: true },
	{ description: pending, zone: "America/Chicago", session: "pending_domain" },
	{ description: unavailable, zone: "UTC", session: "unavailable" },
];
const declined = residentInvitationDecisionResult.parse({ status: "declined", invitationId: INVITATION });
const replies = [
	{ status: "ok", value: declined },
	{ status: "refused", code: "unauthenticated", retryAt: null },
	{ status: "refused", code: "invitation_rate_limited", retryAt: "2026-12-01T15:30:00.000Z" },
	{ status: "refused", code: "invalid_input", retryAt: null },
];

const seat = acceptSeatInvitationRequest.parse({
	requestKey: "seat-accept-1",
	expectedRevision: "1",
	input: { invitationId: INVITATION, proof: PROOF },
});
const offered = acceptOfferedSeatInvitationRequest.parse({
	requestKey: "seat-accept-offered-1",
	expectedRevision: "1",
	input: { invitationId: INVITATION },
});
const resident = respondResidentInvitationRequest.parse({
	requestKey: "resident-decline-1",
	expectedRevision: "1",
	input: { invitationId: INVITATION, proof: PROOF, decision: "decline" },
});
const residentAccept = respondResidentInvitationRequest.parse({
	requestKey: "resident-accept-1",
	expectedRevision: "1",
	input: {
		invitationId: INVITATION,
		proof: PROOF,
		decision: "accept",
		choices: { shareFoundations: true, shareMilestones: false },
	},
});

type Case = { name: string; run: () => Promise<unknown>; op: unknown; valid: unknown[]; wrong: unknown[] };
const CASES: Case[] = [
	{
		name: "reading an invitation",
		run: () => readInvitation(PROOF),
		op: { op: "read", proof: PROOF },
		valid: reads,
		wrong: [{ description: pending, session: "signed_in" }, { description: pending }],
	},
	{
		name: "accepting a seat invitation",
		run: () => acceptSeatInvitation(seat),
		op: { op: "accept_seat", command: seat },
		valid: replies,
		wrong: [
			{ status: "refused", code: "expired" },
			{ status: "accepted", value: declined },
		],
	},
	{
		name: "accepting an offered seat invitation",
		run: () => acceptOfferedSeatInvitation(offered),
		op: { op: "accept_offered_seat", command: offered },
		valid: replies,
		wrong: [
			{ status: "refused", code: "expired" },
			{ status: "accepted", value: declined },
		],
	},
	{
		name: "answering a resident invitation",
		run: () => respondResidentInvitation(resident),
		op: { op: "respond_resident", command: resident },
		valid: replies,
		wrong: [
			{ status: "refused", code: 3, retryAt: null },
			{ status: "ok", value: declined, mailDelayed: false },
		],
	},
];

for (const c of CASES) {
	test(`${c.name} answers each body the route sends with that body, as on main`, async () => {
		for (const body of c.valid) {
			sent.length = 0;
			serve(JSON.stringify(body));
			assert.deepEqual(await c.run(), body);
			assert.deepEqual(sent, [["POST", "/api/invitation", c.op]]);
		}
	});

	test(`${c.name} throws unavailable for a body that is not JSON or of the wrong shape, as for a failed response`, async () => {
		for (const body of ["<html>Bad gateway</html>", "", "{}", "null", ...c.wrong.map((w) => JSON.stringify(w))]) {
			serve(body);
			await assert.rejects(c.run(), { message: "unavailable" }, body);
		}
		serve(JSON.stringify(c.valid[0]), 502);
		await assert.rejects(c.run(), { message: "unavailable" });
	});
}

const stored = new Map<string, string>();
Object.defineProperty(globalThis, "sessionStorage", {
	configurable: true,
	value: {
		getItem: (key: string) => stored.get(key) ?? null,
		setItem: (key: string, value: string) => void stored.set(key, value),
		removeItem: (key: string) => void stored.delete(key),
	},
});

test("a held seat or resident answer comes back for its own proof, as the tab stored it", () => {
	const heldSeat = { proof: PROOF, workspaceName: "Grace Church", kind: "seat" as const, command: seat };
	tabStore.hold(heldSeat);
	assert.deepEqual(tabStore.held(PROOF), heldSeat);
	assert.equal(tabStore.held("Another-proof"), null);

	for (const command of [resident, residentAccept]) {
		const heldResident = { proof: PROOF, workspaceName: "Hope Network", kind: "resident" as const, command };
		tabStore.hold(heldResident);
		assert.deepEqual(tabStore.held(PROOF), heldResident);
	}

	tabStore.release();
	assert.equal(tabStore.held(PROOF), null);
});

test("a held value that is not JSON or not a held answer reads as nothing held", () => {
	const wrong = [
		"{proof",
		"null",
		JSON.stringify({ proof: PROOF, workspaceName: "Grace Church", kind: "seat" }),
		JSON.stringify({ proof: PROOF, workspaceName: "Grace Church", kind: "seat", command: resident }),
		JSON.stringify({ proof: PROOF, workspaceName: "Grace Church", kind: "invite", command: seat }),
		JSON.stringify({ proof: PROOF, kind: "resident", command: resident }),
	];
	for (const raw of wrong) {
		stored.set("ef-invitation-held", raw);
		assert.equal(tabStore.held(PROOF), null, raw);
	}
});
