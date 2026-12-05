import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { mount } from "../evry/fake-dom.mts";

const { VerifyEmailScreen } = await import("../../../apps/web/src/features/identity/RecoveryScreens.tsx");

const EMAIL = "ana@example.test";
const sent: unknown[] = [];
function server(replies: Record<string, () => Response>) {
	globalThis.fetch = (async (url: string, init: { body: string }) => {
		const path = String(url).replace("/api/auth/", "");
		const reply = replies[path];
		if (!reply) throw Error(`unexpected ${path}`);
		sent.push({ path, body: JSON.parse(init.body) });
		return reply();
	}) as typeof fetch;
}
const buttons = (at: Awaited<ReturnType<typeof mount>>) => at.byTag("BUTTON").map((n) => n.textContent.trim());
const links = (at: Awaited<ReturnType<typeof mount>>) =>
	at.byTag("A").map((n) => [n.textContent.trim(), n.getAttribute("href")]);

test("a used confirmation link shows Already confirmed with Sign in on load, and nothing to press first", async () => {
	sent.length = 0;
	server({});
	const at = await mount(VerifyEmailScreen, { link: { status: "already_confirmed" } });
	assert.ok(at.lines().includes("Already confirmed"));
	assert.ok(at.lines().includes("This email address is already confirmed. Sign in to continue."));
	assert.deepEqual(buttons(at), []);
	assert.deepEqual(links(at), [["Sign in", "/signin"]]);
	assert.deepEqual(sent, []);
	await at.unmount();
});

test("pressing Confirm email on a link another tab already used shows Already confirmed", async () => {
	sent.length = 0;
	server({ "verify-email": () => Response.json({ status: "already_confirmed" }) });
	const at = await mount(VerifyEmailScreen, { link: { status: "unused" } });
	await at.click("Confirm email");
	assert.ok(at.lines().includes("Already confirmed"));
	assert.deepEqual(links(at), [["Sign in", "/signin"]]);
	await at.unmount();
});

for (const [name, reply, says] of [
	[
		"sent",
		() => Response.json({ status: "accepted" }),
		`We sent a new link to ${EMAIL}. Open it to confirm your email.`,
	],
	[
		"delayed",
		() => Response.json({ status: "accepted", mailDelayed: true }),
		`The confirmation email to ${EMAIL} is delayed. You do not need to send it again yet. If no link arrives within an hour, ask for a new one.`,
	],
] as const)
	test(`an expired link for an unconfirmed account sends a new link to its address and says when it is ${name}`, async () => {
		sent.length = 0;
		server({ "send-verification-email": reply });
		const at = await mount(VerifyEmailScreen, { link: { status: "expired", email: EMAIL } });
		assert.ok(at.lines().includes("This link has expired"));
		assert.deepEqual(buttons(at), ["Send the link again"]);
		assert.deepEqual(links(at), []);
		const before = at.lines();
		await at.click("Send the link again");
		assert.deepEqual(sent, [{ path: "send-verification-email", body: { email: EMAIL } }]);
		assert.deepEqual(
			at.lines().filter((line) => !before.includes(line)),
			[says],
		);
		await at.unmount();
	});

test("a link that cannot be read shows the expired state with Sign in and no resend", async () => {
	server({});
	const at = await mount(VerifyEmailScreen, { link: { status: "unreadable" } });
	assert.ok(at.lines().includes("This link has expired"));
	assert.ok(at.lines().includes("A confirmation link works once and expires. Sign in to ask for a new one."));
	assert.deepEqual(buttons(at), []);
	assert.deepEqual(links(at), [["Sign in", "/signin"]]);
	await at.unmount();
});
