import { createRequire, registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

const web = createRequire(new URL("../../../../apps/web/package.json", import.meta.url));
const COMPILED: Record<string, string> = {
	"react-server-dom-webpack/client": "next/dist/compiled/react-server-dom-webpack/client.node.js",
};
registerHooks({
	resolve: (specifier, context, next) => {
		if (specifier === "server-only" || specifier.endsWith(".css"))
			return { url: "data:text/javascript,", shortCircuit: true };
		const compiled = COMPILED[specifier];
		if (compiled) return { url: pathToFileURL(web.resolve(compiled)).href, shortCircuit: true };
		return next(specifier, context);
	},
});
const react = web("react") as typeof import("react");
const { createElement } = react;
(globalThis as { React?: unknown }).React = react;
const { renderToString } = web("react-dom/server") as typeof import("react-dom/server");
const { AppRouterContext } = web("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, SearchParamsContext } = web("next/dist/shared/lib/hooks-client-context.shared-runtime");

let input = "";
for await (const chunk of process.stdin) input += chunk;
const { module, name, props, pathname, clientRead, inlineMenus } = JSON.parse(input) as {
	module: string;
	name: string;
	props: Record<string, unknown>;
	pathname: string;
	clientRead?: { url: string; body: string };
	inlineMenus?: boolean;
};
if (inlineMenus) {
	registerHooks({
		resolve(specifier, context, next) {
			const resolved = next(specifier, context);
			if (specifier !== "radix-ui") return resolved;
			const source = `export * from "${resolved.url}";
    import { DropdownMenu as menu } from "${resolved.url}";
    export const DropdownMenu = { ...menu, Portal: ({ children }) => React.cloneElement(children, { forceMount: true }) };`;
			return { url: `data:text/javascript,${encodeURIComponent(source)}`, shortCircuit: true };
		},
	});
}
const loaded = (await import(pathToFileURL(module).href)) as Record<string, Parameters<typeof createElement>[0]>;
const noop = () => {};
const router = { push: noop, replace: noop, refresh: noop, prefetch: noop, back: noop, forward: noop };
const view = createElement(loaded[name]!, props);
const url = new URL(pathname, "https://app.everyfield.test");
const tree = createElement(
	AppRouterContext.Provider,
	{ value: router },
	createElement(
		PathnameContext.Provider,
		{ value: url.pathname },
		createElement(SearchParamsContext.Provider, { value: url.searchParams }, view),
	),
);
if (clientRead) {
	const { mount } = await import("../../../unit/evry/fake-dom.mts");
	Object.assign(globalThis, {
		location: url,
		fetch: async (path: string) => {
			if (path !== clientRead.url) throw Error("Unexpected client read");
			return new Response(clientRead.body);
		},
	});
	const page = await mount(() => tree, {});
	process.stdout.write(page.lines().join("\n"));
	await page.unmount();
} else process.stdout.write(renderToString(tree));
