import { invitationTemplate, digestRows } from "../../packages/domain/src/jobs/templates.ts";
import { renderEmailHtml } from "../../packages/contracts/src/communication/email.ts";
import { taskReminders } from "../../apps/web/src/features/tasks/reminders.ts";
import { noticeContent } from "../../packages/domain/src/jobs/notifications.ts";
import { renderPlanterDigest } from "../../packages/domain/src/notifications/digest.ts";
import { render } from "../../packages/domain/src/jobs/mail.ts";
const workspace = "Harvest Point Church",
	url = "https://example.org/",
	church = (body) =>
		renderEmailHtml(
			body,
			{ first_name: "Maria", rsvp_link: url + "rsvp/demo" },
			{
				churchName: workspace,
				mailingAddress: "2201 Hyde Park Ave, Austin, TX",
				preferencesUrl: url,
				unsubscribeUrl: url,
			},
			"preview",
		);
const compose = (purpose, c) =>
	render(
		"reader@example.org",
		purpose,
		{ ...c, from: "sender@example.org", ...(purpose === "notification" ? { overdueInitials: "ML" } : {}) },
		"https://example.org",
		{ page: url + "email-preferences/demo", oneClick: url + "unsubscribe/demo" },
	).html;
const title = "Follow up with Maria Lopez",
	id = "bac4a666-fc6d-4c57-8c5b-d1433bf6c38f";
const [reminder] = await taskReminders({ syncTaskReminders: (_, v) => v })(null, [
	{
		title,
		plantId: id,
		taskId: id,
		revision: 1,
		due: { kind: "date", date: "2026-10-05" },
		open: true,
		assigneeIds: [id],
	},
]);
const notification = compose(
	"notification",
	noticeContent(
		{ ...reminder.base, category: "task_overdue", title: reminder.titles.overdue, text: reminder.texts.overdue },
		workspace,
		id,
	),
);
const weekly = renderPlanterDigest({
	start: "2026-10-05",
	end: "2026-10-11",
	today: "2026-10-06",
	total: 3,
	lines: [
		{ kind: "task", date: "2026-10-05", title },
		{ kind: "task", date: "2026-10-08", title: "Confirm the venue" },
		{ kind: "meeting", date: "2026-10-11", title: "Vision meeting" },
	],
});
const digest = compose("planter_digest", {
	subject: weekly.title,
	digest: {
		phase: 1,
		period: "Oct 5, 2026 to Oct 11, 2026",
		core: 34,
		sunday: 38,
		overdue: 1,
		rows: digestRows(
			weekly.lines,
			[
				{ date: "2026-10-05", time: null },
				{ date: "2026-10-08", time: null },
				{ date: "2026-10-11", time: "18:30" },
			],
			false,
		),
	},
	text: weekly.lines.join("\n"),
	action: { label: "Open notifications", href: "/notifications" },
});
const bodies = [
	invitationTemplate({
		purpose: "seat_invitation",
		inviter: "Daniel Reyes",
		workspace,
		role: "admin",
		url,
		code: "HARVEST",
		expiresAt: new Date("2026-10-15T18:00Z"),
		zone: "America/Chicago",
	}).html,
	church(
		"<h1>Maria, come and hear why we are planting in Hyde Park</h1><p>Sunday, October 12 · 6:30 to 8 pm</p><p>The Reyes home, 4410 Avenue F</p><p>Daniel and Ana</p><p>Can you come?</p><p>{{rsvp_link}}</p>",
	),
	church(
		'<p>Hi Maria,</p><p>Big news: Lincoln Elementary said yes. We will meet in their gym for Launch Sunday on March 14, and for our preview services.</p><p>Thank you to everyone who prayed and to Chris for three months of phone calls. Over the next weeks we need help with setup.</p><p><a href="https://example.org/">See how you can help</a></p><p>Daniel Reyes<br>Lead planter, Harvest Point Church</p>',
	),
	notification,
	digest,
];
const stem = process.argv[2];
if (!/^mail[0-4]$/.test(stem)) throw Error("Choose mail0 through mail4");
process.stdout.write(bodies[Number(stem.slice(-1))]);
