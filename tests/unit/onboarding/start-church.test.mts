import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { pathToFileURL } from "node:url";
import { DISCOVERY_HOME } from "../../../packages/contracts/src/identity/index.ts";

const at = (path: string) => new URL(`../../../apps/web/src/${path}`, import.meta.url).href;
const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { renderToStaticMarkup } = web("react-dom/server");
let address = new URLSearchParams();
let entry: object = {};

mock.module(pathToFileURL(web.resolve("next/navigation")).href, {
	namedExports: {
		redirect: (to: string) => {
			throw new Error(`redirect ${to}`);
		},
		usePathname: () => "/onboarding",
		useSearchParams: () => address,
		useRouter: () => ({}),
	},
});
mock.module(at("server/request-context.ts"), {
	namedExports: {
		getViewer: async () => ({ status: "active", authority: { actor: { context: { kind: "account" } } } }),
		organizationSeatOf: () => null,
	},
});
mock.module(at("server/sign-in.ts"), { namedExports: { signIn: () => assert.fail("nobody is signed out here") } });
mock.module(at("features/onboarding/mount.ts"), {
	namedExports: {
		onboardingEntry: async () => entry,
		onboardingCommand: () => assert.fail("opening setup runs no command"),
		provisionOrganizationFor: () => assert.fail("no organization is provisioned here"),
		codeLinkFor: async () => null,
	},
});
mock.module(at("features/organizations/mount.ts"), {
	namedExports: { viewerOf: async () => ({ kind: "signed_out" }), namesFor: async () => ({}) },
});
mock.module(at("features/onboarding/foundations.ts"), { namedExports: { FOUNDATION_ARTICLES: [] } });
mock.module(at("features/onboarding/actions.ts"), { namedExports: { runOnboardingCommand: () => assert.fail() } });
mock.module(at("features/onboarding/OrganizationName.tsx"), { namedExports: { OrganizationName: () => null } });
const { OnboardingPage } = await import("../../../apps/web/src/features/onboarding/routes.tsx");

const open = async (search: Record<string, string>) => {
	address = new URLSearchParams(search);
	return renderToStaticMarkup(await OnboardingPage({ searchParams: Promise.resolve(search) }));
};
const isForm = (html: string) => {
	assert.match(html, /Start your church/);
	assert.match(html, /Choose a time zone/);
	assert.match(html, /Create church/);
	assert.match(html, />Back</);
	assert.doesNotMatch(html, /How do you want to start\?/);
};
const id = "00000000-0000-4000-8000-000000000001";
const discovery = {
	kind: "discovery",
	profile: {
		discoveryId: id,
		revision: "1",
		relationships: [],
		reading: { readerAccountId: id, articles: [] },
		documentProposals: [],
	},
};
const neither = { kind: "start", offer: "either", accountRevision: "1" };

test("BUG-open-setup: an address that asks to start a church opens the church form, with and without a Discovery space", async () => {
	entry = discovery;
	isForm(await open({ start: "church" }));
	await assert.rejects(open({}), new Error(`redirect ${DISCOVERY_HOME}`));

	entry = neither;
	isForm(await open({ start: "church" }));
	await assert.rejects(open({}), new Error("redirect /onboarding?step=church"));
	const choice = await open({ step: "church" });
	assert.match(choice, /How do you want to start\?/);
	assert.doesNotMatch(choice, /Choose a time zone/);
});
