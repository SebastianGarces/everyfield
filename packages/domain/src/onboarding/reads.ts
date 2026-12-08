import "server-only";
import type { Database } from "@everyfield/db/client";
import { and, eq, sql } from "@everyfield/db/query";
import * as t from "@everyfield/db/tables";
import type { SessionResult } from "@everyfield/contracts/identity";
import type { OnboardingProducer } from "@everyfield/contracts/onboarding/server";
import type { RequestActor } from "../access/index.ts";
import { OnboardingReadContext, readReply } from "./core.ts";
import { plantEntry } from "./setup.ts";
import { readPlantSetupComplete } from "../identity/reads.ts";
import type { WriteTx } from "../access/session.ts";
import { gatedTransaction } from "../operations/writes.ts";

export type RawEntry =
	| { kind: "signed_out" }
	| { kind: "confirm_email" }
	| { kind: "start"; offer: "planter" | "discovery" | "either"; accountRevision: string }
	| { kind: "plant"; plantName: string | null; resume: unknown }
	| { kind: "discovery"; profile: unknown }
	| { kind: "organization" }
	| { kind: "organization_name"; organization: "sending_church" | "network" }
	| {
			kind: "elsewhere";
			reason: "member" | "member_waiting" | "organization" | "unavailable" | "church_deletion" | "church_closed";
	  };

export async function readOnboardingEntry(
	db: Database,
	producer: OnboardingProducer<WriteTx>,
	s: SessionResult,
	authority: RequestActor | null,
	verified: boolean,
): Promise<RawEntry> {
	if (s.status === "unauthenticated") return { kind: "signed_out" };
	const context = authority?.actor.context;
	if (s.status === "active" && !context) return { kind: "elsewhere", reason: "unavailable" };
	if (authority && context?.kind === "seat") {
		const w = context.owner;
		if (w.kind !== "plant") return { kind: "elsewhere", reason: "organization" };
		if (context.role !== "owner")
			return {
				kind: "elsewhere",
				reason: (await readPlantSetupComplete(db, authority.session, w)) ? "member" : "member_waiting",
			};
		const entry = await readReply(() => plantEntry(db, new OnboardingReadContext(authority)));
		if (entry.status !== "ok" || entry.value.resume.status !== "available")
			return { kind: "elsewhere", reason: "member" };
		return { kind: "plant", plantName: entry.value.plantName, resume: entry.value.resume };
	}
	let converted = false;
	if (authority) {
		const profile = await gatedTransaction(db, (tx) =>
			producer.getDiscoveryProfile(tx, new OnboardingReadContext(authority), {}),
		);
		if (profile.status === "ok" && profile.value.status === "active")
			return { kind: "discovery", profile: profile.value.profile };
		converted = profile.status === "ok" && profile.value.status === "converted";
	}
	const [row] = await db
		.select({
			state: t.account.registration_state,
			kind: t.account.registration_kind,
			organizationName: t.account.registration_organization_name,
			revision: t.account.revision,
			closed: sql<string | null>`(SELECT s.role FROM seat s JOIN lifecycle_witness w ON w.kind='plant'
				AND w.opaque_subject_id=s.plant_id AND w.state <> 'cancelled'
				WHERE s.account_id=account.id AND s.ended_at IS NULL LIMIT 1)`,
		})
		.from(t.account)
		.where(
			and(
				eq(t.account.id, s.accountId),
				sql`EXISTS(SELECT FROM live_session(${s.sessionId}::uuid) l WHERE l.account_id=${t.account.id})`,
			),
		);
	if (!row) return { kind: "elsewhere", reason: "unavailable" };
	if (authority && row.closed)
		return { kind: "elsewhere", reason: row.closed === "owner" ? "church_deletion" : "church_closed" };
	if (converted) return { kind: "elsewhere", reason: "unavailable" };
	if (!verified) return { kind: "confirm_email" };
	if (row.state === "active") return { kind: "start", offer: "either", accountRevision: String(row.revision) };
	if (row.kind === "planter") return { kind: "start", offer: "planter", accountRevision: String(row.revision) };
	if (row.kind === "discovery") return { kind: "start", offer: "discovery", accountRevision: String(row.revision) };
	if (row.organizationName) return { kind: "organization" };
	if (row.kind === "sending_church" || row.kind === "network")
		return { kind: "organization_name", organization: row.kind };
	return { kind: "elsewhere", reason: "organization" };
}

export function readDiscoverySteps(db: Database, producer: OnboardingProducer<WriteTx>, authority: RequestActor) {
	return gatedTransaction(db, async (tx) => {
		const read = await readReply(async () => new OnboardingReadContext(authority));
		return read.status === "ok" ? producer.getDiscoverySteps(tx, read.value, {}) : read;
	});
}
