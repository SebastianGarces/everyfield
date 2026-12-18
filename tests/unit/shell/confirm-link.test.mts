import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire, registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({
	resolve: (specifier, context, next) =>
		specifier === "server-only" ? { url: "data:text/javascript,", shortCircuit: true } : next(specifier, context),
});

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { NextRequest } = web("next/server");
const { getPathMatch } = web("next/dist/shared/lib/router/utils/path-match.js");
const { sessionProxy: proxy, config, EMAIL_CHANGE_PROOF_COOKIE } = await import("../../../apps/web/src/proxy.ts");

const token = "Sentinel_tok-123";
const proxied = (url: string) =>
	config.matcher.some((source: unknown) => typeof source === "string" && getPathMatch(source)(new URL(url).pathname));

test("INV-link: an email-change link leaves the address and the sign-in return path, and its value is kept only for the confirm page", () => {
	const arrival = `https://everyfield.test/confirm-email?token=${token}`;
	assert.equal(proxied(arrival), true);
	const kept = proxy(new NextRequest(arrival));
	assert.equal(kept.status, 307);
	assert.equal(kept.headers.get("location"), "https://everyfield.test/confirm-email");
	const cookie = kept.cookies.get(EMAIL_CHANGE_PROOF_COOKIE);
	assert.deepEqual(
		{
			value: cookie?.value,
			path: cookie?.path,
			httpOnly: cookie?.httpOnly,
			secure: cookie?.secure,
			sameSite: cookie?.sameSite,
		},
		{ value: token, path: "/confirm-email", httpOnly: true, secure: true, sameSite: "lax" },
	);
	const signedOut = proxy(new NextRequest("https://everyfield.test/confirm-email"));
	assert.equal(signedOut.headers.get("location"), "https://everyfield.test/signin?returnTo=%2Fconfirm-email");
	assert.equal(signedOut.headers.get("set-cookie"), null);
});

test("INV-link: a reset or verify link leaves the address before the page, and its value is kept only for that page and its answer", () => {
	for (const [page, name] of [
		["/reset-password", "ef-reset-proof"],
		["/verify-email", "ef-verify-proof"],
	]) {
		const arrival = `https://everyfield.test${page}?step=2&token=${token}`;
		assert.equal(proxied(arrival), true);
		const kept = proxy(new NextRequest(arrival));
		assert.equal(kept.status, 307);
		assert.equal(kept.headers.get("location"), `https://everyfield.test${page}?step=2`);
		assert.deepEqual(kept.headers.getSetCookie(), [
			`${name}=${token}; Path=${page}; Max-Age=3600; HttpOnly; SameSite=Lax; Secure`,
			`${name}=${token}; Path=/api/auth${page}; Max-Age=3600; HttpOnly; SameSite=Lax; Secure`,
		]);
		const bare = proxy(new NextRequest(`https://everyfield.test${page}`));
		assert.deepEqual([bare.status, bare.headers.get("location"), bare.headers.getSetCookie()], [200, null, []]);
	}
});

test("the proxy skips the written-document import and no other documents path", () => {
	const documents = (path: string) => proxied(`https://everyfield.test/documents${path}`);
	assert.equal(documents("/written/import"), false);
	for (const path of [
		"",
		"/church",
		"/church/archived",
		"/church/8d0f1c9e/file",
		"/church/8d0f1c9e/exports",
		"/church/8d0f1c9e/exports/1b2c",
		"/preview",
		"/read",
		"/written/new",
		"/written/8d0f1c9e",
		"/written/imported",
		"/written/import/preview",
		"/written",
	])
		assert.equal(documents(path), true, `/documents${path} is not proxied`);
});

test("INV-route: a signed-in visitor opening / or /register lands on their home, a signed-out one sees the page", () => {
	const session = { cookie: "better-auth.session_token=signed.value" };
	for (const page of ["/", "/register"]) {
		const arrival = `https://everyfield.test${page}`;
		assert.equal(proxied(arrival), true);
		const signedIn = proxy(new NextRequest(arrival, { headers: session }));
		assert.deepEqual(
			[signedIn.status, signedIn.headers.get("location")],
			[307, `https://everyfield.test/home?from=${encodeURIComponent(page)}`],
		);
		const signedOut = proxy(new NextRequest(arrival));
		assert.deepEqual([signedOut.status, signedOut.headers.get("location")], [200, null]);
		const posted = proxy(new NextRequest(arrival, { method: "POST", headers: session }));
		assert.deepEqual([posted.status, posted.headers.get("location")], [200, null]);
	}
});

for (const [id, action, paths] of [
	["ASMT.01.SO", "assessment and lenses", ["/intelligence"]],
	["ASMT.04.SO", "journey and trends", ["/intelligence/journey", "/intelligence/trends"]],
] as const) {
	test(`INV-privacy: ${id} signed-out visitor opening ${action} goes to sign-in without details`, async () => {
		for (const path of paths) {
			const url = "https://everyfield.test" + path;
			assert.ok(proxied(url));
			const response = proxy(new NextRequest(url));
			assert.equal(response.status, 307);
			assert.equal(
				response.headers.get("location"),
				"https://everyfield.test/signin?returnTo=" + encodeURIComponent(path),
			);
			assert.equal(await response.text(), "");
		}
	});
}
