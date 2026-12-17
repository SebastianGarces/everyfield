import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { pathToFileURL } from "node:url";

const at = (path: string) => new URL(`../../../apps/web/src/${path}`, import.meta.url).href;
const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const resolved = (specifier: string) => pathToFileURL(web.resolve(specifier)).href;
const unused = () => assert.fail("not used by this page");
const screen = (name: string) => ({ exports: { [name]: () => null } });

const NOT_FOUND = "NEXT_HTTP_ERROR_FALLBACK;404";
mock.module(resolved("server-only"), { exports: {} });
mock.module(resolved("next/navigation"), {
	exports: {
		notFound: () => {
			throw new Error(NOT_FOUND);
		},
		redirect: (to: string) => {
			throw new Error(`redirect ${to}`);
		},
		useRouter: unused,
		usePathname: unused,
		useSearchParams: unused,
	},
});

const seat = { role: "owner", accountId: "a7d1c0de-0000-4000-8000-000000000001", authority: {}, accountName: "Owner" };
mock.module(at("server/request-context.ts"), {
	exports: {
		getViewer: async () => ({ status: "active", discovery: false, displayName: "Owner", email: "owner@example.test" }),
		seatOf: () => seat,
	},
});
mock.module(at("server/sign-in.ts"), { exports: { requireSeat: async () => seat, signIn: unused } });
mock.module(at("server/database.ts"), { exports: { requestDatabase: unused, database: unused } });
mock.module(at("server/platform/tx.ts"), {
	exports: { readTx: (_: string, run: (tx: object) => unknown) => run({}), guardedWrite: unused, readDb: unused },
});
mock.module(at("server/mail/transport.ts"), { exports: { appOrigin: unused, mailReady: unused } });
mock.module(at("features/tasks/mount.ts"), { exports: { tasksMount: unused } });
mock.module(at("features/onboarding/mount.ts"), { exports: { discoverySteps: unused } });
mock.module(at("features/tasks/TasksScreen.tsx"), screen("TasksScreen"));
mock.module(at("features/tasks/DiscoverySteps.tsx"), screen("DiscoverySteps"));
mock.module(at("features/communication/CommunicationScreen.tsx"), screen("CommunicationScreen"));

const refusal = { status: "refused", error: { code: "access_denied" } } as const;
const everyReexportUnused = (specifier: string) =>
	Object.fromEntries(
		[...readFileSync(new URL(resolved(specifier)), "utf8").matchAll(/^export \{([^}]*)\}/gm)]
			.flatMap(([, names]) => names!.split(","))
			.map((name) => name.trim())
			.filter((name) => name && !name.startsWith("type "))
			.map((name) => [name, unused]),
	);
mock.module(resolved("@everyfield/domain/tasks"), {
	exports: {
		...everyReexportUnused("@everyfield/domain/tasks"),
		taskReader: {
			list: async () => ({ status: "ok", value: { items: [], total: 0 } }),
			pageCounts: async () => ({ status: "ok", value: { counts: {}, mine: 0, queue: 0, progress: [] } }),
			get: async () => refusal,
		},
		createTemplateReader: () => ({}),
		createUpNextReader: () => ({}),
		everyfieldRows: () => [],
	},
});
mock.module(resolved("@everyfield/domain/followups"), {
	exports: { ...everyReexportUnused("@everyfield/domain/followups"), followUpReader: {} },
});
let messageDetail: unknown = refusal;
mock.module(resolved("@everyfield/domain/communication"), {
	exports: {
		communicationWriter: { getDetail: async () => messageDetail },
		withCommunicationWrite: unused,
	},
});

const { TasksPage } = await import("../../../apps/web/src/features/tasks/routes.tsx");
const { CommunicationPage } = await import("../../../apps/web/src/features/communication/routes.tsx");

const answer = async (page: Promise<unknown>) => {
	try {
		await page;
		return "page";
	} catch (error) {
		return (error as Error).message;
	}
};
const ID = "1f0e2d3c-4b5a-4968-8776-655443322110";

test("INV-tenancy: a link to a task or message this church cannot read answers not found, not the list", async () => {
	const tasks = (search: Record<string, string>) => answer(TasksPage({ searchParams: Promise.resolve(search) }));
	assert.equal(await tasks({ task: ID }), NOT_FOUND);
	assert.equal(await tasks({ task: "not-a-task" }), NOT_FOUND);
	assert.equal(await tasks({}), "page");

	const messages = () => answer(CommunicationPage({ searchParams: Promise.resolve({ message: ID }) }));
	assert.equal(await messages(), NOT_FOUND);
	messageDetail = { status: "ok", value: { state: "reviewed" } };
	assert.equal(await messages(), `redirect /communication?compose=${ID}&step=review`);
});
