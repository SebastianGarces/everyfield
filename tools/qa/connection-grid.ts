import { invitationRefusal, acceptRefusal, endRefusal } from "../../apps/web/src/features/organizations/refusals.ts";
import { sectionUnavailable } from "../../apps/web/src/features/access/port.ts";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../packages/db/node_modules/drizzle-orm/index.js";
import { owner, requestKey, sessionId } from "../../packages/contracts/src/common/index.ts";
import * as Q from "../../packages/contracts/src/organizations/index.ts";
import { RequestActor, liveAccess } from "../../packages/domain/src/access/index.ts";
import { gatedTransaction } from "../../packages/domain/src/operations/writes.ts";
import {
	OrganizationRefusal,
	readHistory,
	readSentInvitations,
} from "../../packages/domain/src/organizations/index.ts";
import type { Multiplication } from "./qa-seed.ts";
import { QA_LOGINS } from "./qa-guard.ts";

const command = (input: unknown, expectedRevision: string) => ({
	input,
	expectedRevision,
	requestKey: requestKey.parse(randomUUID()),
});
export async function checkConnections(m: Multiplication, east: Multiplication["plant"]) {
	const { admin, runtime, organizations: api } = m;
	async function actor(key: keyof typeof QA_LOGINS) {
		const a = await RequestActor.resolve(runtime, sessionId.parse(await m.sessionOf(QA_LOGINS[key])));
		assert(a.status === "active", "inactive persona " + key);
		return a;
	}
	async function setup(plant: Multiplication["plant"], isEast: boolean) {
		const by = await actor(isEast ? "eastOwner" : "owner");
		const ML = await actor(isEast ? "endedResident" : "member2");
		const MB = await actor(isEast ? "signup" : "member");
		for (const a of [ML, MB, by]) {
			const c = a.actor.context;
			assert(
				c.kind === "seat" && c.owner.id === plant.id && c.role === (a === by ? "owner" : "member"),
				"wrong plant seat",
			);
		}
		const lead = await admin.execute(sql`WITH leadership AS (
			INSERT INTO team_role (plant_id,team_id,name,leadership,sort_order)
			SELECT plant_id,id,'Welcome lead',true,10 FROM team WHERE plant_id=${plant.id} AND name='Hospitality'
			RETURNING id,plant_id)
		INSERT INTO team_tenure(plant_id,role_id,person_id,started_on)
		SELECT l.plant_id,l.id,p.id,current_date FROM leadership l JOIN person p ON p.plant_id=l.plant_id
		WHERE p.linked_account_id=${ML.actor.accountId} RETURNING role_id`);
		assert.equal(lead.rows.length, 1, "team leadership");
		const selected = owner.parse(plant);
		const scope = { plant };
		const state = async () => {
			const history = await readHistory(runtime, by, scope);
			assert(history.status === "available" && history.items.length > 0, "owner history missing");
			const sent = await readSentInvitations(
				runtime,
				by,
				{
					kind: "plant",
					selected,
					accountId: by.actor.accountId,
					session: by.session,
					access: liveAccess(by),
					canManage: true,
				},
				scope,
			);
			return { history, sent };
		};
		const network = await m.organizationRow("sending_network", isEast ? "East Network (QA)" : "Harvest Network (QA)");
		const link = (await state()).history.activeRelationships.find((r) => r.pair.organization.id === network.id);
		assert(link, "missing network connection");
		const revision = String(
			(await admin.execute(sql`SELECT revision FROM plant WHERE id=${plant.id}`)).rows[0]!.revision,
		);
		async function invitation(label: string) {
			const name = label + (isEast ? " East" : " West");
			const organization = await m.organizationRow("sending_network", name);
			const recipientEmail = randomUUID() + "@example.test";
			await m.seatRow(await m.account(name, recipientEmail), organization.id, "owner", name);
			return Q.inviteRelationshipRequest.parse(
				command({ pair: { kind: "plant", subject: plant, organization }, recipientEmail }, revision),
			);
		}
		const pending = await invitation("Pending partner");
		const sent = await gatedTransaction(runtime, (tx) => api["associations.invite"](tx, by.session, selected, pending));
		assert(
			(await state()).sent.pending.some((i) => i.invitationId === sent.invitationId),
			"missing pending request",
		);
		const invite = await invitation("New partner");
		const accept = Q.answerReceivedInvitationRequest.parse(
			command({ invitationId: sent.invitationId, decision: "accept" }, sent.revision),
		);
		const end = Q.endRelationshipRequest.parse(
			command({ relationshipId: link.id, pair: link.pair, confirmed: true, reason: null }, link.revision),
		);
		return { by, ML, MB, state, scope, invite, accept, end };
	}
	const west = await setup(m.plant, false);
	const eastPlant = await setup(east, true);
	const shared = {
		OM: await actor("graceStaff"),
		RD: await actor("graceDirector"),
		DS: await actor("discovery"),
		RS: await actor("resident"),
		TR: await actor("triage"),
	};
	for (const [source, other, direction] of [
		[west, eastPlant, "west"],
		[eastPlant, west, "east"],
	] as const) {
		const actors = { ...shared, ML: source.ML, MB: source.MB, XT: source.by };
		for (const [role, a] of Object.entries(actors)) {
			for (const row of ["01", "02", "03", "04"]) {
				if (row === "04" && (role === "OM" || role === "RD")) continue;
				// D-4415: Members read their own history. Only foreign history must be refused.
				const target = role === "XT" || (row === "04" && (role === "ML" || role === "MB")) ? other : source;
				let step = "owner baseline";
				let result = "";
				let passed = false;
				try {
					const before = await Promise.all([source.state(), other.state()]);
					step = "P0 foreign history returned";
					const foreign = await readHistory(runtime, a, other.scope);
					assert.deepEqual(foreign, { status: "unavailable" });
					if (role === "ML" || role === "MB" || role === "XT") {
						step = "own history missing or includes another plant";
						const own = await readHistory(runtime, a, source.scope);
						assert(
							own.status === "available" && own.items.length && !JSON.stringify(own).includes(other.scope.plant.id),
						);
					}
					step = "refusal";
					if (row === "04") {
						step = "P0 history returned";
						const page = await readHistory(runtime, a, target.scope);
						assert.deepEqual(page, { status: "unavailable" });
						step = "friendly refusal";
						assert.match(sectionUnavailable, /not available/);
						result = sectionUnavailable;
					} else {
						const selected = a.actor.context.owner;
						try {
							await gatedTransaction(runtime, async (tx) => {
								assert(await RequestActor.claimWrite(tx, a.session, selected), "inactive seat");
								if (row === "01")
									return api["associations.invite"](tx, a.session, selected, {
										...target.invite,
										requestKey: requestKey.parse(randomUUID()),
									});
								if (row === "02")
									return api["associations.acceptInvitation"](tx, a.session, selected, {
										...target.accept,
										requestKey: requestKey.parse(randomUUID()),
									});
								return api["associations.end"](tx, a.session, selected, {
									...target.end,
									requestKey: requestKey.parse(randomUUID()),
								});
							});
							step = "P0 action succeeded";
							assert.fail(step);
						} catch (e) {
							if (!(e instanceof OrganizationRefusal && e.code === "unavailable")) throw e;
							step = "friendly refusal";
							result = row === "01" ? invitationRefusal(e.code) : row === "02" ? acceptRefusal : endRefusal;
							assert.match(
								result,
								row === "01"
									? /invitation was not sent/
									: row === "02"
										? /no longer be answered/
										: /connection did not end/,
							);
						}
					}
					step = "owner state changed";
					assert.deepEqual(await Promise.all([source.state(), other.state()]), before);
					passed = true;
				} catch (e) {
					result = step + " " + (e instanceof OrganizationRefusal ? e.code : e instanceof Error ? e.name : "error");
				}
				console.log("CONN_RESULT " + JSON.stringify({ id: "CONN." + row + "." + role, direction, result, passed }));
			}
		}
	}
}
