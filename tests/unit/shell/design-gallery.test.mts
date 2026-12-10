import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({
	resolve: (specifier, context, next) =>
		specifier === "server-only" ? { url: "data:text/javascript,", shortCircuit: true } : next(specifier, context),
});

const { DesignLayout } = await import("../../../apps/web/src/features/shell/preview/design.tsx");

const open = (vercelEnv: string | undefined) => {
	const before = process.env.VERCEL_ENV;
	if (vercelEnv === undefined) delete process.env.VERCEL_ENV;
	else process.env.VERCEL_ENV = vercelEnv;
	try {
		return DesignLayout({ children: "gallery" });
	} catch (error) {
		return (error as { digest?: string }).digest ?? error;
	} finally {
		if (before === undefined) delete process.env.VERCEL_ENV;
		else process.env.VERCEL_ENV = before;
	}
};

test("INV-route: the design gallery is not found on every deployed app and opens only on a local run", () => {
	for (const deployed of ["production", "preview", "development", "unknown"])
		assert.equal(open(deployed), "NEXT_HTTP_ERROR_FALLBACK;404", deployed);
	assert.equal(open(undefined), "gallery");
});
