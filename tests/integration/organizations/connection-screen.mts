import assert from "node:assert/strict";
import { sharingEntry } from "../../../apps/web/src/features/organizations/sharing-entry.tsx";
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
	const { who, history, residencies, names } = screens[key];
	const element = await sharingEntry(
		who,
		(returnTo) => {
			assert.equal(returnTo, "/settings/sharing");
			return createElement(SignInScreen, { signedIn: null, returnTo });
		},
		async ({ viewer }) => ({
			residencies,
			content: createElement(Connections, {
				side: viewer.kind === "plant" || viewer.kind === "discovery" ? "subject" : "organization",
				canManage: viewer.canManage,
				zone: "UTC",
				nameOf: ({ id }: { id: string }) => names[id] ?? "Unknown",
				initial: { history, pending: [], received: [], sharing: {}, discovery: {}, foundations: {}, withdrawn: [] },
			}),
		}),
	);
	const markup: string = renderToStaticMarkup(element);
	results[key] = markup
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}
console.log(JSON.stringify(results));
