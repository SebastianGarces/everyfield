import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { Connections } from "../../../apps/web/src/features/organizations/Connections.tsx";
import { SignInScreen } from "../../../apps/web/src/features/identity/SignInScreen.tsx";

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { createElement } = web("react");
const { renderToStaticMarkup } = web("react-dom/server");

const screens = JSON.parse(readFileSync(0, "utf8"));
const results: Record<string, string> = {};
for (const key of Object.keys(screens)) {
	const { history, side, canManage, names } = screens[key];
	const element = history
		? createElement(Connections, {
				side,
				canManage,
				zone: "UTC",
				nameOf: ({ id }: { id: string }) => names[id] ?? "Unknown",
				initial: { history, pending: [], received: [], sharing: {}, discovery: {}, foundations: {}, withdrawn: [] },
			})
		: createElement(SignInScreen, { signedIn: null, returnTo: "/settings/sharing" });
	const markup: string = renderToStaticMarkup(element);
	results[key] = markup
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}
console.log(JSON.stringify(results));
