import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { respondInvitationRequest } from "../../../packages/contracts/src/organizations/index.ts";
import {
	readRelationshipInvitation,
	respondRelationshipInvitation,
} from "../../../apps/web/src/features/organizations/invitation/client.ts";

const INVITATION = "8d0f5f0e-3f43-4c43-9f0b-4d3f6c2f6a11";
const PROOF = "Synthetic-relationship-proof-4Kd!";
const sent: unknown[] = [];
function serve(body: string, status = 200) {
	globalThis.fetch = (async (url: string, init?: RequestInit) => {
		sent.push([init?.method, url, JSON.parse(String(init?.body))]);
		return new Response(body, { status });
	}) as typeof fetch;
}

const pair = {
	kind: "plant",
	subject: { kind: "plant", id: "p-1" },
	organization: { kind: "organization", id: "o-1" },
};
const names = { "o-1": "Name o-1", "p-1": "Name p-1" };
const reads = [
	{ kind: "signed_out" },
	{ kind: "unavailable" },
	{
		kind: "invitation",
		invitation: {
			invitationId: INVITATION,
			revision: "1",
			pair,
			inviterDescription: "Ana",
			expiresAt: "2026-12-01T00:00:00.000Z",
		},
		names,
		zone: "America/Chicago",
	},
	{
		kind: "expired",
		invitation: { status: "expired", pair, inviterDescription: "Ana", expiredAt: "2026-11-01T00:00:00.000Z" },
		names,
		zone: "America/Chicago",
	},
];
const replies = [
	{ status: "ok", value: { status: "accepted" } },
	{ status: "ok", value: { status: "declined", invitationId: INVITATION }, mailDelayed: true },
	{ status: "refused", code: "unavailable" },
	{ status: "refused", code: "invalid_input" },
	{ status: "refused", code: "stale_revision" },
];
const command = respondInvitationRequest.parse({
	requestKey: "relationship-respond-1",
	expectedRevision: "1",
	input: { invitationId: INVITATION, proof: PROOF, decision: "accept" },
});

type Case = { name: string; run: () => Promise<unknown>; op: unknown; valid: unknown[]; wrong: unknown[] };
const CASES: Case[] = [
	{
		name: "reading a relationship invitation",
		run: () => readRelationshipInvitation(INVITATION, PROOF),
		op: { op: "read", invitationId: INVITATION, proof: PROOF },
		valid: reads,
		wrong: [{ kind: "pending" }, { ...reads[2], names: { "o-1": 7 } }, { ...reads[2], zone: null }],
	},
	{
		name: "answering a relationship invitation",
		run: () => respondRelationshipInvitation(command),
		op: { op: "respond", command },
		valid: replies,
		wrong: [
			{ status: "refused", code: "expired" },
			{ status: "refused" },
			{ status: "ok", value: {}, mailDelayed: "yes" },
		],
	},
];

for (const c of CASES) {
	test(`${c.name} answers each body the route sends with that body, as on main`, async () => {
		for (const body of c.valid) {
			sent.length = 0;
			serve(JSON.stringify(body));
			assert.deepEqual(await c.run(), body);
			assert.deepEqual(sent, [["POST", "/api/connections/invitation", c.op]]);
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
