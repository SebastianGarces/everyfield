import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import { appModule, inRequest, closeAppPools } from "../../integration/target/wp-056/security-web.mts";
import { openSeedEnvironment } from "../seed-env.mts";
import { BASE } from "../setup.mjs";

await import(createRequire(new URL("../../../packages/domain/package.json", import.meta.url)).resolve("tsx/esm"));

const command = (input, expectedRevision = "1") => ({ requestKey: randomUUID(), expectedRevision, input });

export async function guestChecks(t, data, invitation) {
	const env = await openSeedEnvironment(BASE);
	t.after(async () => {
		await closeAppPools();
		await env.close();
	});
	assert.equal(env.schema, data.schema);
	env.configureServerActions();
	const settings = await appModule("features/settings/actions.ts");
	const { runSeatCommand } = await appModule("features/identity/seats/actions.ts");
	const org = await appModule("features/organizations/actions.ts");
	const { runOnboardingCommand } = await appModule("features/onboarding/actions.ts");
	const { guest, seats, plants, organizations } = data;
	const plant = { kind: "plant", id: plants.harvestPoint };
	const network = { kind: "organization", id: organizations.network, organizationKind: "sending_network" };
	const pair = { kind: "plant", subject: plant, organization: network };
	const rows = async (query) => (await env.admin.execute(query)).rows;
	const state = async () => ({
		plants: await rows(sql`SELECT id,name,timezone,revision FROM plant ORDER BY id`),
		deletions: await rows(
			sql`SELECT plant_id,state,request_revision,cancel_until FROM lifecycle_witness WHERE kind='plant' ORDER BY id`,
		),
		seats: await rows(
			sql`SELECT id,account_id,role,ended_at,revision FROM seat WHERE plant_id=${plant.id} ORDER BY id`,
		),
		invitations: await rows(
			sql`SELECT id,purpose,state,revision,resent_at FROM invitation WHERE tenant_id=${plant.id} ORDER BY id`,
		),
		mail: await rows(sql`SELECT id,state FROM mail WHERE tenant_id=${plant.id} ORDER BY id`),
		links: await rows(
			sql`SELECT id,plant_id,sending_church_id,organization_id,ended_at,revision,consent_revision,share_people,share_wiki FROM affiliation ORDER BY id`,
		),
		consent: await rows(sql`SELECT relationship_id,share_pipeline_totals,revision FROM pipeline_sharing ORDER BY id`),
	});
	const before = await state();
	const profile = before.plants.find((p) => p.id === plant.id);
	assert.equal(profile.timezone, "America/Chicago");
	assert.equal(
		before.deletions.some((d) => d.plant_id === plant.id),
		false,
	);
	const member = before.seats.find((s) => s.account_id === seats.harvestPointMember.accountId);
	assert.equal(member.role, "member");
	assert.equal(member.ended_at, null);
	const target = { seatId: member.id, expectedRole: "member" };
	const offer = before.invitations.find((i) => i.purpose === "seat");
	assert.equal(offer.state, "pending");
	assert.equal(before.invitations.find((i) => i.id === guest.incoming).state, "pending");
	const active = before.links.filter((a) => !a.ended_at && a.organization_id === network.id);
	const link = active.find((a) => a.plant_id === plant.id);
	const church = active.find((a) => a.sending_church_id === organizations.grace);
	assert.equal(link.share_people, true);
	assert.equal(link.share_wiki, false);
	assert.equal(before.consent.find((c) => c.relationship_id === church.id)?.share_pipeline_totals ?? false, false);
	const edit = (input) => command({ plant, ...input }, profile.revision);
	const seat = (op, input) => runSeatCommand(op, command({ ...target, ...input }, member.revision));
	const manage = (op) => runSeatCommand(op, command({ invitationId: offer.id }, offer.revision));
	const share = (category, enabled) =>
		org.saveSharing(
			command(
				{
					plant,
					organization: network,
					relationshipId: link.id,
					category,
					enabled,
					expectedConsentRevision: link.consent_revision,
				},
				link.revision,
			),
		);
	const actions = [
		[
			"PLNT.01.GU",
			() =>
				runOnboardingCommand(
					"createPlant",
					command({ name: "Guest Church", timeZone: "America/Chicago", confirmed: true }),
				),
		],
		[
			"PLNT.03.GU profile",
			() => settings.saveChurch(edit({ changes: [{ kind: "profile", patch: { name: "Guest Church" } }] })),
			"access_denied",
		],
		[
			"PLNT.03.GU time zone",
			async () => {
				const timeZone = "America/New_York";
				const preview = await inRequest(seats.harvestPointOwner, () =>
					settings.previewPlantTimezone({ plant, timeZone }),
				);
				assert.equal(preview.status, "ok");
				return settings.setPlantTimezone(
					command({ plant, timeZone, previewId: preview.value.previewId }, preview.value.expectedRevision),
				);
			},
			"access_denied",
		],
		["PLNT.04.GU", () => settings.requestWorkspaceDeletion(edit({ confirmed: true })), "access_denied"],
		["PLNT.05.GU", () => settings.cancelWorkspaceDeletion("1"), "proof_invalid"],
		["SEAT.02.GU", () => seat("appointAdmin", { to: "admin" })],
		["SEAT.03.GU", () => seat("remove", { handoffs: [] })],
		[
			"SINV.01.GU",
			() =>
				runSeatCommand(
					"invite",
					command({ workspace: plant, recipientEmail: "sebastian@vertical.family", role: "member" }, profile.revision),
				),
		],
		["SINV.02.GU", () => manage("resend")],
		["SINV.03.GU", () => manage("revoke")],
		[
			"SINV.05.GU",
			async () => {
				const response = await invitation.request.post(BASE + "/api/invitation", {
					headers: { origin: BASE },
					data: { op: "accept_offered_seat", command: command({ invitationId: offer.id }, offer.revision) },
				});
				assert.equal(response.status(), 200);
				return response.json();
			},
			"unauthenticated",
		],
		[
			"CONN.01.GU",
			() =>
				org.inviteAssociation(
					command(
						{
							pair: {
								...pair,
								organization: { kind: "organization", organizationKind: "sending_church", id: organizations.cedar },
							},
							recipientEmail: seats.cedarOwner.email,
						},
						profile.revision,
					),
				),
		],
		["CONN.02.GU", () => org.answerReceivedInvitation(command({ invitationId: guest.incoming, decision: "accept" }))],
		[
			"CONN.03.GU",
			() => org.endConnection(command({ pair, relationshipId: link.id, confirmed: true, reason: null }, link.revision)),
		],
		["SHAR.02.GU on", () => share("wiki", true)],
		["SHAR.02.GU off", () => share("people", false)],
		[
			"SHAR.03.GU",
			() => org.savePipelineConsent(command({ relationshipId: church.id, sharePipelineTotals: true }, church.revision)),
		],
	];
	async function scheduled() {
		const d = guest.deletion;
		const witness = async () => (await state()).deletions.find((row) => row.plant_id === d.plant.id);
		if (!(await witness())) {
			const result = await inRequest({ cookie: d.cookie }, () =>
				settings.requestWorkspaceDeletion(command({ plant: d.plant, confirmed: true }, d.revision)),
			);
			assert.equal(result.status, "ok");
		}
		const row = await witness();
		assert.equal(row.state, "pending_deletion");
		assert.ok(row.cancel_until);
		assert.equal(row.request_revision, "1");
	}
	async function attempt(run, code = "unavailable") {
		const jar = await invitation.context().cookies(BASE);
		const cookie = jar.map((c) => c.name + "=" + c.value).join("; ");
		const response = await inRequest({ cookie }, run);
		const reply = response.reply ?? response;
		assert.equal(reply.status, "refused");
		assert.equal(reply.error?.code ?? reply.code, code);
		if (reply.error) assert.deepEqual(reply.error.details, {});
		assert.doesNotMatch(
			JSON.stringify(response),
			/Harvest Point|Mia Torres|Dana Ortiz|Hill Country Network|Gulf Coast Network|Grace Austin|sebastian@|Marcus Hill/i,
		);
	}
	return { state, actions, scheduled, attempt };
}
