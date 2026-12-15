import "../runs-in/domain.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderEmailHtml, renderEmailText } from "../../../packages/contracts/src/communication/email.ts";
import { render } from "../../../packages/domain/src/jobs/mail.ts";
import { noticeContent, type NoticeInput } from "../../../packages/domain/src/jobs/notifications.ts";
import {
	digestRows,
	connectionRequestTemplate,
	invitationTemplate,
	protectedTemplate,
	securityNoticeContent,
} from "../../../packages/domain/src/jobs/templates.ts";

const ORIGIN = "https://app.everyfield.test";
const SENDER = "mail@everyfield.test";
const PHONE = '<meta name="viewport" content="width=device-width,initial-scale=1">';
const buttonOf = (html: string) => html.match(/<a data-email-action href="([^"]+)"[^>]*>([^<]+)<\/a>/)?.slice(1);
const footerOf = (html: string) => html.slice(html.indexOf("data-email-footer"));
const finalMessage = (purpose: Parameters<typeof render>[1], content: Omit<Parameters<typeof render>[2], "from">) =>
	render("someone@example.test", purpose, { ...content, from: SENDER }, ORIGIN, null);

test("BUG-20e713099: every protected email is the phone-width Everyfield layout with one button to its link, also in the text part", () => {
	const links = {
		password_reset: ["/reset-password", "Reset your password"],
		email_verification: ["/verify-email", "Verify your email"],
		email_change: ["/confirm-email", "Confirm your email"],
		seat_invitation: ["/accept-invitation", "Review invitation"],
		relationship_invitation: ["/accept-relationship", "Review invitation"],
	} as const;
	for (const [purpose, [path, label]] of Object.entries(links) as [
		keyof typeof links,
		(typeof links)[keyof typeof links],
	][]) {
		const url = `${ORIGIN}${path}?token=synthetic-${purpose}`;
		const email = protectedTemplate({ purpose, url }, ORIGIN);
		assert.ok(email.html.includes(PHONE), purpose);
		assert.deepEqual(buttonOf(email.html), [url, label], purpose);
		assert.equal(email.html.replace(/href="[^"]*"/g, "").includes("synthetic-"), false, purpose);
		assert.ok(email.text.includes(`${label}: ${url}`), email.text);
	}
});

test("BUG-20e713099: every notification purpose's final message ends with a Notification settings link; the others do not", () => {
	const settings = `${ORIGIN}/settings/notifications`;
	for (const purpose of [
		"notification",
		"planter_digest",
		"oversight_digest",
		"discovery_receipt",
		"relationship_receipt",
	] as const) {
		const email = finalMessage(purpose, { subject: "A notice", text: "Something happened." });
		assert.ok(footerOf(email.html).includes(`href="${settings}"`), purpose);
		assert.ok(email.text.includes(`\nNotification settings: ${settings}\n`), purpose);
		assert.ok(email.html.includes(PHONE), purpose);
	}
	for (const purpose of ["password_reset", "email_change", "relationship_invitation"] as const)
		assert.ok(!finalMessage(purpose, { subject: "A link", text: "Open it." }).text.includes(settings), purpose);
	const unsubscribed = render(
		"someone@example.test",
		"notification",
		{ subject: "Task due", text: "Due.", from: SENDER },
		ORIGIN,
		{ page: `${ORIGIN}/email-preferences/tok`, oneClick: `${ORIGIN}/email-preferences/tok/one-click` },
	);
	assert.match(
		footerOf(unsubscribed.html),
		/href="https:\/\/app\.everyfield\.test\/email-preferences\/tok"[^>]*>Unsubscribe<\/a>/,
	);
	assert.ok(footerOf(unsubscribed.html).includes(`href="${settings}"`));
});

test("BUG-20e713099: every email names Everyfield as its sender, with the sending address", () => {
	assert.equal(finalMessage("notification", { subject: "A", text: "B" }).from, `Everyfield <${SENDER}>`);
	const reset = protectedTemplate({ purpose: "password_reset", url: `${ORIGIN}/reset-password?token=x` }, ORIGIN);
	assert.equal(finalMessage("password_reset", reset).from, `Everyfield <${SENDER}>`);
});

test("BUG-20e713099: the password-changed notice says when, in the account's zone, and its button opens the page to reset the password", () => {
	const at = new Date("2026-12-05T00:15:00Z");
	const changed = finalMessage("notification", securityNoticeContent("password_changed", at, "America/Chicago"));
	assert.equal(changed.subject, "Your Everyfield password changed");
	assert.ok(changed.text.includes("changed on Fri Dec 4 · 6:15 PM CT."), changed.text);
	assert.deepEqual(buttonOf(changed.html), [`${ORIGIN}/recover-password`, "Reset your password"]);
	assert.ok(changed.html.includes(PHONE));
	const moved = finalMessage("notification", securityNoticeContent("email_changed", at, "America/Chicago"));
	assert.ok(moved.text.includes("changed on Fri Dec 4 · 6:15 PM CT."), moved.text);
	const [supportHref, supportLabel] = buttonOf(moved.html) ?? [];
	assert.match(supportHref ?? "", /^mailto:[^@\s]+@[^@\s]+$/);
	assert.equal(supportLabel, "Contact Everyfield support");
});

test("BUG-20e713099: a notice email names its church and has one button to the thing it is about", () => {
	const notice = (category: NoticeInput["category"], source: NoticeInput["source"], owner: NoticeInput["owner"]) =>
		({
			owner,
			source,
			recipient: crypto.randomUUID(),
			category,
			occurrence: "due",
			eligibleAt: "2026-12-04T15:00:00Z",
			title: "Task due: Book the venue",
			text: "Due Fri Dec 4.",
			operation: null,
		}) satisfies NoticeInput;
	const plant = { kind: "plant", id: crypto.randomUUID() } as const;
	const org = { kind: "organization", id: crypto.randomUUID(), organizationKind: "sending_network" } as const;
	const task = crypto.randomUUID(),
		meeting = crypto.randomUUID(),
		affiliation = crypto.randomUUID(),
		plantId = crypto.randomUUID();
	const cases = [
		[notice("task_due", { kind: "task", id: task, revision: "1" }, plant), `/tasks?task=${task}`, "Open the task"],
		[
			notice("meeting_announcement", { kind: "meeting", id: meeting, revision: "1" }, plant),
			`/meetings/${meeting}`,
			"Open the meeting",
		],
		[
			notice("relationship_milestone", { kind: "affiliation", id: affiliation, revision: "1" }, org),
			`/network/plants/${plantId}`,
			"Open the church plant",
		],
		[
			notice("relationship_milestone", { kind: "affiliation", id: affiliation, revision: "1" }, plant),
			"/settings/sharing#connections",
			"Open connections",
		],
	] as const;
	for (const [input, path, label] of cases) {
		const email = finalMessage("notification", noticeContent(input, "Hope Fellowship", plantId));
		assert.deepEqual(buttonOf(email.html), [`${ORIGIN}${path}`, label], input.category);
		assert.ok(email.html.includes(">Hope Fellowship</p>"), input.category);
		assert.ok(email.text.startsWith("Task due: Book the venue\nHope Fellowship\n"), email.text);
	}
});

test("BUG-20e713099: a connection request names who sent it and for whom, says what accepting does, and its button keeps the proof", () => {
	const url = `${ORIGIN}/connections/respond?invitation=abc#proof-xyz`;
	const email = connectionRequestTemplate({
		sender: "Hope Fellowship",
		person: "Pia Planter",
		kind: "plant",
		organization: "Grace Network",
		url,
		expiresAt: "2027-01-04T03:00:00Z",
		zone: "America/Chicago",
	});
	assert.equal(email.subject, "Pia Planter of Hope Fellowship asks to connect Hope Fellowship with Grace Network");
	assert.deepEqual(buttonOf(email.html), [url, "Review request"]);
	assert.ok(email.text.includes("Grace Network sees only what Hope Fellowship chooses to share"), email.text);
	assert.ok(email.text.includes("This request works until Sun Jan 3 (CT)."), email.text);
	assert.ok(!email.text.includes("UTC"), email.text);
	assert.ok(
		footerOf(email.html).includes(
			"You get this email because Pia Planter of Hope Fellowship sent a connection request",
		),
	);
	assert.ok(email.html.includes(PHONE));
});

test("BUG-20e713099: a church Messages email links to Email preferences before its Unsubscribe link", () => {
	const context = {
		churchName: "Hope Fellowship",
		mailingAddress: "12 Mill Road",
		unsubscribeUrl: `${ORIGIN}/unsubscribe/tok`,
		preferencesUrl: `${ORIGIN}/email-preferences/church/tok`,
	};
	const html = renderEmailHtml("<p>Hello.</p>", { name: "Ana", rsvp_link: "" }, context);
	assert.match(
		html,
		/href="https:\/\/app\.everyfield\.test\/email-preferences\/church\/tok"[^>]*>Email preferences<\/a> · <a href="https:\/\/app\.everyfield\.test\/unsubscribe\/tok"[^>]*>Unsubscribe<\/a>/,
	);
	assert.ok(
		renderEmailText("Hello.", context).endsWith(
			`\nEmail preferences: ${ORIGIN}/email-preferences/church/tok\nUnsubscribe: ${ORIGIN}/unsubscribe/tok`,
		),
	);
});

const seatInvitation = (over: Partial<Parameters<typeof invitationTemplate>[0]> = {}) =>
	invitationTemplate({
		purpose: "seat_invitation",
		inviter: "Uri Planter",
		workspace: "Riverbend Church",
		role: "member",
		url: `${ORIGIN}/join/ABC234`,
		code: "ABC234",
		expiresAt: new Date("2027-01-04T03:00:00Z"),
		zone: "America/Chicago",
		...over,
	});

test("a seat invitation names the inviter and the church in its subject, title, heading and first text line", () => {
	const email = seatInvitation();
	const title = "Uri Planter invited you to Riverbend Church";
	assert.equal(email.subject, title);
	assert.ok(email.html.includes(`<title>${title}</title>`), email.html);
	assert.match(email.html, new RegExp(`<h1 [^>]*>${title}</h1>`));
	assert.ok(email.text.startsWith(`${title}\n\n`), email.text);
	for (const part of [email.subject, email.text, email.html]) assert.ok(!part.includes("Your Everyfield invitation"));
	assert.ok(
		email.text.includes(
			"\n\nEveryfield is where a church planting team keeps its people, meetings and plans in one place.\n\n",
		),
	);
	for (const word of ["seat", "tenant", "workspace", "billing"])
		assert.doesNotMatch(email.text, new RegExp(`\\b${word}\\b`, "i"));
});

test("a seat invitation says in one line what the invited role does, and keeps its code, button, church-time expiry and footer", () => {
	const member = seatInvitation();
	assert.ok(
		member.text.includes(
			"\n\nAs a Member, you can see the launch plan and upcoming meetings, RSVP to meetings and work on the tasks assigned to you.\n\n",
		),
		member.text,
	);
	assert.ok(!member.text.includes("As an Admin"));
	const admin = seatInvitation({ role: "admin", code: null, url: `${ORIGIN}/accept-invitation#proof=x` });
	assert.ok(
		admin.text.includes(
			"\n\nAs an Admin, you help run the church in Everyfield: you can change its records, send its emails and invite others to its team.\n\n",
		),
		admin.text,
	);
	assert.ok(!admin.text.includes("As a Member"));
	assert.deepEqual(buttonOf(member.html), [`${ORIGIN}/join/ABC234`, "Accept invitation"]);
	assert.ok(member.html.includes(">ABC234<") && member.text.includes("Or enter this code when you sign up: ABC234"));
	assert.deepEqual(buttonOf(admin.html), [`${ORIGIN}/accept-invitation#proof=x`, "Review invitation"]);
	assert.ok(!admin.text.includes("Or enter this code"));
	for (const email of [member, admin]) {
		assert.ok(email.text.includes("This invitation expires Sun Jan 3 · 9:00 PM CT."), email.text);
		assert.ok(
			footerOf(email.html).includes("You get this email because Uri Planter invited this address on Everyfield."),
		);
		assert.ok(email.html.includes(PHONE));
	}
});

test("a seat invitation keeps HTML characters in names plain in the subject and escaped in the HTML", () => {
	const email = seatInvitation({ inviter: "Uri <b>& Co", workspace: "Grace & <i>Truth</i>" });
	assert.equal(email.subject, "Uri <b>& Co invited you to Grace & <i>Truth</i>");
	assert.ok(
		email.html.includes(">Uri &lt;b&gt;&amp; Co invited you to Grace &amp; &lt;i&gt;Truth&lt;/i&gt;</h1>"),
		email.html,
	);
	assert.ok(!email.html.includes("<b>") && !email.html.includes("<i>"));
});

test("A two-line schedule after a link stays an authored paragraph", () => {
	const html = renderEmailHtml(
		'<p><a href="https://example.org/">See details</a></p><p>Sunday morning<br>10 am</p>',
		{},
		{ churchName: "Harvest Point Church", mailingAddress: null },
	);
	assert.match(html, /<p[^>]*>Sunday morning<br\s*\/?>10 am<\/p>/);
	assert.doesNotMatch(html, />SM</);
});

test("Digest dates and local meeting times stay with their titles across line breaks and Up next", () => {
	for (const upNext of [false, true]) {
		const labels = [
			...(upNext ? ["Up next: 1 new suggested step for Launch."] : []),
			"Follow up\nwith Maria Lopez.",
			"Confirm the venue.",
			"Vision meeting.",
			"1 more in Everyfield.",
		];
		const rows = digestRows(
			labels,
			[
				{ date: "2026-10-05", time: null },
				{ date: "2026-10-08", time: null },
				{ date: "2026-10-11", time: "18:30" },
			],
			upNext,
		);
		const { html } = finalMessage("planter_digest", {
			subject: "Church digest",
			text: labels.join("\n"),
			digest: { phase: 1, period: "Oct 5 to Oct 11", core: 34, sunday: 38, overdue: 1, rows },
		});
		const visible = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
		assert.match(
			visible,
			/05 Follow up with Maria Lopez\. 08 Confirm the venue\. 11 Vision meeting\. · 18:30 1 more in Everyfield\./,
		);
		assert.equal(visible.includes("Up next:"), upNext);
	}
});
