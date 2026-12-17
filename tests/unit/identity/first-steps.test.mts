import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { mount, propsOf } from "../evry/fake-dom.mts";

const feature = "../../../apps/web/src/features/identity/";
const { RegisterScreen } = await import(`${feature}RegisterScreen.tsx`);
const { VerifyEmailScreen } = await import(`${feature}RecoveryScreens.tsx`);
const { InvitationByCode, InvitationOffer, JoinForm } = await import(`${feature}invitation/InvitationScreen.tsx`);

class Submitted {
	readonly fields: Record<string, string>;
	constructor(form: { fields: Record<string, string> }) {
		this.fields = form.fields;
	}
	get(name: string) {
		return this.fields[name] ?? null;
	}
}
const loaded: string[] = [];
Object.assign(globalThis, {
	FormData: Submitted,
	location: Object.assign(new URL("https://app.example.test/register"), {
		assign(to: URL) {
			loaded.push(to.pathname);
		},
	}),
});

type Sent = { path: string; body: Record<string, unknown> };
function server(replies: Record<string, () => Response | Promise<Response>>) {
	const sent: Sent[] = [];
	globalThis.fetch = (async (url: string, init: { body?: string }) => {
		const path = String(url).replace("/api/auth/", "");
		sent.push({ path, body: init.body ? JSON.parse(init.body) : {} });
		const reply = replies[path];
		if (!reply) throw Error(`unexpected ${path}`);
		return reply();
	}) as typeof fetch;
	return sent;
}

type Mounted = Awaited<ReturnType<typeof mount>>;
const links = (at: Mounted) => at.byTag("A").map((a) => [a.textContent.trim(), a.getAttribute("href")]);
const pressSubmit = (at: Mounted, fields: Record<string, string>) =>
	at.run(() => {
		const form = at.byTag("FORM")[0] ?? assert.fail("no form");
		void propsOf(form).onSubmit?.({ preventDefault() {}, currentTarget: { fields } });
	});

async function confirmed(signedIn: boolean) {
	server({ "verify-email": () => Response.json({ status: "email_verified" }) });
	const at = await mount(VerifyEmailScreen, { link: { status: "unused" }, signedIn });
	await at.click("Confirm email");
	assert.ok(at.lines().includes("Your email is confirmed"));
	const found = links(at);
	await at.unmount();
	return found;
}

test("a person who confirms their email while signed in goes straight on to where they start", async () => {
	assert.deepEqual(await confirmed(true), [["Continue", "/home"]]);
});

test("a person who confirms their email while signed out is offered Sign in", async () => {
	assert.deepEqual(await confirmed(false), [["Sign in", "/signin"]]);
});

const ALL_KINDS = {
	mode: "open",
	kinds: ["plant_precreation", "sending_church", "sending_network", "discovery"],
	invitation: { status: "unavailable" },
};
const ACCOUNT = { name: "Ana Lee", email: "ana@example.test", password: "a long password" };

test("sign-up names the exploring option with Discovery and lists it right after planting a church", async () => {
	server({ "registration-options": () => Response.json(ALL_KINDS) });
	const at = await mount(RegisterScreen, { access: null, typed: "" });
	const lines = at.lines();
	const kinds = [
		"I’m planting a church",
		"I’m exploring (Discovery, free)",
		"We’re a sending church",
		"We’re a network",
	].map((label) => lines.indexOf(label));
	assert.ok(
		kinds.every((at, i) => at >= 0 && (i === 0 || at > (kinds[i - 1] ?? 0))),
		lines.join(" | "),
	);
	await at.unmount();
});

test("a second Create account press while the first is pending sends no second request and the button says it is working", async () => {
	let answer: (reply: Response) => void = () => {};
	const sent = server({
		"registration-options": () => Response.json(ALL_KINDS),
		register: () => new Promise<Response>((resolve) => (answer = resolve)),
	});
	const at = await mount(RegisterScreen, { access: null, typed: "" });
	await pressSubmit(at, ACCOUNT);
	const button = () => at.byTag("BUTTON").find((b) => b.getAttribute("type") === "submit") ?? assert.fail("no submit");
	assert.equal(button().textContent.trim(), "Creating your account…");
	assert.equal(button().getAttribute("aria-disabled"), "true");
	await pressSubmit(at, ACCOUNT);
	assert.deepEqual(
		sent.map((s) => s.path),
		["registration-options", "register"],
	);
	await at.run(() => answer(Response.json({ status: "signed_in", next: "/onboarding" })));
	assert.deepEqual(
		sent.map((s) => s.path),
		["registration-options", "register"],
	);
	assert.equal(loaded.at(-1), "/onboarding");
	await at.unmount();
});

test("the invitation join form shows the invited address read-only and creates the account with that address", async () => {
	const invited = "invited@example.test";
	const sent = server({
		register: () => Response.json({ status: "signed_in", next: "/onboarding" }),
	});
	const joined: string[] = [];
	const at = await mount(JoinForm, {
		compact: true,
		proof: "proof",
		email: invited,
		submitLabel: "Create account and join",
		onJoined: (email: string) => joined.push(email),
		onSignInNeeded: () => assert.fail("sign-in was not needed"),
	});
	const field = at.byTag("INPUT").find((i) => propsOf(i).name === "email") ?? assert.fail("no email field");
	assert.equal(propsOf(field).value, invited);
	assert.equal(propsOf(field).readOnly, true);
	const password = () =>
		at.byTag("INPUT").find((i) => propsOf(i).name === "password") ?? assert.fail("no password field");
	assert.equal(propsOf(password()).type, "password");
	await at.click("Show password");
	assert.equal(propsOf(password()).type, "text");
	await at.click("Show password");
	assert.equal(propsOf(password()).type, "password");
	await pressSubmit(at, { name: "Uma Lee", email: "typed@example.test", password: "a long password" });
	assert.deepEqual(
		sent.map((s) => [s.path, s.body.email]),
		[["register", invited]],
	);
	assert.deepEqual(joined, [invited]);
	await at.unmount();
});

test("INV-invitations: a pending seat invitation has no decline or ignore action", async (suite) => {
	const description = {
		status: "pending",
		invitationId: crypto.randomUUID(),
		subject: { purpose: "seat", workspace: { kind: "plant", id: crypto.randomUUID() }, role: "member" },
		revision: "1",
		inviterDescription: "Sam",
		workspaceName: "Harvest Point",
		expiresAt: "2030-01-31T00:00:00.000Z",
		recipientEmail: "invited@example.test",
	};
	const code = "ABCDEF";
	Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: { getItem: () => null } });
	for (const [view, visible] of [
		["seated", "Your account already has a seat"],
		["linked", "End your current link to join"],
		["recipient", "Accept and join"],
		["signed_out", "Create account and join"],
		["addressed offer", "Accept and join"],
	] as const) {
		await suite.test(view, async () => {
			const sent = server({
				"/api/invitation": () =>
					Response.json({
						description,
						zone: "UTC",
						...(view === "signed_out" ? { session: "signed_out" } : { session: "active", fit: { fit: view } }),
					}),
			});
			const at =
				view === "addressed offer"
					? await mount(InvitationOffer, { description, zone: "UTC", later: "church", linked: false })
					: await mount(InvitationByCode, { code });
			assert.ok(at.text().includes(visible), at.text());
			assert.doesNotMatch(at.lines().join(" "), /\b(decline|ignore)\b/i);
			await at.unmount();
			assert.deepEqual(
				sent.map((request) => request.body),
				view === "addressed offer" ? [] : [{ op: "read", proof: code }],
			);
		});
	}
});
