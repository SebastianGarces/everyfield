import "server-only";
import { LANDING_ROUTE } from "@everyfield/contracts/identity";
import { NextResponse, type NextRequest } from "next/server";
import { requestAuth } from "@/server/identity";
import { getViewer } from "@/server/request-context";
import { SIGNED_OUT_PAGES } from "@/proxy";

export const SIGNED_OUT_ROUTE = `${LANDING_ROUTE}/signed-out`;

// A session cookie whose session is gone would send / and /register to /home and on to /signin
// forever: clear it, then open the signed-out page the person asked for.
export async function leaveStaleSession(request: NextRequest): Promise<NextResponse> {
	if ((await getViewer()).status !== "unauthenticated")
		return NextResponse.redirect(new URL(LANDING_ROUTE, request.url));
	const from = request.nextUrl.searchParams.get("from") ?? "";
	const response = NextResponse.redirect(new URL(SIGNED_OUT_PAGES.includes(from) ? from : "/signin", request.url));
	const { authCookies } = await requestAuth().$context;
	for (const { name, attributes } of [
		authCookies.sessionToken,
		authCookies.sessionData,
		authCookies.dontRememberToken,
	]) {
		const base = name.replace(/^__Secure-/, "");
		response.cookies.set(base, "", { ...attributes, secure: false, maxAge: 0 });
		response.cookies.set(`__Secure-${base}`, "", { ...attributes, secure: true, maxAge: 0 });
	}
	return response;
}
