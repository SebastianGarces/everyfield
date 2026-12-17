import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire, registerHooks } from "node:module";
import { test } from "node:test";
import type { EvryPort } from "../../../apps/web/src/features/evry/conversation/EvryPanel.store.ts";
import { mount, propsOf } from "./fake-dom.mts";

const hooks = registerHooks({
	resolve: (specifier, context, next) => {
		if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
		return next(specifier, context);
	},
});
const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { createElement, isValidElement, Children } = web("react");
const { renderToStaticMarkup } = web("react-dom/server");
const { AppRouterContext } = web("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext } = web("next/dist/shared/lib/hooks-client-context.shared-runtime");
const { ProductFrame } = await import("../../../apps/web/src/features/shell/ProductFrame.tsx");
const { NotificationsProvider } = await import("../../../apps/web/src/features/notifications/feed.tsx");
const { Panel } = await import("../../../apps/web/src/features/evry/conversation/panel.tsx");
const { EvryPanel, TurnView } = await import("../../../apps/web/src/features/evry/conversation/EvryPanel.tsx");
const { createEvryPanelStore } = await import("../../../apps/web/src/features/evry/conversation/EvryPanel.store.ts");
const { turnsOf } = await import("../../../apps/web/src/features/evry/conversation/model.ts");

hooks.deregister();

// Shallow-render the frame to get the same lazy panel inputs the shell supplies.
function* elements(node: unknown): Generator<any> {
	for (const child of Children.toArray(node)) {
		if (!isValidElement(child)) continue;
		yield child;
		yield* elements(child.props.children);
	}
}
function panelInputs(settings: Parameters<typeof ProductFrame>[0]["settings"]) {
	let inputs: Parameters<typeof EvryPanel>[0] | undefined;
	function Capture() {
		const root = ProductFrame({
			settings,
			name: "Test",
			greeting: "Hello",
			verified: true,
			churchZone: "UTC",
			evryAvailable: true,
			email: null,
			children: null,
		});
		const frame = [...elements(root)].find((child) => child.props.settings === settings);
		const shell = frame.type(frame.props);
		inputs = [...elements(shell)].find((child) => child.props.attaches)?.props;
		return null;
	}
	renderToStaticMarkup(
		createElement(
			AppRouterContext.Provider,
			{ value: {} },
			createElement(
				PathnameContext.Provider,
				{ value: "/overview" },
				createElement(NotificationsProvider, { account: "a" }, createElement(Capture)),
			),
		),
	);
	assert.ok(inputs);
	return inputs;
}
const context = "plant:hope";
const organization = { kind: "organization", organizationKind: "sending_church", id: "grace" } as const;
for (const [row, settings, expected] of [
	["OD", { context: "organization", accountId: "director", organization, role: "owner" }, "organization:grace"],
	["OM", { context: "organization", accountId: "staff", organization, role: "member" }, "organization:grace"],
	["RD", { context: "organization", accountId: "residency", organization, role: "member" }, "organization:grace"],
	["DS", { context: "account", accountId: "discovery" }, "account"],
	["RS", { context: "account", accountId: "resident" }, "account"],
	["TR", { context: "account", accountId: "triager" }, "account"],
	["XT", { context: "plant", accountId: "other", plant: { kind: "plant", id: "other" }, role: "owner" }, "plant:other"],
] as const) {
	test(`INV-tenancy: EVRY.06.${row} shell offers no Hope attachment controls`, () => {
		const panel = panelInputs(settings);
		assert.equal(panel.context, expected);
		assert.notEqual(panel.context, context);
	});
}

const roles = [
	["EVRY.06.ML team-leading Member", "member"],
	["EVRY.06.MB Member", "member"],
	["Owner", "owner"],
	["Admin", "admin"],
] as const;
for (const [role, seat] of roles) {
	const canAttach = seat !== "member";
	for (const [kind, name, type] of [
		["photo", "plan.png", "image/png"],
		["file", "plan.csv", "text/csv"],
	] as const) {
		test(`INV-tenancy: ${role} ${kind} picker ${canAttach ? "shows " + name + " on the message" : "never adds a church attachment"}`, async (t) => {
			const file = new File([kind === "file" ? "name\nCasey" : "sample"], name, { type });
			const item = { id: crypto.randomUUID(), name };
			const avatar = crypto.randomUUID();
			const staged: string[] = [];
			const sent: Parameters<EvryPort["submitTurn"]>[] = [];
			const port: Partial<EvryPort> = {
				heldDraft: () => null,
				stageAvatar: async () => avatar,
				stageAttachment: async (_id: string, n: string) => {
					staged.push(n);
					return {
						status: "ok",
						value: { attachment: item, upload: { url: "/upload", headers: {}, expiresAt: new Date().toISOString() } },
					};
				},
				putFile: async () => true,
				submitTurn: async (...args: Parameters<EvryPort["submitTurn"]>) => {
					sent.push(args);
					return { status: "ok", value: { turnId: "turn", sequence: 1, replayed: false } };
				},
			};
			const store = createEvryPanelStore({ context, port: port as EvryPort });
			store.setState({
				open: true,
				load: "ready",
				draft: "Look at this",
				chat: {
					...store.getState().chat,
					conversation: {
						id: "chat",
						context: "plant",
						discovery: false,
						title: "Chat",
						activeTurnId: null,
						lastSequence: 0,
						updatedAt: new Date().toISOString(),
					},
				},
			});
			// Render the sheet footer inline in the test DOM, without a portal.
			const props = panelInputs({ context: "plant", accountId: "a", plant: { kind: "plant", id: "hope" }, role: seat });
			assert.equal(props.context, context);
			function Footer() {
				return EvryPanel(props).props.footer;
			}
			const at = await mount(() => createElement(Panel.Provider, { value: store }, createElement(Footer)), {});
			t.after(() => at.unmount());
			const buttons = at.byTag("BUTTON").filter((n) => n.getAttribute("aria-label")?.startsWith("Attach"));
			const labels = buttons.map((n) => n.getAttribute("aria-label"));
			assert.equal(buttons[0]?.getAttribute("disabled"), null);
			assert.deepEqual(labels, [canAttach ? "Attach a file" : "Attach a photo"]);
			const input = at.byTag("INPUT").find((n) => propsOf(n).type === "file")!;
			assert.equal(String(propsOf(input).accept).includes(type), canAttach || kind === "photo");
			await at.run(() => propsOf(input).onChange?.({ target: { files: [file] } }));
			assert.deepEqual(staged, canAttach ? [name] : []);
			if (!canAttach && kind === "photo") {
				const photo = store.getState().photo;
				assert.ok(photo?.status === "ready");
				assert.deepEqual([photo.avatarId, photo.attachment], [avatar, null]);
			}
			await at.submit({});
			assert.equal(sent.length, 1);
			const [, , text, references, attachments] = sent[0]!;
			assert.deepEqual(attachments, canAttach ? [item] : []);
			if (!canAttach) assert.deepEqual(references, kind === "photo" ? [{ kind: "photo", id: avatar }] : []);
			const turn = turnsOf([
				{
					kind: "user_message",
					turnId: "turn",
					sequence: 1,
					createdAt: new Date().toISOString(),
					body: { text, references, attachments },
				},
			])[0];
			const message = await mount(
				() =>
					createElement(
						Panel.Provider,
						{ value: store },
						createElement(TurnView, {
							turn,
							active: false,
							stopping: false,
							canRetry: false,
							retrying: false,
							reviews: {},
							shares: {},
							signupCodes: {},
							photos: {},
							onRetry() {},
						}),
					),
				{},
			);
			t.after(() => message.unmount());
			assert.ok(message.text().includes("Look at this"));
			assert.equal(message.lines().includes("Attached files"), canAttach);
			assert.equal(message.text().includes(name), canAttach);
		});
	}
}
