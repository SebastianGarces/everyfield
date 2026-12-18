import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, test } from "node:test";
import { fakeBucket } from "../../../tools/app/bucket.ts";
import { png } from "../../evry/runtime/bucket.mts";
import { BASE, ENGINES, fixture, hydrated, signIn, withPage } from "../setup.mjs";
import { viewers } from "./viewers.mjs";

const { actors, people, bucketPort } = fixture("people");
if (bucketPort) {
	const bucket = fakeBucket(BASE, { accessKey: "synthetic", secret: "synthetic", region: "auto" });
	before(async () => {
		bucket.listen(bucketPort, "127.0.0.1");
		await once(bucket, "listening");
	});
	after(() => bucket.close());
}

const phone = { width: 390, height: 844 };
const more = "More actions";
const add = /Add photo of/;
const change = /Change photo of/;

async function open(page, path, name, access) {
	await page.goto(BASE + path, { timeout: 60000 });
	assert.equal(await page.evaluate(() => window.innerWidth), 390);
	if (access === "read") {
		await hydrated(page);
		await page.getByRole("heading", { name, exact: true }).waitFor();
	} else if (access === "signin") {
		await page.getByRole("heading", { name: "Welcome back" }).waitFor();
		await page.waitForURL((url) => url.pathname === "/signin" && url.searchParams.get("returnTo") === path);
	} else {
		await page.getByRole("heading", { name: access }).waitFor();
	}
}

async function noAction(page, action) {
	const controls = page
		.getByRole("button", { name: action })
		.or(page.getByRole("menuitem", { name: action }))
		.or(page.getByRole("link", { name: action }));
	assert.equal(await controls.count(), 0);
	for (const name of [more, add, change]) {
		const trigger = page.getByRole("button", { name });
		if (!(await trigger.isVisible())) continue;
		await trigger.click();
		await page.getByRole("menu").waitFor();
		assert.equal(await controls.count(), 0);
		await page.keyboard.press("Escape");
		await page.getByRole("menu").waitFor({ state: "hidden" });
	}
}

async function ownerAction(page, name, item) {
	await page.getByRole("button", { name }).click();
	await page.getByRole("menuitem", { name: item }).waitFor();
	await page.keyboard.press("Escape");
	await page.getByRole("menu").waitFor({ state: "hidden" });
}

for (const [browser, engine] of ENGINES) {
	const pictured = "Guest 03";
	let uploaded = false;
	const bare = "Guest 02";
	const path = (name) => "/people/" + people[name];
	for (const [code, role, access] of viewers) {
		test(`INV-people: ${code} ${role} (${browser} 390 px)`, async (t) => {
			await withPage(
				engine,
				async (page, context) => {
					if (code !== "SO") await signIn(context, actors[code]);
					const ownerContext = await context
						.browser()
						.newContext({ viewport: phone, ignoreHTTPSErrors: true, reducedMotion: "reduce" });
					await signIn(ownerContext, actors.OW);
					const owner = await ownerContext.newPage();
					const verify = (name) => open(owner, path(name), name, "read");
					const inspect = async (name, action) => {
						await open(page, path(name), name, access);
						await noAction(page, action);
					};
					await t.test(`PERS.05.${code} cannot retire`, async () => {
						await verify(bare);
						await ownerAction(owner, more, "Retire person");
						await inspect(bare, /retire/i);
						await verify(bare);
						await owner.getByRole("button", { name: "Change stage" }).waitFor();
					});
					await t.test(`PERS.07.${code} cannot set photo`, async () => {
						await verify(bare);
						await ownerAction(owner, add, "Upload a photo");
						await inspect(bare, /photo/i);
						await verify(bare);
						await owner.getByRole("button", { name: add }).waitFor();
					});
					await t.test(`PERS.07.${code} cannot remove photo`, async () => {
						await verify(pictured);
						const image = owner.locator(`img[src*="${path(pictured)}/photo/"]`);
						if (!uploaded) {
							const previous = (await image.count()) ? await image.getAttribute("src") : null;
							await owner
								.locator('input[type=file][accept*="image/png"]')
								.setInputFiles({ name: "portrait.png", mimeType: "image/png", buffer: png });
							if (previous) await owner.locator(`img[src="${previous}"]`).waitFor({ state: "detached" });
							await image.waitFor();
							uploaded = true;
							await verify(pictured);
						}
						await ownerAction(owner, change, "Remove photo");
						const photo = async () => {
							await image.waitFor();
							await image.evaluate((img) => img.decode());
							const src = await image.getAttribute("src");
							const response = await owner.request.get(new URL(src, BASE).href);
							assert.equal(response.status(), 200);
							assert.deepEqual(await response.body(), png);
							return src;
						};
						const original = await photo();
						await inspect(pictured, /photo/i);
						await verify(pictured);
						assert.equal(await photo(), original);
					});
				},
				phone,
			);
		});
	}
}
