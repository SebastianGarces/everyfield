import "server-only";
import { staffList, staffOf } from "@everyfield/domain/identity";
import { serverConfig, serverEnv } from "@/server/config";
import { earlyAccessInvitations } from "@/server/identity";
import { getViewer } from "@/server/request-context";

export async function staffViewer() {
	const v = await getViewer();
	if (v.status === "unauthenticated") return { status: "signed_out" } as const;
	const staff = staffOf(
		{ accountId: v.accountId, email: v.email, verified: v.verified },
		staffList(serverEnv().EVERYFIELD_STAFF_EMAILS),
	);
	return staff ? ({ status: "staff", staff } as const) : ({ status: "closed" } as const);
}

export async function loadEarlyAccess() {
	const viewer = await staffViewer();
	if (viewer.status !== "staff") return viewer;
	return {
		status: "staff",
		list: await earlyAccessInvitations().list(viewer.staff),
		origin: serverConfig().IDENTITY_ORIGIN,
	} as const;
}
