import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { randomUUID } from "node:crypto";

import type { EvryActor } from "../../../packages/evry/src/index.ts";

// Supply an empty Next request cookie jar, leaving viewer and route authorization intact.
const origin = "https://example.test";
Object.assign(process.env, {
	IDENTITY_ORIGIN: origin,
	IDENTITY_SECRET: randomUUID(),
	IDENTITY_MAIL_KEY: "a".repeat(64),
	IDENTITY_ADDRESS_KEY: "b".repeat(64),
	IDENTITY_MAIL_FROM: "mail@example.test",
	IDENTITY_DATABASE_URL: "unused",
	IDENTITY_AUTH_DATABASE_URL: "unused",
});
const hooks = registerHooks({
	resolve(specifier, context, next) {
		if (specifier === "next/headers")
			return {
				shortCircuit: true,
				url: "data:text/javascript,export const cookies=async()=>new Map(),headers=async()=>new Headers()",
			};
		if (specifier === "next/server") return next("next/server.js", context);
		if (specifier.startsWith(".") && context.parentURL?.includes("/apps/web/src/") && !specifier.endsWith(".ts"))
			return next(
				specifier + (existsSync(new URL(specifier + ".ts", context.parentURL)) ? ".ts" : "/index.ts"),
				context,
			);
		return next(specifier, context);
	},
});
const routes = await import("../../../apps/web/src/server/evry/http.ts");
const { settingsViewerOf } = await import("../../../apps/web/src/features/settings/server.ts");
const { getViewer } = await import("../../../apps/web/src/server/request-context.ts");
hooks.deregister();

// The shell offers Evry only for the workspace selected by this viewer.
export async function panelSettings(who: EvryActor | null) {
	if (!who) return settingsViewerOf(await getViewer());
	return settingsViewerOf({ status: "active", authority: who.authority, accountId: who.accountId } as Awaited<
		ReturnType<typeof getViewer>
	>);
}
export async function signedOut(action: "ask" | "retry" | "history" | "attach" | "list", id: string, body?: unknown) {
	if (action === "list") return routes.conversationsGet(new Request(origin + "/?q=Hope"));
	const route = {
		ask: routes.conversationTurnsPost,
		retry: routes.conversationRetryPost,
		history: routes.conversationGet,
		attach: routes.conversationAttachmentsPost,
	}[action];
	return route(
		new Request(origin, { method: body ? "POST" : "GET", headers: { origin }, body: JSON.stringify(body) }),
		{ params: Promise.resolve({ id }) },
	);
}
