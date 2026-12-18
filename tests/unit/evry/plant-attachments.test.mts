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
const { NextRequest } = web("next/server");
const { getPathMatch } = web("next/dist/shared/lib/router/utils/path-match.js");
const { proxy, config } = await import("../../../apps/web/src/proxy.ts");
const { ProductFrame } = await import("../../../apps/web/src/features/shell/ProductFrame.tsx");
const { NotificationsProvider } = await import("../../../apps/web/src/features/notifications/feed.tsx");
const { Panel } = await import("../../../apps/web/src/features/evry/conversation/panel.tsx");
const { EvryPanel, TurnView } = await import("../../../apps/web/src/features/evry/conversation/EvryPanel.tsx");
const { createEvryPanelStore } = await import("../../../apps/web/src/features/evry/conversation/EvryPanel.store.ts");
const { turnsOf } = await import("../../../apps/web/src/features/evry/conversation/model.ts");

hooks.deregister();

function* elements(node: unknown): Generator<ReturnType<typeof ProductFrame>> {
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
		assert.ok(frame);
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

test("INV-tenancy: EVRY.06.SO signed-out visitor reaches sign-in before the Evry picker", async () => {
	const request = new NextRequest("https://everyfield.test/overview");
	assert.ok(config.matcher.some((path) => typeof path === "string" && getPathMatch(path)("/overview")));
	const response = await proxy(request);
	assert.equal(response.status, 307);
	assert.equal(response.headers.get("location"), "https://everyfield.test/signin?returnTo=%2Foverview");
});

const hope = { context: "plant", accountId: "a", plant: { kind: "plant", id: "hope" } } as const;
const organization = { kind: "organization", organizationKind: "sending_church", id: "grace" } as const;
for (const [role, settings, context, picker] of [
	["EVRY.06.ML team-leading Member", { ...hope, role: "member" }, "plant:hope", "photo"],
	["EVRY.06.MB Member", { ...hope, role: "member" }, "plant:hope", "photo"],
	["Owner", { ...hope, role: "owner" }, "plant:hope", "church"],
	["Admin", { ...hope, role: "admin" }, "plant:hope", "church"],
	[
		"EVRY.06.OD",
		{ context: "organization", accountId: "director", organization, role: "owner" },
		"organization:grace",
		"photo",
	],
	[
		"EVRY.06.OM",
		{ context: "organization", accountId: "staff", organization, role: "member" },
		"organization:grace",
		"photo",
	],
	[
		"EVRY.06.RD",
		{ context: "organization", accountId: "residency", organization, role: "member" },
		"organization:grace",
		"photo",
	],
	["EVRY.06.DS", { context: "account", accountId: "discovery" }, "account", "documents"],
	["EVRY.06.RS", { context: "account", accountId: "resident" }, "account", "documents"],
	["EVRY.06.TR", { context: "account", accountId: "triager" }, "account", "documents"],
	[
		"EVRY.06.XT other plant Owner",
		{ context: "plant", accountId: "other", plant: { kind: "plant", id: "other" }, role: "owner" },
		"plant:other",
		"church",
	],
] as const) {
	const canAttach = picker === "church";
	for (const [kind, name, type] of [
		["photo", "plan.png", "image/png"],
		["file", "plan.csv", "text/csv"],
	] as const) {
		test(`INV-tenancy: ${role} ${kind} picker in ${context} ${canAttach ? "shows " + name + " on the message" : "never adds a church attachment"}`, async (t) => {
			const personalPhoto = picker === "photo" && kind === "photo";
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
						context: settings.context === "organization" ? settings.organization.organizationKind : settings.context,
						discovery: false,
						title: "Chat",
						activeTurnId: null,
						lastSequence: 0,
						updatedAt: new Date().toISOString(),
					},
				},
			});
			const props = panelInputs(settings);
			assert.equal(props.context, context);
			function Footer() {
				return EvryPanel(props).props.footer;
			}
			const at = await mount(() => createElement(Panel.Provider, { value: store }, createElement(Footer)), {});
			t.after(() => at.unmount());
			const buttons = at
				.byTag("BUTTON")
				.filter((n) => /^(Attach|Set your profile photo)/.test(n.getAttribute("aria-label") ?? ""));
			const labels = buttons.map((n) => n.getAttribute("aria-label"));
			assert.equal(buttons[0]?.getAttribute("disabled"), null);
			assert.deepEqual(labels, [picker === "photo" ? "Set your profile photo" : "Attach a file"]);
			const files = at.byTag("INPUT").filter((n) => propsOf(n).type === "file");
			assert.equal(files.length, 1);
			const input = files[0]!;
			assert.equal(String(propsOf(input).accept).includes(type), canAttach || personalPhoto);
			await at.run(() => propsOf(input).onChange?.({ target: { files: [file] } }));
			assert.deepEqual(staged, canAttach ? [name] : []);
			if (personalPhoto) {
				const photo = store.getState().photo;
				assert.ok(photo?.status === "ready");
				assert.deepEqual([photo.avatarId, photo.attachment], [avatar, null]);
			}
			await at.submit({});
			assert.equal(sent.length, 1);
			const [, , text, references, attachments] = sent[0]!;
			assert.deepEqual(attachments, canAttach ? [item] : []);
			if (!canAttach) assert.deepEqual(references, personalPhoto ? [{ kind: "photo", id: avatar }] : []);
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
