import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import type { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { createSeatService } from "../../../packages/domain/src/identity/index.ts";
import { listPeopleRequest } from "../../../packages/contracts/src/people/index.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { PeopleReadContext } from "../../../packages/domain/src/people/core.ts";
import { peopleCsv, peopleReader, readPersonPage } from "../../../packages/domain/src/people/index.ts";
import {
	APP_ORIGIN,
	appCookie,
	appModule,
	closeAppPools,
	flight,
	html,
	inRequest,
	useApp,
} from "../target/wp-056/security-web.mts";
import { ROLES, rolesWorld, type Role, type RolesWorld } from "../target/wp-056/roles-world.mts";

type Handler = (request: Request) => Promise<Response>;
type Page = (props: object) => Promise<unknown>;
type Reply = { status: string; value?: unknown; error?: { code?: string } };

let w: RolesWorld;
let exporter: { exportRoute: Handler };
let seatReads: { GET: Handler };
let peoplePages: { PeoplePage: Page; PersonPage: Page };
let seatPages: { SeatsPage: Page };
before(async () => {
	w = await rolesWorld("staff_people");
	useApp(w.logins.runtime.url.href);
	exporter = await appModule<{ exportRoute: Handler }>("features/people/import-export/server.ts");
	seatReads = await appModule<{ GET: Handler }>("features/identity/seats/read.ts");
	peoplePages = await appModule<{ PeoplePage: Page; PersonPage: Page }>("features/people/routes.tsx");
	seatPages = await appModule<{ SeatsPage: Page }>("features/identity/seats/routes.tsx");
});
after(async () => {
	await closeAppPools();
	await w?.close();
});

const STAFF: readonly Role[] = ["owner", "admin"];
const cookieOf = (role: Role) => appCookie(w.admin, w.people[role].session);
const outcome = (reply: Reply) => (reply.status === "ok" ? "ok" : `refused: ${reply.error?.code}`);
const read = <T extends Reply>(a: RequestActor, run: (tx: never, ctx: PeopleReadContext) => Promise<T>) =>
	gatedTransaction(w.db, (tx) => run(tx as never, new PeopleReadContext(a)));
const almaCommitment = (items: { id: string; commitment?: { state: string } }[]) =>
	items.find((p) => p.id === w.ids.alma)?.commitment?.state;

test("INV-staff-people: the People CSV download gives a file with rows only to an Owner or Admin; a Member and a team-lead Member get a plain refusal", async () => {
	for (const role of ROLES.filter((r) => r !== "director")) {
		const cookie = await cookieOf(role);
		const answer = await inRequest({ cookie }, async () => {
			const response = await exporter.exportRoute(new Request(`${APP_ORIGIN}/api/people/export`));
			return {
				status: response.status,
				type: response.headers.get("content-type"),
				disposition: response.headers.get("content-disposition"),
				text: await response.text(),
			};
		});
		if (STAFF.includes(role)) {
			assert.equal(answer.status, 200, role);
			assert.match(answer.disposition ?? "", /^attachment; filename="people-\d{4}-\d{2}-\d{2}\.csv"$/, role);
			assert.ok(answer.text.includes("Alma,Reyes,alma@example.test"), role);
		} else
			assert.deepEqual(
				answer,
				{
					status: 403,
					type: "text/plain; charset=utf-8",
					disposition: null,
					text: "Your seat can't do this.",
				},
				role,
			);
	}
});

test("INV-staff-people: the domain export and export count answer an Owner or Admin and refuse a Member, a team-lead Member and a network seat", async () => {
	const outcomes: Record<string, Record<string, string>> = {};
	for (const role of ROLES) {
		const a = await w.actor(role);
		outcomes[role] = {
			exportPeople: outcome(await read(a, (tx, ctx) => peopleCsv.exportPeople(tx, ctx, {}))),
			countExport: outcome(await read(a, (tx, ctx) => peopleCsv.countExport(tx, ctx, {}))),
		};
	}
	assert.deepEqual(outcomes, {
		owner: { exportPeople: "ok", countExport: "ok" },
		admin: { exportPeople: "ok", countExport: "ok" },
		lead: { exportPeople: "refused: unavailable", countExport: "refused: unavailable" },
		member: { exportPeople: "refused: unavailable", countExport: "refused: unavailable" },
		director: { exportPeople: "refused: unavailable", countExport: "refused: unavailable" },
	});
});

test("INV-staff-people: a person's commitment reaches only an Owner or Admin through the list, the person, the person page and the stage warnings", async () => {
	const seen: Record<string, unknown> = {};
	for (const role of ROLES.filter((r) => r !== "director")) {
		const a = await w.actor(role);
		const list = await read(a, (tx, ctx) => peopleReader.listPeople(tx, ctx, listPeopleRequest.parse({ limit: 100 })));
		const person = await read(a, (tx, ctx) => peopleReader.getPerson(tx, ctx, { personId: w.ids.alma }));
		const page = await readPersonPage(w.db, new PeopleReadContext(a), { personId: w.ids.alma }, 10, {
			fields: true,
			records: 5,
		});
		const warnings = await read(a, (tx, ctx) => peopleReader.getStatusWarnings(tx, ctx, { personId: w.ids.ben }));
		assert.equal(list.status, "ok", role);
		assert.equal(person.status, "ok", role);
		assert.equal(page.status, "ok", role);
		assert.equal(warnings.status, "ok", role);
		const listed = (list as { value: { items: { id: string; commitment: { state: string } }[] } }).value.items;
		const found = (person as { value: { person: { commitment: unknown } } }).value.person.commitment;
		const paged = (
			page as { value: { found: { person: { commitment: unknown } }; records: { commitments: unknown } | null } }
		).value;
		seen[role] = {
			list: almaCommitment(listed),
			person: found,
			page: paged.found.person.commitment,
			records: paged.records?.commitments ? "records" : null,
			warnings: (warnings as { value: { warnings: string[] } }).value.warnings,
		};
	}
	const staff = (role: Role) => {
		const { evidenceId, revision, ...rest } = (seen[role] as { person: Record<string, unknown> }).person;
		assert.equal(evidenceId, w.ids.commitment, role);
		assert.equal(typeof revision, "string", role);
		assert.deepEqual(rest, { state: "active", kind: "core_group", occurredOn: "2026-10-03" }, role);
		return {
			list: "active",
			person: { evidenceId, revision, ...rest },
			page: { evidenceId, revision, ...rest },
			records: "records",
			warnings: ["commitment_not_recorded"],
		};
	};
	const hidden = {
		list: "unknown",
		person: { state: "unknown" },
		page: { state: "unknown" },
		records: null,
		warnings: [],
	};
	assert.deepEqual(seen, {
		owner: staff("owner"),
		admin: staff("admin"),
		lead: hidden,
		member: hidden,
	});
});

test("INV-staff-people: a commitment filter answers an Owner or Admin and is refused to a Member and a team-lead Member", async () => {
	const outcomes: Record<string, string[]> = {};
	for (const role of ROLES.filter((r) => r !== "director")) {
		const a = await w.actor(role);
		const list = await read(a, (tx, ctx) =>
			peopleReader.listPeople(tx, ctx, listPeopleRequest.parse({ commitment: "active", limit: 100 })),
		);
		const board = await read(a, (tx, ctx) =>
			peopleReader.getPipelineData(tx, ctx, listPeopleRequest.parse({ commitment: "active", view: "pipeline" })),
		);
		outcomes[role] = [
			list.status === "ok"
				? (list as { value: { items: { displayName: string }[] } }).value.items.map((p) => p.displayName).join(",")
				: outcome(list),
			outcome(board),
		];
	}
	assert.deepEqual(outcomes, {
		owner: ["Alma Reyes", "ok"],
		admin: ["Alma Reyes", "ok"],
		lead: ["refused: unavailable", "refused: unavailable"],
		member: ["refused: unavailable", "refused: unavailable"],
	});
});

test("INV-staff-people: the People page offers Export CSV and the commitment column and filter only to an Owner or Admin, and ignores a commitment filter in a Member's address", async () => {
	for (const role of ROLES.filter((r) => r !== "director")) {
		const cookie = await cookieOf(role);
		const element = await inRequest({ cookie }, () =>
			peoplePages.PeoplePage({ searchParams: Promise.resolve({ commitment: "active" }) }),
		);
		const page = await html(element as never, "/people");
		const shown = {
			exportCsv: page.includes("Export CSV"),
			commitment: page.includes("Commitment"),
			committed: page.includes("Committed"),
			ben: page.includes("Ben Cole"),
		};
		assert.deepEqual(
			shown,
			STAFF.includes(role)
				? { exportCsv: true, commitment: true, committed: true, ben: false }
				: { exportCsv: false, commitment: false, committed: false, ben: true },
			role,
		);
	}
});

test("INV-staff-people: the person page shows a Member and a team-lead Member no commitment status or records, and an Owner or Admin the commitment card", async () => {
	for (const role of ROLES.filter((r) => r !== "director")) {
		const cookie = await cookieOf(role);
		const element = await inRequest({ cookie }, () =>
			peoplePages.PersonPage({
				params: Promise.resolve({ personId: w.ids.alma }),
				searchParams: Promise.resolve({}),
			}),
		);
		const rsc = await inRequest({ cookie }, () => flight(element));
		const page = await html(element as never, `/people/${w.ids.alma}`);
		const shown = { committed: page.includes("Committed"), commitment: rsc.includes(w.ids.commitment) };
		assert.deepEqual(
			shown,
			STAFF.includes(role) ? { committed: true, commitment: true } : { committed: false, commitment: false },
			role,
		);
		assert.ok(page.includes("Alma Reyes"), role);
	}
});

test("INV-staff-seats: the seat list read answers an Owner or Admin and refuses a Member, a team-lead Member and a network seat elsewhere", async () => {
	const seats = createSeatService(w.db);
	const outcomes: Record<string, string[] | string> = {};
	for (const role of ROLES) {
		const a = await w.actor(role);
		try {
			const list = await seats.list(a, { workspace: w.plant });
			outcomes[role] = list.items.map((s) => s.displayName).sort();
		} catch (error) {
			outcomes[role] = `refused: ${(error as { code?: string }).code}`;
		}
	}
	const roster = ["Adam Admin", "Lena Lead", "Max Member", "Olivia Owner"];
	assert.deepEqual(outcomes, {
		owner: roster,
		admin: roster,
		lead: "refused: invitation_unavailable",
		member: "refused: invitation_unavailable",
		director: "refused: invitation_unavailable",
	});
});

test("INV-staff-seats: the Seats read route and page give the seat list only to an Owner or Admin; a Member and a team-lead Member get a plain refusal", async () => {
	const names = ["Olivia Owner", "Adam Admin", "Lena Lead", "Max Member"];
	for (const role of ROLES.filter((r) => r !== "director")) {
		const cookie = await cookieOf(role);
		const routed = await inRequest({ cookie }, async () =>
			(await seatReads.GET(new Request(`${APP_ORIGIN}/settings/seats/read?what=seats`))).text(),
		);
		const element = await inRequest({ cookie }, () => seatPages.SeatsPage({}));
		const rsc = await inRequest({ cookie }, () => flight(element));
		const leaked = names.filter((name) => routed.includes(name) || rsc.includes(name));
		if (STAFF.includes(role)) {
			assert.equal((JSON.parse(routed) as { status: string }).status, "ready", role);
			assert.deepEqual(leaked, names, role);
			assert.equal(rsc.includes("Your seat can't see Seats and invitations"), false, role);
		} else {
			const { route: _route, ...refusal } = JSON.parse(routed) as { route?: true };
			assert.deepEqual(refusal, { status: "refused", code: "unavailable" }, role);
			assert.deepEqual(leaked, [], role);
			assert.ok(rsc.includes("Your seat can't see Seats and invitations"), role);
		}
	}
});
