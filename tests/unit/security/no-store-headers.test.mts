import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setServerEnv } from "../../support/server-env.mts";

const SRC = fileURLToPath(new URL("../../../apps/web/src/", import.meta.url));
const ORIGIN = "https://app.everyfield.test";
setServerEnv({ IDENTITY_ORIGIN: ORIGIN });

const stubs = new Map<string, string>();
function withFakes(file: string, fakes: Record<string, Record<string, string>>) {
	const url = pathToFileURL(join(SRC, file)).href;
	for (const [, clause = "", specifier] of readFileSync(join(SRC, file), "utf8").matchAll(
		/^import\s+(?!type\s)(?:([\w$*\s{},]+?)\s+from\s+)?["']([^"']+)["']/gm,
	)) {
		const fake = fakes[specifier!];
		if (!fake) continue;
		const names = (clause.match(/\{([^}]*)\}/)?.[1]?.split(",") ?? [])
			.map((part) => part.trim().split(/\s+as\s+/)[0]!)
			.filter((name) => name && !name.startsWith("type "));
		const source = names.map((name) => `export const ${name} = ${fake[name] ?? "() => {}"};`).join("\n");
		stubs.set(`${url}\0${specifier}`, `data:text/javascript,${encodeURIComponent(source)}`);
	}
	return url;
}

const withExtension = (path: string) =>
	[path, `${path}.ts`, `${path}.tsx`, join(path, "index.ts")].find((p) => existsSync(p) && statSync(p).isFile()) ??
	path;
registerHooks({
	resolve: (specifier, context, next) => {
		const stub = stubs.get(`${context.parentURL}\0${specifier}`);
		if (stub) return { url: stub, shortCircuit: true };
		if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
		if (specifier.startsWith("@/"))
			return next(pathToFileURL(withExtension(join(SRC, specifier.slice(2)))).href, context);
		if (specifier.startsWith(".") && context.parentURL?.startsWith("file:") && !/\.\w+$/.test(specifier))
			return next(
				pathToFileURL(withExtension(join(dirname(fileURLToPath(context.parentURL)), specifier))).href,
				context,
			);
		try {
			return next(specifier, context);
		} catch {
			return next(`${specifier}.js`, context);
		}
	},
});

type Handler = (request: Request, context?: unknown) => Promise<Response> | Response;
const load = async (file: string, name: string, fakes: Record<string, Record<string, string>> = {}) =>
	((await import(withFakes(file, fakes))) as Record<string, Handler>)[name]!;
const signedOut = (name: string) => ({ "@/server/request-context": { [name]: "async () => null" } });
const params = (value: Record<string, string>) => ({ params: Promise.resolve(value) });
const get = (path = "/x") => new Request(`${ORIGIN}${path}`);
const post = (headers: Record<string, string> = {}, body = "") =>
	new Request(`${ORIGIN}/x`, { method: "POST", headers: { "sec-fetch-site": "same-origin", ...headers }, body });

(globalThis as { [key: symbol]: unknown })[Symbol.for("everyfield.web.wiki")] = {
	db: {},
	producer: {
		getArticle: async () => ({ status: "ok", value: { article: { slug: "care-plan" } } }),
		exportPdf: async () => ({ status: "ok", value: { bytes: "JVBERi0=" } }),
	},
};

const PRIVATE = "private, no-store";
const json = { "content-type": "application/json" };
const text = { "content-type": "text/plain;charset=UTF-8" };

const cases: { route: string; respond: () => Promise<Response>; status: number; headers: Record<string, string> }[] = [
	{
		route: "documents/church/server.ts churchFileRoute",
		respond: async () =>
			(await load("features/documents/church/server.ts", "churchFileRoute"))(get(), params({ documentId: "x" })),
		status: 404,
		headers: { "cache-control": PRIVATE, ...text },
	},
	{
		route: "documents/file-route.ts savedFileRoute",
		respond: async () =>
			(await load("features/documents/file-route.ts", "savedFileRoute"))(get(), params({ documentId: "x" })),
		status: 404,
		headers: { "cache-control": PRIVATE, "referrer-policy": "no-referrer", ...text },
	},
	{
		route: "documents/preview-route.ts previewRoute",
		respond: async () => (await load("features/documents/preview-route.ts", "previewRoute"))(post({}, "{}")),
		status: 200,
		headers: { "cache-control": PRIVATE, ...json },
	},
	{
		route: "documents/written/versions.ts ownFileRoute",
		respond: async () =>
			(await load("features/documents/written/versions.ts", "ownFileRoute", signedOut("viewerActor")))(
				get("/x?format=pdf"),
				params({ documentId: "00000000-0000-4000-8000-000000000001" }),
			),
		status: 404,
		headers: { "cache-control": PRIVATE, ...text },
	},
	{
		route: "documents/written/import-route.ts importRoute",
		respond: async () =>
			(await load("features/documents/written/import-route.ts", "importRoute", signedOut("viewerActor")))(post()),
		status: 200,
		headers: { "cache-control": PRIVATE, ...json },
	},
	{
		route: "meetings/agenda-print.ts agendaRoute",
		respond: async () =>
			(
				await load("features/meetings/agenda-print.ts", "agendaRoute", {
					"@/server/request-context": { getViewer: 'async () => ({ status: "pending_domain" })' },
				})
			)(get(), params({ meetingId: "x" })),
		status: 303,
		headers: { "cache-control": PRIVATE, location: "/missing" },
	},
	{
		route: "organizations/data/export-route.ts exportRoute",
		respond: async () =>
			(await load("features/organizations/data/export-route.ts", "exportRoute", signedOut("organizationSeat")))(get()),
		status: 303,
		headers: { "cache-control": PRIVATE, location: "/organization/pipeline/export/denied" },
	},
	{
		route: "organizations/data/export-route.ts exportRoute, a seat that may not export",
		respond: async () =>
			(
				await load("features/organizations/data/export-route.ts", "exportRoute", {
					"@/server/request-context": { organizationSeat: "async () => ({ authority: {} })" },
					"../pipeline-mount": {
						loadPipelineExport: 'async () => ({ status: "refused", refusal: { code: "access_denied" } })',
					},
				})
			)(get()),
		status: 303,
		headers: { "cache-control": PRIVATE, location: "/organization/pipeline/export/denied" },
	},
	{
		route: "organizations/import/import-route.ts previewRoute",
		respond: async () =>
			(await load("features/organizations/import/import-route.ts", "previewRoute", signedOut("organizationSeat")))(
				post(),
			),
		status: 200,
		headers: { "cache-control": PRIVATE, ...json },
	},
	{
		route: "people/import-export/server.ts templateRoute",
		respond: async () =>
			(await load("features/people/import-export/server.ts", "templateRoute", signedOut("plantSeat")))(get()),
		status: 403,
		headers: { "cache-control": PRIVATE },
	},
	{
		route: "communication/outbox-route.ts outboxRoute",
		respond: async () =>
			(
				await load("features/communication/outbox-route.ts", "outboxRoute", {
					"@everyfield/db/deployment": { isTestDeployment: "() => true" },
					"./outbox.ts": { readOutbox: "async () => []" },
					"../../server/config.ts": { serverEnv: "() => ({})" },
				})
			)(get()),
		status: 200,
		headers: {
			"cache-control": "no-store",
			"content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src https: data:",
			"content-type": "text/html; charset=utf-8",
		},
	},
	{
		route: "communication/unsubscribeOneClick.ts POST",
		respond: async () =>
			(await load("features/communication/unsubscribeOneClick.ts", "POST"))(post(), params({ token: "x" })),
		status: 400,
		headers: { "cache-control": "no-store" },
	},
	{
		route: "notifications/one-click.ts POST",
		respond: async () => (await load("features/notifications/one-click.ts", "POST"))(post(), params({ token: "x" })),
		status: 400,
		headers: { "cache-control": "no-store" },
	},
	{
		route: "people/assessments/document-route.ts GET",
		respond: async () =>
			(
				await load("features/people/assessments/document-route.ts", "GET", {
					"@/server/request-context": { plantSeat: "async () => null" },
					"@everyfield/db/schema": { privateStorage: "() => null" },
				})
			)(get(), params({ personId: "x", commitmentId: "x" })),
		status: 303,
		headers: { "cache-control": PRIVATE, location: "/missing" },
	},
	{
		route: "people/fields/photo-route.ts GET",
		respond: async () =>
			(await load("features/people/fields/photo-route.ts", "GET", signedOut("plantSeat")))(
				get(),
				params({ personId: "x", versionId: "x" }),
			),
		status: 404,
		headers: { "cache-control": "no-store" },
	},
	{
		route: "settings/avatar-route.ts avatarPut",
		respond: async () =>
			(await load("features/settings/avatar-route.ts", "avatarPut"))(
				post(),
				params({ accountId: "x", versionId: "x" }),
			),
		status: 413,
		headers: { "cache-control": PRIVATE },
	},
	{
		route: "wiki/server.ts pdfRoute",
		respond: async () =>
			(
				await load("features/wiki/server.ts", "pdfRoute", {
					"@/server/request-context": { viewerActor: "async () => ({})" },
				})
			)(get("/x?article=0b6f8c52-4a4e-4c7e-9a43-2d4fd1e0a001")),
		status: 200,
		headers: {
			"cache-control": PRIVATE,
			"content-disposition": 'attachment; filename="care-plan.pdf"',
			"content-type": "application/pdf",
		},
	},
	{
		route: "wiki/server.ts pdfRoute, an article that does not exist",
		respond: async () =>
			(
				await load("features/wiki/server.ts", "pdfRoute", {
					"@/server/request-context": { viewerActor: "async () => ({})" },
				})
			)(get("/x?article=not-an-article")),
		status: 303,
		headers: { "cache-control": PRIVATE, location: "/missing" },
	},
	{
		route: "identity/invitation/handler.ts invitationRoute",
		respond: async () =>
			(await load("features/identity/invitation/handler.ts", "invitationRoute"))(
				post({ "content-type": "text/plain" }),
			),
		status: 415,
		headers: { "cache-control": PRIVATE, "referrer-policy": "no-referrer", ...json },
	},
	{
		route: "organizations/invitation/handler.ts relationshipInvitationRoute",
		respond: async () =>
			(await load("features/organizations/invitation/handler.ts", "relationshipInvitationRoute"))(
				post({ "content-type": "text/plain" }),
			),
		status: 415,
		headers: { "cache-control": PRIVATE, "referrer-policy": "no-referrer", ...json },
	},
	{
		route: "server/platform/reads.ts defineReads",
		respond: async () => {
			const { defineReads } = await import(pathToFileURL(join(SRC, "server/platform/reads.ts")).href);
			return defineReads(
				async () => null,
				"access_denied",
				() => ({}),
			)(get());
		},
		status: 200,
		headers: { "cache-control": PRIVATE, ...json },
	},
	{
		route: "server/platform/boundary.ts mutatingRoute",
		respond: async () => {
			const { mutatingRoute } = await import(pathToFileURL(join(SRC, "server/platform/boundary.ts")).href);
			return mutatingRoute(async () => new Response(null))(post({ "sec-fetch-site": "cross-site" }));
		},
		status: 403,
		headers: {
			"cache-control": PRIVATE,
			"referrer-policy": "no-referrer",
			"x-content-type-options": "nosniff",
			...json,
		},
	},
	{
		route: "server/evry/http.ts conversationStreamGet",
		respond: async () =>
			(
				await load("server/evry/http.ts", "conversationStreamGet", {
					"@everyfield/evry": { readConversation: "async () => ({})", observeRun: "async function* () {}" },
					"next/server": {},
					"./index": { requestActor: "async () => ({})" },
					"../database": { requestDatabase: "() => ({})" },
				})
			)(get(), params({ id: "c1" })),
		status: 200,
		headers: {
			"cache-control": "private, no-store, no-transform",
			"content-type": "text/event-stream; charset=utf-8",
			"x-accel-buffering": "no",
			"x-content-type-options": "nosniff",
		},
	},
];

test("INV-security: each route keeps its exact no-store response headers", async () => {
	const seen = [];
	for (const c of cases) {
		const response = await c.respond();
		await response.body?.cancel();
		seen.push({ route: c.route, status: response.status, headers: Object.fromEntries(response.headers) });
	}
	assert.deepEqual(
		seen,
		cases.map(({ route, status, headers }) => ({ route, status, headers })),
	);
});
