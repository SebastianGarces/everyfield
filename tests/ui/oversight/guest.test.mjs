import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import test from "node:test";
import { BASE, ENGINES, fixture, signIn, withPage } from "../setup.mjs";
import { createDatabase, closeDatabase } from "../../../packages/db/src/client.ts";
import { sql } from "../../../packages/db/src/query.ts";
import { searchPath, testDatabaseUrl } from "../../support/test-database.mts";

function actionId(name) {
	const server = "apps/web/.next/";
	const path = "server/server-reference-manifest.json";
	const file = existsSync(server + "dev/" + path) ? server + "dev/" + path : server + path;
	const { node } = JSON.parse(readFileSync(file, "utf8"));
	const found = Object.entries(node).find(
		([, a]) => a.exportedName === name && a.filename?.endsWith("features/communication/actions.ts"),
	);
	assert.ok(found, name);
	return found[0];
}

async function ownerState(owner, db, data) {
	const plant = data.plants.harvestPoint;
	const response = await owner.goto(BASE + "/communication");
	assert.equal(response.status(), 200);
	for (const subject of ["Private draft", "Past message"])
		await owner.getByText(subject, { exact: true }).first().waitFor();
	await owner.getByRole("button", { name: /Future message/ }).click();
	const panel = owner.getByRole("region", { name: "Scheduled message" });
	const schedule = await panel.getByRole("heading", { name: /^Scheduled for .+/ }).innerText();
	await panel.getByText("It goes to 1 person then.", { exact: false }).waitFor();
	const delivery = await db.execute(sql`SELECT m.scheduled_at::text AS due
		FROM mail m JOIN communication c ON c.id=m.communication_id
		WHERE c.id=${data.guest.scheduled} AND c.plant_id=${plant}
		AND m.recipient_person_id=${data.harvestPointPerson} AND m.state='scheduled'
		AND m.scheduled_at=c.scheduled_at AND m.scheduled_at>now() AND m.sent_at IS NULL`);
	assert.equal(delivery.rows.length, 1, "One unsent delivery due at the scheduled time");
	const projections = [];
	for (const [table, column] of Object.entries({
		plant: "id",
		communication: "plant_id",
		person: "plant_id",
		seat: "plant_id",
		invitation: "tenant_id",
		mail: "tenant_id",
		mail_request: "tenant_id",
		mail_attempt: "tenant_id",
		job: "tenant_id",
		conversation: "tenant_id",
		proposal: "tenant_id",
		file_object: "tenant_id",
		audit_event: "tenant_id",
	})) {
		projections.push(sql`(SELECT md5(jsonb_agg(t ORDER BY id)::text) FROM ${sql.identifier(table)} t
    WHERE ${sql.identifier(column)}=${plant}) AS ${sql.identifier(table)}`);
	}
	const result = await db.execute(sql`SELECT ${sql.join(projections, sql`, `)},
 (SELECT md5(jsonb_agg(e ORDER BY conversation_id,sequence)::text)
  FROM conversation_event e JOIN conversation c ON c.id=e.conversation_id WHERE c.tenant_id=${plant}) AS events`);
	return { ...result.rows[0], schedule, due: delivery.rows[0].due };
}

for (const [name, engine] of ENGINES) {
	test(`INV-privacy: opened invitation at 1440px (${name})`, async (t) => {
		const data = fixture("oversight");
		const g = data.guest;
		assert.equal(data.origin, BASE);
		assert.match(data.schema, /^ui_[a-f0-9]+$/);
		const db = createDatabase({ connectionString: testDatabaseUrl().href, options: searchPath(data.schema), max: 1 });
		t.after(() => closeDatabase(db));
		await withPage(engine, async (page, context) => {
			const staff = await context
				.browser()
				.newContext({ viewport: { width: 1440, height: 900 }, ignoreHTTPSErrors: true });
			await signIn(staff, data.seats.harvestPointOwner.cookie);
			const owner = await staff.newPage();

			await context.setExtraHTTPHeaders({ "x-vercel-forwarded-for": "198.51.100.74" });
			await page.goto(g.link);
			const invitation = async () => {
				await page.getByRole("button", { name: "Create account and join" }).waitFor();
				assert.equal(await page.getByLabel("Email").inputValue(), "gsgarces1@gmail.com");
			};
			await invitation();
			const baseline = await ownerState(owner, db, data);
			for (const key of ["plant", "mail", "communication", "invitation", "job", "proposal", "events"])
				assert.ok(baseline[key], key);
			t.diagnostic(
				"One Owner invitation opened in the test inbox, join available. Captured Owner baseline with historical mail, scheduled message, draft, Evry turns and pending proposal.",
			);
			const attempt = (id, action, run) =>
				t.test(`INV-privacy: ${id} ${action} denied, Owner and deliveries unchanged`, async () => {
					await invitation();
					try {
						await run();
					} finally {
						assert.deepEqual(await ownerState(owner, db, data), baseline);
					}
					await invitation();
				});
			const prompt = await context.newPage();
			const denied = async (path, options = {}) => {
				const r = await context.request.fetch(BASE + path, { ...options, maxRedirects: 0 });
				assert.equal(r.status(), 307);
				const location = new URL(r.headers().location, BASE);
				assert.equal(location.pathname, "/signin");
				assert.equal(location.searchParams.get("returnTo"), path);
				assert.equal(await r.text(), r.headers().location);
				assert.equal(location.origin, BASE);
				await prompt.goto(location.href);
				await prompt.getByRole("button", { name: "Sign in", exact: true }).waitFor({ timeout: 10000 });
				assert.doesNotMatch(
					await prompt.locator("body").innerText(),
					/Harvest Point|Private draft|Private directions|Marcus Hill|sebastian@everyfield[.]app/i,
				);
			};
			const message =
				(action, ...args) =>
				() =>
					denied("/communication", {
						method: "POST",
						headers: {
							origin: BASE,
							accept: "text/x-component",
							"next-action": actionId(action),
							"content-type": "text/plain;charset=UTF-8",
						},
						data: JSON.stringify(args),
					});
			const input = { subject: "Sunday lunch", bodyHtml: "<p>Bring lunch</p>", audience: g.audience };
			const edit = { ...input, communicationId: g.draft };
			const send = (at) =>
				message(
					"handOff",
					{ save: randomUUID(), schedule: randomUUID(), send: randomUUID() },
					"1",
					{ kind: "draft", input: edit },
					at,
				);
			await attempt("MSG.01.GU", "create draft", message("saveDraft", randomUUID(), null, input));
			await attempt("MSG.02.GU", "read draft", () => denied("/communication?compose=" + g.draft + "&step=write"));
			await attempt("MSG.02.GU", "read history", () => denied("/communication?message=" + g.history));
			await attempt("MSG.03.GU", "edit draft", message("saveDraft", randomUUID(), "1", edit));
			await attempt("MSG.04.GU", "delete draft", message("deleteDraft", randomUUID(), "1", g.draft));
			await attempt("MSG.05.GU", "send now", send(null));
			await attempt("MSG.06.GU", "schedule", send(new Date(Date.now() + 86400000).toISOString()));
			await attempt("MSG.07.GU", "cancel schedule", message("cancelScheduled", randomUUID(), "1", g.scheduled));
			await attempt("MSG.08.GU", "resend to non-openers", message("saveResend", randomUUID(), g.history));
			await attempt("OVSG.01.GU", "plant list", () => denied("/network"));
			await attempt("OVSG.02.GU", "plant details", () => denied("/network/plants/" + data.plants.harvestPoint));
			await attempt("OVSG.03.GU", "sending church roster", () => denied("/network/sending-churches"));
			const evry = (path, body) => async () => {
				const r = await context.request.fetch(BASE + "/api/evry/" + path, {
					method: body ? "POST" : "GET",
					headers: { origin: BASE },
					data: body,
				});
				assert.equal(r.status(), 403);
				const reply = await r.json();
				assert.match(reply.error.correlationId, /^[a-f0-9-]{36}$/);
				assert.deepEqual(reply, {
					error: {
						code: "access_denied",
						outcome: "refused",
						retry: "never",
						correlationId: reply.error.correlationId,
					},
				});
			};
			const chat = "conversations/" + g.idle;
			const { id, digest, revision } = g.proposal;
			const proposal = "proposals/" + id;
			await attempt(
				"EVRY.01.GU",
				"ask",
				evry(chat + "/turns", {
					requestKey: randomUUID(),
					text: "Who leads the team?",
					references: [],
					attachments: [],
				}),
			);
			await attempt("EVRY.02.GU", "history", evry("conversations/" + g.retry));
			await attempt("EVRY.03.GU", "stop", evry("conversations/" + g.active + "/cancel", {}));
			await attempt("EVRY.03.GU", "retry", evry("conversations/" + g.retry + "/retry", { requestKey: randomUUID() }));
			await attempt("EVRY.04.GU", "approve", evry(proposal + "/approve", { revision, digest }));
			await attempt(
				"EVRY.05.GU",
				"revise",
				evry(proposal + "/revise", {
					revision,
					operation: "people.updatePerson",
					input: { personId: data.harvestPointPerson, patch: { city: "Denver" } },
				}),
			);
			await attempt("EVRY.05.GU", "cancel", evry(proposal + "/cancel", {}));
			await attempt("EVRY.06.GU", "attach photo", evry(chat + "/attachments", { name: "team.jpg", byteLength: 2048 }));
			await attempt("EVRY.06.GU", "attach file", evry(chat + "/attachments", { name: "team.pdf", byteLength: 4096 }));
		});
	});
}
