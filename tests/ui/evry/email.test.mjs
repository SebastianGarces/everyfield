import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { test } from "node:test";
import { BASE, ENGINES, fixture, hydrated, signIn, withPage } from "../setup.mjs";

const owner = () => fixture("people").owner.cookie;
const SUBJECT = "Sunday's interest meeting";

let db = null;
async function database() {
	if (db) return db;
	if (!process.env.DATABASE_URL && !process.env.DATABASE_URL_UNPOOLED) {
		const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], {
			encoding: "utf8",
		}).trim();
		process.loadEnvFile(join(common, "..", "apps/web/.env.local"));
	}
	const { openSeedEnvironment } = await import("../seed-env.mts");
	const { sql } = await import("../../../packages/db/node_modules/drizzle-orm/index.js");
	const env = await openSeedEnvironment(fixture("people").origin);
	const plant = fixture("people").plant;
	const rows = async (query) => (await env.admin.execute(query)).rows;
	db = {
		sql,
		rows,
		plant,
		async message(subject = SUBJECT) {
			return (
				await rows(sql`SELECT id,state,revision::text,to_char(scheduled_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS scheduled_at,
					subject,body_text,audience FROM communication WHERE plant_id=${plant}::uuid AND subject=${subject} ORDER BY created_at DESC LIMIT 1`)
			)[0];
		},
		async count(subject = SUBJECT) {
			return (
				await rows(sql`SELECT count(*)::int n FROM communication WHERE plant_id=${plant}::uuid AND subject=${subject}`)
			)[0].n;
		},
		async mail(id) {
			return rows(sql`SELECT m.state,m.provider_message_id,to_char(m.scheduled_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS scheduled_at,
				p.display_name FROM mail m LEFT JOIN person p ON p.id=m.recipient_person_id
				WHERE m.tenant_id=${plant}::uuid AND m.logical_key LIKE ${"communication/" + id + "/%"} ORDER BY p.display_name`);
		},
		async requests(id) {
			return (
				await rows(sql`SELECT count(DISTINCT r.id)::int n FROM mail_request r JOIN mail_request_member mem ON mem.request_id=r.id
					JOIN mail m ON m.id=mem.mail_id WHERE m.logical_key LIKE ${"communication/" + id + "/%"}`)
			)[0].n;
		},
		async attempts(id) {
			return (
				await rows(sql`SELECT count(*)::int n FROM mail_attempt a JOIN mail_request_member mem ON mem.request_id=a.request_id
					JOIN mail m ON m.id=mem.mail_id WHERE m.logical_key LIKE ${"communication/" + id + "/%"}`)
			)[0].n;
		},
		close: () => env.close(),
	};
	return db;
}
test.after(async () => {
	if (!db) return;
	try {
		await silence(false);
	} finally {
		await db.close();
	}
});

const UNANSWERED = ".unanswered";
const silence = async (on) => {
	if (!on && !db) return;
	const d = await database();
	await d.rows(
		on
			? d.sql`UPDATE dev_outbox SET message_id = message_id || ${UNANSWERED} WHERE message_id LIKE 'capture-%' AND message_id NOT LIKE ${"%" + UNANSWERED}`
			: d.sql`UPDATE dev_outbox SET message_id = left(message_id, -${UNANSWERED.length}::int) WHERE message_id LIKE ${"%" + UNANSWERED}`,
	);
};

async function newChat(panel) {
	await panel.getByRole("button", { name: "History" }).click();
	await panel.getByRole("button", { name: "New chat" }).click();
}
async function openEvry(page, context, cookie = owner()) {
	await signIn(context, cookie);
	await page.goto(`${BASE}/communication`);
	await hydrated(page);
	await page.getByRole("button", { name: "Ask Evry" }).click();
	const panel = page.getByRole("dialog", { name: "Evry" });
	await newChat(panel);
	return panel;
}
async function ask(panel, text, heading) {
	await panel.getByRole("button", { name: "Stop" }).waitFor({ state: "hidden", timeout: 120_000 });
	const regions = panel.getByRole("region", { name: heading });
	const seen = await regions.count();
	const box = panel.getByLabel("Message Evry");
	await box.fill(text);
	await box.press("Enter");
	const card = regions.nth(seen);
	await card.waitFor({ timeout: 120_000 });
	return card;
}
const headIcon = (card) =>
	card
		.locator("h3 svg")
		.first()
		.locator("path")
		.evaluateAll((paths) => paths.map((path) => path.getAttribute("d")).join(" "));
async function approve(card) {
	await card.getByRole("button", { name: "Approve" }).focus();
	await card.page().keyboard.press("Enter");
}
async function checkMessage(page, id, status) {
	await page.goto(`${BASE}/communication?message=${id}`);
	await hydrated(page);
	const row = page.getByRole("main").locator('button[aria-current="true"]');
	await row.getByText(SUBJECT, { exact: true }).waitFor({ timeout: 90_000 });
	await row.getByText(status, { exact: true }).waitFor();
	assert.doesNotMatch(await row.innerText(), /delivered/i);
}
const done = (panel, heading) => panel.getByRole("region", { name: heading }).last();

async function heldByService(d, id) {
	const waiting = await d.rows(
		d.sql`SELECT m.id,to_char(m.scheduled_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS scheduled_at
			FROM mail m WHERE m.tenant_id=${d.plant}::uuid AND m.logical_key LIKE ${"communication/" + id + "/%"} AND m.state='scheduled'`,
	);
	for (const row of waiting) {
		const capture = `capture-${randomUUID()}`;
		await d.rows(d.sql`INSERT INTO dev_outbox (message_id, sender, recipient, subject, html, body_text, scheduled_at)
			VALUES (${capture}, 'held@example.test', 'held@example.test', ${SUBJECT}, '', '', ${row.scheduled_at}::timestamptz)`);
		await d.rows(d.sql`UPDATE mail SET state='accepted',provider_message_id=${capture} WHERE id=${row.id}::uuid`);
	}
}

async function scheduledFriday(panel, d, held = true) {
	const draft = await ask(
		panel,
		"Draft an email to the launch team inviting them to Sunday's interest meeting.",
		"Review before saving",
	);
	await approve(draft);
	await done(panel, "Saved").waitFor({ timeout: 90_000 });
	const schedule = await ask(panel, "Schedule it for Friday at 9am", "Review before scheduling");
	await approve(schedule);
	await done(panel, /^Scheduled for Fri, 9:00 AM/).waitFor({ timeout: 90_000 });
	const message = await d.message();
	if (held) await heldByService(d, message.id);
	return message;
}

for (const [engine, launcher] of ENGINES) {
	const run = (body) => withPage(launcher, body, { width: 390, height: 844 });

	test(`(${engine}): a draft review shows subject, audience, recipient count and body, and saves nothing`, () =>
		run(async (page, context) => {
			const d = await database();
			const before = await d.count();
			const panel = await openEvry(page, context);
			const card = await ask(
				panel,
				"Draft an email to the launch team inviting them to Sunday's interest meeting.",
				"Review before saving",
			);
			const text = await card.innerText();
			assert.match(text, /Subject\s*Sunday's interest meeting/);
			assert.match(text, /Launch team/);
			assert.match(text, /3 get it/);
			assert.match(text, /3 left out/);
			assert.match(text, /interest meeting on Sunday at 4 pm/);
			assert.match(text, /Nothing is saved until you approve/);
			assert.match(text, /Approving saves the draft in Messages without sending it/);
			assert.equal(await d.count(), before, "nothing is saved before the planter approves");
		}));

	test(`(${engine}): approving the draft saves it in Messages with no mail and no email service call`, () =>
		run(async (page, context) => {
			const d = await database();
			const before = await d.count();
			const panel = await openEvry(page, context);
			const card = await ask(
				panel,
				"Draft an email to the launch team inviting them to Sunday's interest meeting.",
				"Review before saving",
			);
			await approve(card);
			await done(panel, "Saved").waitFor({ timeout: 90_000 });
			assert.equal(await d.count(), before + 1);
			const draft = await d.message();
			assert.equal(draft.state, "draft");
			assert.deepEqual(draft.audience.groups, ["launch_team"]);
			assert.match(draft.body_text, /interest meeting on Sunday at 4 pm/);
			assert.deepEqual(await d.mail(draft.id), [], "no mail row");
			assert.equal(await d.attempts(draft.id), 0, "no mail attempt");
			assert.equal(await d.requests(draft.id), 0, "no email service call");
			await page.goto(`${BASE}/communication?compose=${draft.id}&step=write`);
			await hydrated(page);
			assert.equal(await page.getByLabel("Subject").inputValue(), SUBJECT);
			await page
				.getByText(/interest meeting on Sunday at 4 pm/)
				.first()
				.waitFor({ timeout: 90_000 });
		}));

	test(`(${engine}): the schedule review names who gets it, who is left out and why, the content and the send time`, () =>
		run(async (page, context) => {
			const d = await database();
			const panel = await openEvry(page, context);
			const draft = await ask(
				panel,
				"Draft an email to the launch team inviting them to Sunday's interest meeting.",
				"Review before saving",
			);
			await approve(draft);
			await done(panel, "Saved").waitFor({ timeout: 90_000 });
			const card = await ask(panel, "Schedule it for Friday at 9am", "Review before scheduling");
			const text = await card.innerText();
			for (const name of ["Lena Ortiz", "Marcus Webb", "Rosa Bennett"]) assert.match(text, new RegExp(name));
			assert.match(text, /Will get it\s*\(3\)/);
			assert.match(text, /Left out\s*\(3\)/);
			assert.match(text, /Priya Nair\s*Blocked after a bounce/);
			assert.match(text, /Dana Cole\s*Unsubscribed/);
			assert.match(text, /Noah Quinn\s*No email address/);
			assert.match(text, /Subject\s*Sunday's interest meeting/);
			assert.match(text, /What each person sees\s*Hi (Lena Ortiz|Marcus Webb|Rosa Bennett),/);
			assert.match(
				text,
				/Sends\s*Fri, [A-Z][a-z]{2} \d+, 9:00 AM \S+ \([A-Za-z ]+\)/,
				"the day, 9:00 AM and the zone name",
			);
			assert.equal((await d.message()).state, "draft", "nothing is scheduled before approval");
			const far = await ask(panel, "Schedule it for 45 days from now at 9am", "Can't schedule this email");
			assert.match(await far.innerText(), /Everyfield can hold an email for up to 30 days/);
			assert.equal(
				await far.getByRole("button", { name: "Approve" }).count(),
				0,
				"a time outside the window cannot be approved",
			);
			const past = await ask(panel, "Schedule it for yesterday at 9am", "Can't schedule this email");
			assert.match(await past.innerText(), /already passed/);
			assert.equal(await past.getByRole("button", { name: "Approve" }).count(), 0);
		}));

	test(`(${engine}): a schedule that is not approved, or whose approval lapsed, is refused as review required`, () =>
		run(async (page, context) => {
			const d = await database();
			const panel = await openEvry(page, context);
			const draft = await ask(
				panel,
				"Draft an email to the launch team inviting them to Sunday's interest meeting.",
				"Review before saving",
			);
			await approve(draft);
			await done(panel, "Saved").waitFor({ timeout: 90_000 });
			const before = await d.message();
			const card = await ask(panel, "Schedule it for Friday at 9am", "Review before scheduling");
			assert.equal(await d.requests(before.id), 0);
			const id = await card.evaluate((el) => el.getAttribute("data-proposal"));
			await d.rows(d.sql`UPDATE proposal SET expires_at=clock_timestamp()-interval '1 second' WHERE id=${id}::uuid`);
			await approve(card);
			const expired = panel.getByRole("region", { name: "Expired" }).last();
			await expired.waitFor({ timeout: 90_000 });
			assert.match(await expired.innerText(), /Review required/);
			const after = await d.message();
			assert.deepEqual(
				[after.state, after.revision, after.scheduled_at],
				[before.state, before.revision, before.scheduled_at],
			);
			assert.equal(await d.requests(before.id), 0, "the email service got no call");
		}));

	test(`(${engine}): approving the schedule makes one schedule request and Messages shows the same scheduled message`, () =>
		run(async (page, context) => {
			const d = await database();
			const panel = await openEvry(page, context);
			const message = await scheduledFriday(panel, d, false);
			const card = done(panel, /^Scheduled for Fri, 9:00 AM/);
			const text = await card.innerText();
			assert.match(text, /Waiting\s*3/);
			assert.match(text, /Left out\s*3/);
			assert.match(
				text,
				/Everyfield keeps this email until Fri, 9:00 AM CT, then hands it to the email service\. Anyone who unsubscribes before then doesn't get it\./,
			);
			assert.doesNotMatch(
				text,
				/email service accepted|Accepted|Refused|Unknown/,
				"the email service was not asked yet",
			);
			assert.doesNotMatch(text, /delivered/i, "the card never says delivered");
			assert.equal(message.state, "scheduled");
			assert.equal(await d.requests(message.id), 1, "one frozen send request");
			const mail = await d.mail(message.id);
			const waiting = mail.filter((m) => m.state === "scheduled");
			assert.deepEqual(
				waiting.map((m) => m.display_name),
				["Lena Ortiz", "Marcus Webb", "Rosa Bennett"],
			);
			assert.ok(
				waiting.every((m) => m.scheduled_at === message.scheduled_at && !m.provider_message_id),
				"each recipient waits in Everyfield for the reviewed time; the email service gets it then (T-241)",
			);
			await checkMessage(page, message.id, "Scheduled");
		}));

	test(`(${engine}): a card with no saved result and a lapsed approval says so and offers no Try again`, () =>
		run(async (page, context) => {
			const d = await database();
			const panel = await openEvry(page, context);
			const draft = await ask(
				panel,
				"Draft an email to the launch team inviting them to Sunday's interest meeting.",
				"Review before saving",
			);
			await approve(draft);
			await done(panel, "Saved").waitFor({ timeout: 90_000 });
			const schedule = await ask(panel, "Schedule it for Friday at 9am", "Review before scheduling");
			const id = await schedule.evaluate((el) => el.getAttribute("data-proposal"));
			await approve(schedule);
			await done(panel, /^Scheduled for Fri, 9:00 AM/).waitFor({ timeout: 90_000 });
			await d.rows(
				d.sql`UPDATE proposal SET outcome='failed',receipt='{"reached":true}'::jsonb,expires_at=clock_timestamp()-interval '1 second' WHERE id=${id}::uuid`,
			);
			await page.reload();
			await hydrated(page);
			await page.getByRole("button", { name: "Ask Evry" }).click();
			const card = page.getByRole("dialog", { name: "Evry" }).locator(`[data-proposal="${id}"]`);
			await card.getByText(/approval expired/).waitFor({ timeout: 90_000 });
			assert.doesNotMatch(await card.innerText(), /Try again\./);
			assert.equal(await card.getByRole("button", { name: "Try again" }).count(), 0);
		}));

	test(`(${engine}): a time change shows old and new time and the new time only after the email service confirms`, () =>
		run(async (page, context) => {
			const d = await database();
			const panel = await openEvry(page, context);
			const message = await scheduledFriday(panel, d);
			await silence(true);
			try {
				const card = await ask(panel, "Move the Friday email to Saturday at 9am", "Review the new time");
				const text = await card.innerText();
				assert.match(text, /Fri, [A-Z][a-z]{2} \d+, 9:00 AM/);
				assert.match(text, /Sat, [A-Z][a-z]{2} \d+, 9:00 AM/);
				assert.match(text, /Recipients and content stay the same/);
				await approve(card);
				const unconfirmed = done(panel, "Time change not confirmed");
				await unconfirmed.waitFor({ timeout: 90_000 });
				assert.doesNotMatch(await unconfirmed.getByRole("heading").innerText(), /Moved to/);
				const held = await d.mail(message.id);
				assert.ok(
					held.filter((m) => m.state === "accepted").every((m) => m.scheduled_at === message.scheduled_at),
					"no recipient moved",
				);
				await silence(false);
				await unconfirmed.getByRole("button", { name: "Check again" }).click();
				await done(panel, /^Moved to Sat, 9:00 AM/).waitFor({ timeout: 90_000 });
			} finally {
				await silence(false);
			}
			const moved = await d.message();
			assert.notEqual(moved.scheduled_at, message.scheduled_at);
			assert.ok(
				(await d.mail(moved.id))
					.filter((m) => m.state === "accepted")
					.every((m) => m.scheduled_at === moved.scheduled_at),
			);
			assert.equal(await d.requests(moved.id), 1, "the time change made no second send");
		}));

	test(`(${engine}): a schedule the email service did not answer refuses a time change on the card`, () =>
		run(async (page, context) => {
			const d = await database();
			const panel = await openEvry(page, context);
			const draft = await ask(
				panel,
				"Draft an email to the launch team inviting them to Sunday's interest meeting.",
				"Review before saving",
			);
			await approve(draft);
			await done(panel, "Saved").waitFor({ timeout: 90_000 });
			const schedule = await ask(panel, "Schedule it for Friday at 9am", "Review before scheduling");
			await approve(schedule);
			await done(panel, /^Scheduled for Fri, 9:00 AM/).waitFor({ timeout: 90_000 });
			const message = await d.message();
			const before = message.scheduled_at;
			await d.rows(
				d.sql`UPDATE mail SET state='unknown' WHERE tenant_id=${d.plant}::uuid AND logical_key LIKE ${"communication/" + message.id + "/%"} AND state='scheduled'`,
			);
			const card = await ask(panel, "Move the Friday email to Saturday at 9am", "Can't move this email");
			assert.match(await card.innerText(), /has not answered about every recipient of this message/);
			assert.equal(await card.getByRole("button", { name: "Approve" }).count(), 0, "nothing to approve");
			assert.doesNotMatch(await card.innerText(), /Approve by|Recipients and content stay the same/);
			const now = await d.message();
			assert.equal(now.id, message.id);
			assert.equal(now.scheduled_at, before, "the saved time stays");
		}));

	test(`(${engine}): a cancel says Cancelled only after the email service confirms, and Check again asks again`, () =>
		run(async (page, context) => {
			const d = await database();
			const panel = await openEvry(page, context);
			const message = await scheduledFriday(panel, d);
			const tick = await headIcon(done(panel, /^Scheduled for Fri/));
			const scheduled = await d.mail(message.id);
			assert.equal(scheduled.filter((m) => m.state === "accepted").length, 3);
			const confirmed = async () =>
				(
					await d.rows(d.sql`SELECT o.message_id FROM dev_outbox o JOIN mail m ON m.provider_message_id=o.message_id
					WHERE m.logical_key LIKE ${"communication/" + message.id + "/%"} AND o.cancelled`)
				).length;
			const dismissed = await ask(panel, "Cancel the Friday email", "Review before cancelling");
			await dismissed.getByRole("button", { name: "Close review" }).click();
			const closed = done(panel, "Review closed");
			await closed.waitFor({ timeout: 90_000 });
			const closedText = await closed.innerText();
			assert.match(closedText, /The message still sends at its set time/);
			assert.doesNotMatch(closedText, /\bCancelled\b/);
			assert.notEqual(await headIcon(closed), tick);
			assert.deepEqual(await d.mail(message.id), scheduled, "closing the review leaves the schedule intact");
			await silence(true);
			try {
				const card = await ask(panel, "Cancel the Friday email", "Review before cancelling");
				const text = await card.innerText();
				assert.match(text, /Subject\s*Sunday's interest meeting/);
				assert.match(text, /Was set for\s*Fri, [A-Z][a-z]{2} \d+, 9:00 AM/);
				assert.match(text, /People\s*3 people/);
				await approve(card);
				const unconfirmed = done(panel, "Cancel not confirmed");
				await unconfirmed.waitFor({ timeout: 90_000 });
				assert.notEqual(await headIcon(unconfirmed), tick, "only a confirmed result carries the tick");
				assert.equal((await d.mail(message.id)).filter((m) => m.state === "cancelled").length, 0);
				const unconfirmedText = await unconfirmed.innerText();
				assert.match(unconfirmedText, /It may still go out Fri, [A-Z][a-z]{2} \d+, 9:00 AM/);
				assert.match(unconfirmedText, /Affected \(3\)/);
				await checkMessage(page, message.id, "Cancel not confirmed");
				await silence(false);
				assert.equal(await confirmed(), 0);
				await page.getByRole("button", { name: "Ask Evry" }).click();
				await done(panel, "Cancel not confirmed").getByRole("button", { name: "Check again" }).click();
				await done(panel, "Cancelled").waitFor({ timeout: 90_000 });
				assert.equal(await headIcon(done(panel, "Cancelled")), tick);
				assert.equal(
					await done(panel, "Cancelled").getByRole("status").innerText(),
					`Done. I cancelled the email “${SUBJECT}”.`,
				);
			} finally {
				await silence(false);
			}
			assert.equal((await d.mail(message.id)).filter((m) => m.state === "cancelled").length, 3);
			assert.equal(await confirmed(), 3, "Check again cancelled all three at the email service");
			await checkMessage(page, message.id, "Cancelled");
		}));

	test(`(${engine}): a replacement is scheduled only when every original send is confirmed cancelled`, () =>
		run(async (page, context) => {
			const d = await database();
			const panel = await openEvry(page, context);
			const original = await scheduledFriday(panel, d);
			const tick = await headIcon(done(panel, /^Scheduled for Fri/));
			const card = await ask(
				panel,
				"Replace the body of the Friday email with: We moved to 5 pm. Please arrive by 4:45.",
				"Review the replacement",
			);
			const text = await card.innerText();
			assert.match(text, /Body now/);
			assert.match(text, /interest meeting on Sunday at 4 pm/);
			assert.match(text, /Body after\s*We moved to 5 pm/);
			assert.match(text, /cancelled first/);
			assert.match(text, /only after every cancel is confirmed/);
			await silence(true);
			try {
				await approve(card);
				const blocked = done(panel, /^Not replaced/);
				await blocked.waitFor({ timeout: 90_000 });
				assert.notEqual(await headIcon(blocked), tick, "only a confirmed result carries the tick");
				const blockedText = await blocked.innerText();
				assert.match(blockedText, /Nothing new was scheduled/);
				assert.match(blockedText, /Lena Ortiz\s*Cancel not confirmed/);
				assert.match(blockedText, /the original email still goes out Fri, [A-Z][a-z]{2} \d+, 9:00 AM/);
				assert.match(blockedText, /New body, not scheduled\s*We moved to 5 pm/);
			} finally {
				await silence(false);
			}
			const sameSubject = await d.rows(
				d.sql`SELECT id,state FROM communication WHERE plant_id=${d.plant}::uuid AND subject=${SUBJECT} AND created_at>(SELECT created_at FROM communication WHERE id=${original.id}::uuid)`,
			);
			assert.deepEqual(sameSubject, [], "no replacement was saved or scheduled");
			await done(panel, /^Not replaced/)
				.getByRole("button", { name: "Check again" })
				.click();
			const replaced = done(panel, /^Replacement scheduled for Fri, 9:00 AM/);
			await replaced.waitFor({ timeout: 120_000 });
			const replacedText = await replaced.innerText();
			assert.match(replacedText, /The old send is cancelled\. Everyfield keeps this email until Fri, 9:00 AM/);
			assert.doesNotMatch(replacedText, /email service accepted|delivered/i);
			assert.equal((await d.mail(original.id)).filter((m) => m.state === "cancelled").length, 3);
			const replacement = await d.rows(
				d.sql`SELECT id,state,body_text FROM communication WHERE plant_id=${d.plant}::uuid AND subject=${SUBJECT} AND id<>${original.id}::uuid ORDER BY created_at DESC LIMIT 1`,
			);
			assert.equal(replacement[0].state, "scheduled");
			assert.match(replacement[0].body_text, /We moved to 5 pm/);
			assert.equal(await d.requests(replacement[0].id), 1, "one new schedule request");
		}));

	test(`(${engine}): a message that changed after the review refuses the approval and offers a new review`, () =>
		run(async (page, context) => {
			const d = await database();
			const panel = await openEvry(page, context);
			const message = await scheduledFriday(panel, d);
			const card = await ask(panel, "Move the Friday email to Saturday at 9am", "Review the new time");
			const messagesPage = await context.newPage();
			await messagesPage.goto(`${BASE}/communication?message=${message.id}`);
			await hydrated(messagesPage);
			await messagesPage.getByRole("button", { name: "Cancel scheduled email", exact: true }).first().click();
			await messagesPage.getByRole("alertdialog").getByRole("button", { name: "Cancel scheduled email" }).click();
			await messagesPage
				.getByText(/Cancelled for \d+ (person|people)\./)
				.first()
				.waitFor({ timeout: 90_000 });
			await messagesPage.close();
			assert.equal((await d.mail(message.id)).filter((m) => m.state === "cancelled").length, 3);
			const moved = await d.message();
			await approve(card);
			const stale = panel.getByRole("region", { name: "Message changed" }).last();
			await stale.waitFor({ timeout: 90_000 });
			const staleText = await stale.innerText();
			assert.match(staleText, /This message changed since the review/);
			assert.doesNotMatch(staleText, /stay the same/, "a stale card promises nothing");
			assert.equal(await stale.getByRole("button", { name: "Approve" }).isDisabled(), true);
			assert.equal((await d.message()).scheduled_at, moved.scheduled_at, "the time did not move");
			await stale.getByRole("button", { name: "Review again" }).click();
			await stale.getByText(/no longer waiting to send/).waitFor({ timeout: 90_000 });
		}));

	test(`(${engine}): a review whose message was deleted calls it a message and changes nothing`, () =>
		run(async (page, context) => {
			const d = await database();
			const panel = await openEvry(page, context);
			const draft = await ask(
				panel,
				"Draft an email to the launch team inviting them to Sunday's interest meeting.",
				"Review before saving",
			);
			await approve(draft);
			await done(panel, "Saved").waitFor({ timeout: 90_000 });
			const message = await d.message();
			await ask(panel, "Schedule it for Friday at 9am", "Review before scheduling");
			await d.rows(d.sql`DELETE FROM communication WHERE id=${message.id}::uuid`);
			await page.reload();
			await hydrated(page);
			await page.getByRole("button", { name: "Ask Evry" }).click();
			const gone = page
				.getByRole("dialog", { name: "Evry" })
				.getByRole("region", { name: "No longer available" })
				.last();
			await gone.waitFor({ timeout: 90_000 });
			const text = await gone.innerText();
			assert.match(text, /The message in this change is no longer available to you/);
			assert.doesNotMatch(text, /person/i);
		}));

	test(`(${engine}): Evry finds the Friday email for "cancel the Friday email"`, () =>
		run(async (page, context) => {
			const d = await database();
			const panel = await openEvry(page, context);
			const friday = await scheduledFriday(panel, d);
			await newChat(panel);
			const draft = await ask(
				panel,
				"Draft an email to the launch team inviting them to Sunday's interest meeting.",
				"Review before saving",
			);
			await approve(draft);
			await done(panel, "Saved").waitFor({ timeout: 90_000 });
			const later = await ask(panel, "Schedule it for Saturday at 9am", "Review before scheduling");
			await approve(later);
			await done(panel, /^Scheduled for Sat, 9:00 AM/).waitFor({ timeout: 90_000 });
			const saturday = await d.message();
			assert.notEqual(saturday.id, friday.id);
			const card = await ask(panel, "Cancel the Friday email", "Review before cancelling");
			assert.match(await card.innerText(), /Subject\s*Sunday's interest meeting/);
			assert.match(await card.innerText(), /Was set for\s*Fri,/);
			await approve(card);
			await done(panel, "Cancelled").waitFor({ timeout: 90_000 });
			assert.equal((await d.mail(friday.id)).filter((m) => m.state === "cancelled").length, 3, "the Friday email");
			assert.equal(
				(await d.mail(saturday.id)).filter((m) => m.state === "cancelled").length,
				0,
				"not the Saturday one",
			);
		}));

	test(`(${engine}): the read leaves out a replaced original, so Friday's email is its replacement`, () =>
		run(async (page, context) => {
			const d = await database();
			const panel = await openEvry(page, context);
			const original = await scheduledFriday(panel, d);
			const offered = async () => {
				const label = await panel
					.getByRole("region", { name: /^Messages, \d+ messages?$/ })
					.last()
					.getAttribute("aria-label");
				return Number(/\d+/.exec(label)[0]);
			};
			const card = await ask(panel, "Replace the body of the Friday email with: New words", "Review the replacement");
			const before = await offered();
			await approve(card);
			const replaced = done(panel, /^Replacement scheduled for Fri, 9:00 AM/);
			await replaced.waitFor({ timeout: 120_000 });
			const replacedText = await replaced.innerText();
			assert.match(replacedText, /The old send is cancelled\. Everyfield keeps this email until Fri, 9:00 AM/);
			assert.doesNotMatch(replacedText, /email service accepted|delivered/i);
			const replacement = await d.message();
			assert.notEqual(replacement.id, original.id);
			const cancel = await ask(panel, "Cancel the Friday email", "Review before cancelling");
			assert.equal(await offered(), before, "the replacement took the place of the original, which is not offered");
			await approve(cancel);
			await done(panel, "Cancelled").waitFor({ timeout: 90_000 });
			assert.equal((await d.mail(replacement.id)).filter((m) => m.state === "cancelled").length, 3);
		}));

	test(`(${engine}): a double click on Approve makes one schedule request`, () =>
		run(async (page, context) => {
			const d = await database();
			const before = await d.count();
			const panel = await openEvry(page, context);
			const draft = await ask(
				panel,
				"Draft an email to the launch team inviting them to Sunday's interest meeting.",
				"Review before saving",
			);
			await draft.getByRole("button", { name: "Approve" }).dblclick();
			await done(panel, "Saved").waitFor({ timeout: 90_000 });
			assert.equal(await d.count(), before + 1, "one draft");
			const card = await ask(panel, "Schedule it for Friday at 9am", "Review before scheduling");
			await card.getByRole("button", { name: "Approve" }).dblclick();
			await done(panel, /^Scheduled for Fri, 9:00 AM/).waitFor({ timeout: 90_000 });
			const message = await d.message();
			assert.equal(await d.requests(message.id), 1, "one schedule request");
			assert.equal((await d.mail(message.id)).length, 5, "one mail row for each reviewed person, none twice");
		}));
}
