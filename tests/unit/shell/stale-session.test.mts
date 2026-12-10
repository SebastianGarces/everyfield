import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { pathToFileURL } from "node:url";

const at = (path: string) => new URL(`../../../apps/web/src/${path}`, import.meta.url).href;
const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const resolved = (specifier: string) => pathToFileURL(web.resolve(specifier)).href;
const { NextRequest } = web("next/server");
const unused = () => assert.fail("not used on the way out of a stale session");

const everyExportUnused = (path: string) =>
	Object.fromEntries(
		[...readFileSync(new URL(at(path)), "utf8").matchAll(/^export (?:async function|function|const) (\w+)/gm)].map(
			([, name]) => [name, unused],
		),
	);

mock.module(resolved("server-only"), { exports: {} });
mock.module(resolved("next/navigation"), {
	exports: {
		notFound: unused,
		redirect: (to: string) => {
			throw new Error(`redirect ${to}`);
		},
		useRouter: unused,
		usePathname: unused,
		useSearchParams: unused,
	},
});
let viewer: { status: string } = { status: "unauthenticated" };
mock.module(at("server/request-context.ts"), {
	exports: { ...everyExportUnused("server/request-context.ts"), getViewer: async () => viewer },
});
const cookie = (name: string, secure: boolean) => ({
	name,
	attributes: { path: "/", httpOnly: true, sameSite: "lax", secure },
});
mock.module(at("server/identity/index.ts"), {
	exports: {
		...everyExportUnused("server/identity/index.ts"),
		requestAuth: () => ({
			$context: Promise.resolve({
				authCookies: {
					sessionToken: cookie("better-auth.session_token", false),
					sessionData: cookie("better-auth.session_data", false),
					dontRememberToken: cookie("better-auth.dont_remember", false),
				},
			}),
		}),
	},
});

const { sessionProxy } = await import("../../../apps/web/src/proxy.ts");
const { HomePage } = await import("../../../apps/web/src/features/identity/routes.tsx");
const { leaveStaleSession } = await import("../../../apps/web/src/features/identity/signed-out.ts");
const ORIGIN = "https://everyfield.test";
const STALE = { cookie: "better-auth.session_token=stale.x" };
const location = (answer: Response) => {
	const to = new URL(answer.headers.get("location")!, ORIGIN);
	assert.equal(to.origin, ORIGIN);
	return to.pathname + to.search;
};
const homeRedirect = (search: Record<string, string>) =>
	HomePage({ searchParams: Promise.resolve(search) }).then(
		() => assert.fail("home always redirects"),
		(error: Error) => error.message.replace(/^redirect /, ""),
	);

test("INV-identity: a stale session cookie on / or /register is cleared and the signed-out page opens, not a loop to /signin", async () => {
	viewer = { status: "unauthenticated" };
	for (const page of ["/", "/register"]) {
		const first = sessionProxy(new NextRequest(ORIGIN + page, { headers: STALE }));
		assert.equal(first.status, 307, page);
		const home = location(first);
		assert.equal(home, `/home?from=${encodeURIComponent(page)}`);
		const leave = await homeRedirect(Object.fromEntries(new URL(ORIGIN + home).searchParams));
		assert.equal(leave, `/home/signed-out?from=${encodeURIComponent(page)}`);
		const cleared = await leaveStaleSession(new NextRequest(ORIGIN + leave, { headers: STALE }));
		assert.equal(cleared.headers.get("location"), page, "relative, so the browser keeps the host it used");
		const gone = cleared.cookies
			.getAll()
			.filter((c) => c.value === "" && c.maxAge === 0)
			.map((c) => c.name);
		assert.ok(gone.includes("better-auth.session_token") && gone.includes("__Secure-better-auth.session_token"), page);
		assert.equal(sessionProxy(new NextRequest(ORIGIN + page)).status, 200, `${page} opens once the cookie is gone`);
	}
});

test("INV-identity: the stale-session exit never signs a live session out and never leaves the origin", async () => {
	viewer = { status: "unauthenticated" };
	for (const from of ["", "https://evil.test", "//evil.test", "/people"]) {
		const answer = await leaveStaleSession(
			new NextRequest(`${ORIGIN}/home/signed-out?from=${encodeURIComponent(from)}`),
		);
		assert.equal(location(answer), "/signin", from);
	}
	viewer = { status: "active" };
	const live = await leaveStaleSession(
		new NextRequest(`${ORIGIN}/home/signed-out?from=%2Fregister`, { headers: STALE }),
	);
	assert.equal(location(live), "/home");
	assert.deepEqual(live.cookies.getAll(), []);
});
