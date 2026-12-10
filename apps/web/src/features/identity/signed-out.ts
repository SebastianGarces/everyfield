import "server-only";
import { LANDING_ROUTE } from "@everyfield/contracts/identity";
import { NextResponse, type NextRequest } from "next/server";
import { requestAuth } from "@/server/identity";
import { getViewer } from "@/server/request-context";
import { SIGNED_OUT_PAGES } from "@/proxy";

export const SIGNED_OUT_ROUTE = `${LANDING_ROUTE}/signed-out`;

const redirectKeepingHost = (path: string) => new NextResponse(null, { status: 307, headers: { location: path } });

export async function leaveStaleSession(request: NextRequest): Promise<NextResponse> {
	if ((await getViewer()).status !== "unauthenticated") return redirectKeepingHost(LANDING_ROUTE);
	const from = request.nextUrl.searchParams.get("from") ?? "";
	const response = redirectKeepingHost(SIGNED_OUT_PAGES.includes(from) ? from : "/signin");
	const { authCookies } = await requestAuth().$context;
	for (const { name, attributes } of [
		authCookies.sessionToken,
		authCookies.sessionData,
		authCookies.dontRememberToken,
	]) {
		const base = name.replace(/^__Secure-/, "");
		const expired = { path: attributes.path ?? "/", domain: attributes.domain, httpOnly: true, maxAge: 0 };
		response.cookies.set(base, "", expired);
		response.cookies.set(`__Secure-${base}`, "", { ...expired, secure: true });
	}
	return response;
}
