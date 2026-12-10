import "server-only";
import { z } from "zod";
import { FONT, escapeHtml } from "@everyfield/contracts/communication";
import { IDENTITY_LINK_SECONDS } from "@everyfield/contracts/identity";
import { churchDay, churchTime, counted, dateText, zoneAbbr } from "@everyfield/contracts/common";
const purpose = z.enum([
	"password_reset",
	"email_verification",
	"email_change",
	"seat_invitation",
	"relationship_invitation",
]);
const INK = "#181D19";
const MUTED = "#6B6F68";
const DISPLAY = "'DM Serif Display',Georgia,'Times New Roman',serif";
const FOOTER = "Everyfield · church planting, one step at a time";
const IGNORE = "If you did not request this, you can ignore this email.";
const EXPIRY = `The link expires in ${counted(IDENTITY_LINK_SECONDS / 3600, "hour")}.`;
export const mailSender = (address: string) => `Everyfield <${address}>`;

export type EmailLink = Readonly<{ label: string; url: string }>;
type EmailLayout = Readonly<{
	title: string;
	about?: string | null;
	paragraphs: readonly string[];
	code?: string | null;
	action?: EmailLink | null;
	note?: string | null;
	reason: string;
	links?: readonly EmailLink[];
}>;

const lines = (text: string) => escapeHtml(text).replaceAll("\n", "<br>");
export const emailLinkHtml = (l: EmailLink) =>
	`<a href="${escapeHtml(l.url)}" style="color:#4A4E48;text-decoration:underline;">${escapeHtml(l.label)}</a>`;

export function emailHtml(m: EmailLayout): string {
	const action = m.action ? escapeHtml(m.action.url) : null;
	const label = m.action ? escapeHtml(m.action.label) : "";
	const links = m.links?.length ? `<br>${m.links.map(emailLinkHtml).join(" · ")}` : "";
	return (
		`<!DOCTYPE html><html lang="en" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><head>` +
		`<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">` +
		`<!--[if mso]><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><![endif]-->` +
		`<style>@media (max-width:480px){.ef-card{padding:24px 20px !important}.ef-h1{font-size:24px !important}.ef-btn{width:100% !important}.ef-btn a{display:block !important}}</style>` +
		`<title>${escapeHtml(m.title)}</title></head>` +
		`<body style="margin:0;padding:0;background-color:#F4F2EE;font-family:${FONT};color:${INK};">` +
		`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F4F2EE" style="background-color:#F4F2EE;"><tr>` +
		`<td align="center" style="padding:22px 18px 26px 18px;">` +
		`<!--[if mso]><table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->` +
		`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;table-layout:fixed;">` +
		`<tr><td data-email-brand style="padding:4px 6px 16px 6px;font-family:${DISPLAY};font-size:22px;line-height:1.2;color:${INK};">Everyfield</td></tr>` +
		`<tr><td class="ef-card" bgcolor="#FFFFFF" style="background-color:#FFFFFF;padding:30px 30px 28px 30px;font-family:${FONT};overflow-wrap:anywhere;word-break:break-word;">` +
		`<h1 class="ef-h1" style="margin:0 0 12px 0;font-family:${DISPLAY};font-size:28px;line-height:1.15;font-weight:400;letter-spacing:-0.02em;color:${INK};">${escapeHtml(m.title)}</h1>` +
		(m.about
			? `<p data-email-about style="margin:-4px 0 14px 0;font-size:15px;line-height:1.5;color:${MUTED};">${escapeHtml(m.about)}</p>`
			: "") +
		m.paragraphs
			.map((p) => `<p style="margin:0 0 14px 0;font-size:17px;line-height:1.6;color:${INK};">${lines(p)}</p>`)
			.join("") +
		(m.code
			? `<p style="margin:0 0 4px 0;font-size:14px;line-height:1.6;color:${MUTED};">Your invitation code</p>` +
				`<p style="margin:0 0 14px 0;font-family:Menlo,Consolas,'Courier New',monospace;font-size:26px;line-height:1.3;font-weight:600;letter-spacing:0.12em;color:${INK};">${escapeHtml(m.code)}</p>`
			: "") +
		(action
			? `<table class="ef-btn" role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 6px 0;"><tr>` +
				`<td align="center" bgcolor="${INK}" style="background-color:${INK};">` +
				`<!--[if mso]><v:rect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${action}" style="height:46px;v-text-anchor:middle;width:220px;" stroke="f" fillcolor="${INK}"><w:anchorlock/><center style="color:#FFFFFF;font-family:Arial,sans-serif;font-size:15px;font-weight:600;">${label}</center></v:rect><![endif]-->` +
				`<!--[if !mso]><!--><a data-email-action href="${action}" style="display:inline-block;padding:13px 22px;background-color:${INK};color:#FFFFFF;font-family:${FONT};font-size:15px;font-weight:600;line-height:20px;text-align:center;text-decoration:none;">${label}</a><!--<![endif]-->` +
				`</td></tr></table>`
			: "") +
		(m.note ? `<p style="margin:12px 0 0 0;font-size:14px;line-height:1.6;color:${MUTED};">${lines(m.note)}</p>` : "") +
		`</td></tr>` +
		`<tr><td data-email-footer align="center" style="padding:18px 10px 0 10px;font-family:${FONT};font-size:12.5px;line-height:1.6;color:#666A64;overflow-wrap:anywhere;">${escapeHtml(m.reason)}${links}<br>${escapeHtml(FOOTER)}</td></tr>` +
		`</table>` +
		`<!--[if mso]></td></tr></table><![endif]-->` +
		`</td></tr></table></body></html>`
	);
}

export function emailText(m: EmailLayout): string {
	return [
		m.about ? `${m.title}\n${m.about}` : m.title,
		...m.paragraphs,
		...(m.action ? [`${m.action.label}: ${m.action.url}`] : []),
		...(m.code ? [`Or enter this code when you sign up: ${m.code}`] : []),
		...(m.note ? [m.note] : []),
		["--", m.reason, ...(m.links ?? []).map((l) => `${l.label}: ${l.url}`), FOOTER].join("\n"),
	].join("\n\n");
}

const email = (m: EmailLayout) => ({ subject: m.title, text: emailText(m), html: emailHtml(m) });

const EVERYFIELD_IS = "Everyfield is where a church planting team keeps its people, meetings and plans in one place.";
const ROLE_DOES = {
	member:
		"As a Member, you can see the launch plan and upcoming meetings, RSVP to meetings and work on the tasks assigned to you.",
	admin:
		"As an Admin, you help run the church in Everyfield: you can change its records, send its emails and invite others to its team.",
} as const;

export function invitationTemplate(m: {
	purpose: "seat_invitation" | "relationship_invitation";
	inviter: string;
	workspace: string;
	role: "admin" | "member" | null;
	url: string;
	code: string | null;
	expiresAt: Date;
	zone: string;
}) {
	const seat = m.purpose === "seat_invitation";
	return email({
		title: seat ? `${m.inviter} invited you to ${m.workspace}` : "Your Everyfield invitation",
		paragraphs: seat
			? [EVERYFIELD_IS, ROLE_DOES[m.role === "admin" ? "admin" : "member"]]
			: [
					`${m.inviter} invited you to link your account to ${m.workspace}. You can accept or decline. This link does not add a seat in ${m.workspace}'s account.`,
				],
		code: m.code,
		action: { label: m.code ? "Accept invitation" : "Review invitation", url: m.url },
		note: `This invitation expires ${churchTime(m.expiresAt, m.zone)}. If you did not expect it, you can ignore this email.`,
		reason: `You get this email because ${m.inviter} invited this address on Everyfield.`,
	});
}

const protectedCopy = {
	password_reset: {
		title: "Reset your password",
		lead: "Someone asked to reset the password for your Everyfield account. Choose a new password with the button below.",
		action: "Reset your password",
		note: `${EXPIRY} ${IGNORE} Your password stays the same.`,
		reason: "You get this email because someone asked to reset the password for this address on Everyfield.",
	},
	email_verification: {
		title: "Verify your email",
		lead: "Confirm this email address for your Everyfield account.",
		action: "Verify your email",
		note: `${EXPIRY} ${IGNORE}`,
		reason: "You get this email because someone entered this address on Everyfield.",
	},
	email_change: {
		title: "Confirm your email change",
		lead: "Confirm that you want to sign in to Everyfield with this email address.",
		action: "Confirm your email",
		note: `The link expires in 24 hours. ${IGNORE} Your sign-in email stays the same.`,
		reason: "You get this email because someone asked to use this address for an Everyfield account.",
	},
	seat_invitation: {
		title: "Your Everyfield invitation",
		lead: "You are invited to join a church on Everyfield.",
		action: "Review invitation",
		note: "If you did not expect it, you can ignore this email.",
		reason: "You get this email because someone invited this address on Everyfield.",
	},
	relationship_invitation: {
		title: "Your Everyfield relationship invitation",
		lead: "You are invited to link your Everyfield account to a church. You can accept or decline.",
		action: "Review invitation",
		note: "If you did not expect it, you can ignore this email.",
		reason: "You get this email because someone invited this address on Everyfield.",
	},
} as const satisfies Record<z.infer<typeof purpose>, Record<string, string>>;

export function protectedTemplate(input: { purpose: z.infer<typeof purpose>; url: string }, publicOrigin: string) {
	const p = purpose.parse(input.purpose),
		url = new URL(input.url),
		origin = new URL(publicOrigin);
	const paths = {
		password_reset: "/reset-password",
		email_verification: "/verify-email",
		email_change: "/confirm-email",
		seat_invitation: "/accept-invitation",
		relationship_invitation: "/accept-relationship",
	} as const;
	if (
		url.origin !== origin.origin ||
		url.pathname !== paths[p] ||
		url.username ||
		url.password ||
		url.hash ||
		!url.searchParams.get("token")
	)
		throw Error("invalid_purpose_link");
	const c = protectedCopy[p];
	return email({
		title: c.title,
		paragraphs: [c.lead],
		action: { label: c.action, url: url.href },
		note: c.note,
		reason: c.reason,
	});
}

const SUPPORT_EMAIL = "hello@everyfield.app";

export function securityNoticeContent(action: "password_changed" | "email_changed", at: Date, zone: string) {
	const when = churchTime(at, zone);
	return action === "password_changed"
		? {
				subject: "Your Everyfield password changed",
				text: `The password for your Everyfield account changed on ${when}. Other devices were signed out.\n\nIf you did not change it, reset your password now.`,
				action: { label: "Reset your password", href: "/recover-password" },
				reason: "You get this email because the password for this Everyfield account changed.",
			}
		: {
				subject: "Your Everyfield sign-in email changed",
				text: `The email you use to sign in to Everyfield changed on ${when}. This address no longer signs in.\n\nIf you did not change it, contact Everyfield support now at ${SUPPORT_EMAIL}.`,
				action: { label: "Contact Everyfield support", href: `mailto:${SUPPORT_EMAIL}` },
				reason: "You get this email because the sign-in email for this Everyfield account changed.",
			};
}

export function connectionRequestTemplate(m: {
	sender: string;
	person: string | null;
	kind: "plant" | "sending_church" | "discovery";
	organization: string;
	url: string;
	expiresAt: string;
	zone: string;
}) {
	const who = m.kind === "discovery" || !m.person || m.person === m.sender ? m.sender : `${m.person} of ${m.sender}`;
	const subject =
		m.kind === "discovery"
			? `${m.sender} asks to connect with ${m.organization} on Everyfield`
			: `${who} asks to connect ${m.sender} with ${m.organization}`;
	const lead =
		m.kind === "discovery"
			? `${m.sender} is exploring church planting on Everyfield and asks to connect their Discovery account with ${m.organization}.`
			: `${m.sender} is ${m.kind === "plant" ? "a church plant" : "a sending church"} that uses Everyfield to plan and track its work.`;
	return email({
		title: subject,
		paragraphs: [
			lead,
			`If you accept, ${m.organization} sees only what ${m.sender} chooses to share, and ${m.sender} can change that at any time. Either side can end the connection at any time.`,
		],
		action: { label: "Review request", url: m.url },
		note: `This request works until ${dateText(churchDay(m.expiresAt, m.zone))} (${zoneAbbr(m.zone, m.expiresAt)}). If you did not expect it, you can ignore this email.`,
		reason: `You get this email because ${who} sent a connection request to this address for ${m.organization} on Everyfield.`,
	});
}
