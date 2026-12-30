import { existsSync, statSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC = fileURLToPath(new URL("../../../apps/web/src/", import.meta.url));
const web = createRequire(join(SRC, "../package.json"));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const REACT = JSON.stringify(pathToFileURL(web.resolve("react")).href);
const STUB: Record<string, string> = {
	link: `import { createElement } from ${REACT}; export default ({ href, prefetch, ...p }) => createElement("a", { href: String(href), ...p });`,
	image: `import { createElement } from ${REACT}; export default ({ src, priority, placeholder, quality, fill, preload, ...p }) => createElement("img", { src: src.src ?? src, ...p });`,
};

const withExtension = (path: string) =>
	[path, `${path}.ts`, `${path}.tsx`].find((p) => existsSync(p) && statSync(p).isFile()) ?? path;
registerHooks({
	resolve: (specifier, context, next) => {
		if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
		if (specifier === "next/link" || specifier === "next/image")
			return { url: `file:///next-stub/${specifier.slice(5)}.mjs`, shortCircuit: true };
		if (specifier.startsWith("@/"))
			return next(pathToFileURL(withExtension(join(SRC, specifier.slice(2)))).href, context);
		if (specifier.startsWith(".") && context.parentURL?.startsWith("file:") && !/\.\w+$/.test(specifier))
			return next(
				pathToFileURL(withExtension(join(dirname(fileURLToPath(context.parentURL)), specifier))).href,
				context,
			);
		return next(specifier, context);
	},
	load: (url, context, next) =>
		url.startsWith("file:///next-stub/")
			? { format: "module", source: STUB[url.slice(18, -4)], shortCircuit: true }
			: /\.(?:jpg|png|webp|svg)$/.test(url)
				? {
						format: "module",
						source: `export default ${JSON.stringify({ src: url, width: 1, height: 1 })};`,
						shortCircuit: true,
					}
				: next(url, context),
});

const load = async <T,>(file: string) => (await import(pathToFileURL(join(SRC, file)).href)) as T;

export { load, createElement, renderToStaticMarkup };
