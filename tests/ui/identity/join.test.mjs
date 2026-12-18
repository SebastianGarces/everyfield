import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { BASE, ENGINES, fixture, hydrated, withPage } from "../setup.mjs";

const seed = () => fixture("invitation");
const UNAVAILABLE = "This page is not available";

let env = null;
async function seedDb() {
	if (!env) {
		if (!process.env.DATABASE_URL && !process.env.DATABASE_URL_UNPOOLED) {
			const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], {
				encoding: "utf8",
			}).trim();
			process.loadEnvFile(join(common, "..", "apps/web/.env.local"));
		}
		const { openSeedEnvironment } = await import("../seed-env.mts");
		env = await openSeedEnvironment(seed().origin);
	}
	const { sql } = await import("../../../packages/db/node_modules/drizzle-orm/index.js");
	return { admin: env.admin, sql };
}
async function confirmAddress(email) {
	const { admin, sql } = await seedDb();
	await admin.execute(sql`UPDATE auth_user SET email_verified=true WHERE email=${email}`);
}
async function activePlantSeats(email) {
	const { admin, sql } = await seedDb();
	const result = await admin.execute(
		sql`SELECT count(*)::int n FROM seat s JOIN account a ON a.id=s.account_id JOIN auth_user u ON u.id=a.auth_user_id
			WHERE u.email=${email} AND s.plant_id IS NOT NULL AND s.accepted_at IS NOT NULL AND s.ended_at IS NULL`,
	);
	return result.rows[0].n;
}
async function verificationMails(email) {
	const { admin, sql } = await seedDb();
	const r = await admin.execute(
		sql`SELECT count(*)::int n FROM mail m JOIN account a ON a.id=m.tenant_id JOIN auth_user u ON u.id=a.auth_user_id
			WHERE u.email=${email} AND m.purpose='email_verification'`,
	);
	return r.rows[0].n;
}
test.after(async () => {
	if (env) await env.close();
});

async function trusted(context) {
	await context.setExtraHTTPHeaders({ "x-vercel-forwarded-for": `198.51.100.${1 + Math.floor(Math.random() * 254)}` });
}

async function neverUnavailable(page, step) {
	const shown = await page.getByText(UNAVAILABLE).count();
	assert.equal(shown, 0, `"${UNAVAILABLE}" shown ${step}`);
}

async function openInvitation(page, link, action) {
	const response = await page.goto(BASE + link);
	assert.equal(response?.status(), 200);
	assert.equal(response.request().redirectedFrom(), null);
	await page.getByRole("button", { name: action, exact: true }).waitFor();
}

for (const [name, engine] of ENGINES) {
	test(`BUG-14e01f45633e (${name}): signed-out seat invitation document loads directly`, () =>
		withPage(engine, async (page, context) => {
			const { link, email } = seed().joins[name].seat;
			await trusted(context);
			await openInvitation(page, link, "Create account and join");
			assert.equal(await page.getByLabel("Email").inputValue(), email);
		}));

	test(
		`AC:TARGET-IDN-017 (${name}, 1440px): a signed-out invitee creates an account from the seat link, gets one confirmation email and is seated in the workspace`,
		{ timeout: 180_000 },
		() =>
			withPage(engine, async (page, context) => {
				const { link, email, workspace } = seed().joins[name].seat;
				await trusted(context);
				assert.equal(await page.evaluate(() => innerWidth), 1440);
				const opened = await page.goto(BASE + link).catch(() => {
					throw Error("Seat invitation navigation failed");
				});
				assert.equal(opened?.status(), 200);
				await page.getByRole("button", { name: "Create account and join" }).waitFor({ timeout: 60_000 });
				await page.getByLabel("Your name").fill("Jo Joiner");
				const address = page.getByLabel("Email");
				assert.equal(await address.inputValue(), email);
				assert.equal(await address.isEditable(), false);
				await page.getByLabel("Create a password").fill(seed().password);
				await page.getByRole("button", { name: "Create account and join" }).click();
				await page.getByRole("heading", { name: "Confirm your email to join" }).waitFor({ timeout: 60_000 });
				await neverUnavailable(page, "after sign-up");
				await page.getByText(`We sent a link to ${email}.`).waitFor({ timeout: 60_000 });
				assert.equal(await activePlantSeats(email), 0);
				await confirmAddress(email);
				const signedIn = await context.newPage();
				await openInvitation(signedIn, link, "Accept and join");
				await signedIn.close();
				await page.getByRole("button", { name: "Continue", exact: true }).click();
				await page.getByRole("heading", { name: `You joined ${workspace}` }).waitFor({ timeout: 60_000 });
				await neverUnavailable(page, "after the accept");
				assert.equal(await activePlantSeats(email), 1);
				assert.equal(await verificationMails(email), 1);
				await page.getByRole("button", { name: "Continue", exact: true }).click();
				await page.waitForURL((url) => url.pathname === "/overview", { timeout: 60_000 });
				await hydrated(page);
				await page.getByText(workspace).first().waitFor({ timeout: 60_000 });
			}),
	);

	test(
		`AC:ADR1-004 (${name}): a resident accepts the residency link and lands in My residency`,
		{ timeout: 180_000 },
		() =>
			withPage(engine, async (page, context) => {
				const { link, email, organization } = seed().joins[name].resident;
				await trusted(context);
				await page.goto(BASE + link);
				await page.getByRole("button", { name: "Sign in to answer" }).click();
				await page.getByLabel("Email").fill(email);
				await page.getByLabel("Password", { exact: true }).fill(seed().password);
				await page.getByRole("button", { name: "Sign in and continue" }).click();
				await page.getByRole("button", { name: "Accept and join" }).click({ timeout: 60_000 });
				await page
					.getByRole("heading", { name: `You joined the residency at ${organization}` })
					.waitFor({ timeout: 60_000 });
				await neverUnavailable(page, "after the accept");
				await page.getByRole("link", { name: "Open My residency" }).click();
				await page.waitForURL((url) => url.pathname === "/my-residency", { timeout: 60_000 });
				await page.getByRole("heading", { name: "My residency" }).waitFor({ timeout: 60_000 });
				await page.getByText(`With ${organization}.`).waitFor();
			}),
	);
}
