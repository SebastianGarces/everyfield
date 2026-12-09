import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { mount } from "../evry/fake-dom.mts";

Object.defineProperty(Object.getPrototypeOf(document.createElement("div")), "dataset", { get: () => ({}) });
Object.assign(globalThis, {
	MutationObserver: class {
		observe() {}
		disconnect() {}
	},
	requestAnimationFrame: () => 0,
	cancelAnimationFrame() {},
});

const { ConfirmEmail } = await import("../../../apps/web/src/features/onboarding/OnboardingFlow.tsx");
const { refusalMessage } = await import("../../../apps/web/src/features/identity/messages.ts");

const EMAIL = "ana@example.test";
const FROM = "hello@example.test";
const ENTRY = { kind: "confirm_email", email: EMAIL, from: FROM };
const RETRY_AT = "2026-10-21T12:00:00.000Z";
const sent: unknown[] = [];
function server(reply: () => Response) {
	globalThis.fetch = (async (url: string, init: { body: string }) => {
		assert.equal(String(url), "/api/auth/send-verification-email");
		sent.push(JSON.parse(init.body));
		return reply();
	}) as typeof fetch;
}
const limited = () =>
	Response.json(
		{
			code: "rate_limited",
			correlationId: "11111111-1111-4111-8111-111111111111",
			retry: "same_request",
			details: { retryAt: RETRY_AT },
		},
		{ status: 429 },
	);

const CASES: { name: string; reply: () => Response; says: string }[] = [
	{
		name: "sent",
		reply: () => Response.json({ status: "accepted" }),
		says: `We sent a new link to ${EMAIL}. Open it, then select I’ve confirmed it.`,
	},
	{
		name: "delayed",
		reply: () => Response.json({ status: "accepted", mailDelayed: true }),
		says: `The confirmation email to ${EMAIL} is delayed. You do not need to send it again yet. If no link arrives within an hour, ask for a new one.`,
	},
	{
		name: "over the limit",
		reply: limited,
		says: `The link to ${EMAIL} was not sent. ${refusalMessage("confirm", { status: "refused", code: "rate_limited", retryAt: RETRY_AT })}`,
	},
	{
		name: "offline",
		reply: () => {
			throw new TypeError("offline");
		},
		says: `The link to ${EMAIL} was not sent. ${refusalMessage("confirm", { status: "lost" })}`,
	},
];

for (const c of CASES)
	test(`Confirm your email first sends the link again to the account's address and says when it is ${c.name}`, async () => {
		sent.length = 0;
		server(c.reply);
		const at = await mount(ConfirmEmail, { entry: ENTRY, onReload: () => {} });
		const before = at.lines();
		assert.ok(before.includes(`We sent a confirmation link to ${EMAIL}. Open it, then come back to this page.`));
		await at.click("Send the link again");
		assert.deepEqual(sent, [{ email: EMAIL }]);
		assert.deepEqual(
			at.lines().filter((line) => !before.includes(line)),
			[c.says],
		);
		await at.unmount();
	});

test("the rate-limited resend names the time the budget opens again", () => {
	assert.match(
		refusalMessage("confirm", { status: "refused", code: "rate_limited", retryAt: RETRY_AT }),
		/^Too many confirmation emails for this address\. Try again after .+\.$/,
	);
});

test("Confirm your email first names the sender, the spam folder and the hour the link lasts", async () => {
	const at = await mount(ConfirmEmail, { entry: ENTRY, onReload: () => {} });
	assert.ok(
		at
			.lines()
			.includes(
				`The email comes from ${FROM}. If it isn’t in your inbox, check your spam folder. The link lasts 1 hour.`,
			),
		at.lines().join(" | "),
	);
	await at.unmount();
});

async function wrongAddress(code: string | null) {
	const calls: string[] = [];
	const loaded: string[] = [];
	globalThis.fetch = (async (url: string) => {
		calls.push(String(url));
		return Response.json({ status: "signed_out", code });
	}) as typeof fetch;
	Object.assign(globalThis, {
		location: Object.assign(new URL("https://app.example.test/onboarding"), {
			assign: (to: URL) => loaded.push(to.pathname),
		}),
	});
	const at = await mount(ConfirmEmail, { entry: ENTRY, onReload: () => {} });
	assert.ok(at.lines().includes("Wrong address?"));
	await at.click("Sign out and use another email");
	await at.unmount();
	return { calls, loaded };
}

test("Wrong address on Confirm your email first signs the account out and opens the sign-up form of the freed invitation code", async () => {
	assert.deepEqual(await wrongAddress("RZ4JTS"), { calls: ["/api/auth/start-over"], loaded: ["/join/RZ4JTS"] });
});

test("Wrong address on Confirm your email first signs the account out and opens Create your account when no code was used", async () => {
	assert.deepEqual(await wrongAddress(null), { calls: ["/api/auth/start-over"], loaded: ["/register"] });
});
