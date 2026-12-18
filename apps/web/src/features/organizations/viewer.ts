import type { Owner } from "@everyfield/contracts/common";
import { liveAccess, type RequestActor } from "@everyfield/domain/access";
import type { Kind, Viewer } from "@everyfield/domain/organizations";
import type { Viewer as Session } from "../../server/request-context.ts";

const viewerKind = (selected: Owner, discovery: boolean): Kind =>
	selected.kind === "plant"
		? "plant"
		: selected.kind === "organization"
			? selected.organizationKind
			: discovery
				? "discovery"
				: "account";
export function organizationViewer(
	s: Pick<Session, "status" | "authority" | "discovery">,
): { kind: "signed_out" } | { kind: "unavailable" } | { kind: "viewer"; viewer: Viewer; authority: RequestActor } {
	if (s.status === "unauthenticated") return { kind: "signed_out" };
	if (s.status !== "active") return { kind: "unavailable" };
	const authority = s.authority;
	if (!authority) return { kind: "unavailable" };
	const actor = authority.actor;
	if (!actor) return { kind: "unavailable" };
	const context = actor.context;
	const selected = context.owner;
	return {
		kind: "viewer",
		authority,
		viewer: {
			kind: viewerKind(selected, s.discovery),
			session: authority.session,
			accountId: actor.accountId,
			selected,
			canManage: context.kind === "seat" ? context.role !== "member" : s.discovery,
			access: liveAccess(authority),
		},
	};
}
