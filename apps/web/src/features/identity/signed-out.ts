import "server-only";
import { LANDING_ROUTE } from "@everyfield/contracts/identity";
import { NextResponse, type NextRequest } from "next/server";
import { requestAuth } from "@/server/identity";
import { getViewer } from "@/server/request-context";
import { SIGNED_OUT_PAGES } from "@/proxy";

export const SIGNED_OUT_ROUTE = `${LANDING_ROUTE}/signed-out`;

// A session cookie whose session is gone would send / and /register to /home and on to /signin
// forever: clear it, then open the signed-out page the person asked for. The redirect is relative,
// since a route handler's request.url can name another host than the browser used.
const goTo = (path: string) => new NextResponse(null, { status: 307, headers: { location: path } });

export async function leaveStaleSession(request: NextRequest): Promise<NextResponse> {
	if ((await getViewer()).status !== "unauthenticated") return goTo(LANDING_ROUTE);
	const from = request.nextUrl.searchParams.get("from") ?? "";
	const response = goTo(SIGNED_OUT_PAGES.includes(from) ? from : "/signin");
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
