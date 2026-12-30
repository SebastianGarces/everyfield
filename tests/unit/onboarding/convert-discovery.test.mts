import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const web = createRequire(root + "apps/web/package.json");
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { ConvertDiscovery } = await import("../../../apps/web/src/features/onboarding/steps/Start.tsx");
const { initialState } = await import("../../../apps/web/src/features/onboarding/model.ts");

const id = (n: number) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, "0")}`;
const OFF = {
	people: false,
	meetings: false,
	tasks: false,
	ministry_teams: false,
	wiki: false,
	activity: false,
	shared_findings: false,
};
const link = (n: number, organizationKind: string, fromCode: boolean) => ({
	relationshipId: id(n),
	organization: { kind: "organization", id: id(n + 10), organizationKind },
	revision: "1",
	consentRevision: "1",
	choices: OFF,
	fromCode,
});
const NAMES = { [id(11)]: "Harvest Network", [id(12)]: "First Church" };
const profile = {
	discoveryId: id(1),
	revision: "1",
	relationships: [link(1, "sending_network", true), link(2, "sending_church", false)],
	reading: { readerAccountId: id(3), articles: [] },
	documentProposals: [],
};
const actions = { edit() {}, run: async () => "ok" };

function rowOf(ending: string[], name: string) {
	const state = initialState({ kind: "discovery", profile } as never, null);
	const html = renderToStaticMarkup(
		createElement(ConvertDiscovery, {
			state: { ...state, drafts: { ...state.drafts, ending } },
			actions,
			names: NAMES,
		}),
	).replaceAll("<!-- -->", "");
	const at = html.indexOf(`${name} <span`);
	assert.ok(at >= 0, html);
	const end = html.indexOf("rounded-md border border-line", at);
	return html.slice(at, end < 0 ? html.indexOf("</fieldset>", at) : end);
}

test("INV-privacy: Start your church names all staff and distinguishes code defaults from carried choices", () => {
	const coded = rowOf([], "Harvest Network");
	assert.match(coded, /What Harvest Network can see once connected/);
	assert.match(coded, /All staff at Harvest Network will see what you share/);
	assert.equal((coded.match(/>Shared</g) ?? []).length, 7);
	assert.doesNotMatch(coded, /Not shared|Nothing new is shared/);
	const invited = rowOf([], "First Church");
	assert.match(invited, /First Church stays connected to your church/);
	assert.match(invited, /Nothing new is shared unless you choose to share it/);
	assert.match(invited, /All staff at First Church will see what you share/);
	assert.doesNotMatch(invited, /can see once connected/);
});

test("Ending the organization-code connection on Start your church replaces its disclosure with the ending line", () => {
	const ended = rowOf([id(1)], "Harvest Network");
	assert.match(ended, /Your connection with Harvest Network ends when the church is created\./);
	assert.doesNotMatch(ended, /can see once connected|All staff at/);
});
