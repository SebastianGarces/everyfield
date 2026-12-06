import "server-only";
import { z } from "zod";
import { FONT, escapeHtml } from "@everyfield/contracts/communication";
import { IDENTITY_LINK_SECONDS } from "@everyfield/contracts/identity";
import { churchTime, counted } from "@everyfield/contracts/common";
const purpose = z.enum([
	"password_reset",
	"email_verification",
	"email_change",
	"seat_invitation",
	"relationship_invitation",
]);
const INK = "#181D19";
const DISPLAY = "'DM Serif Display',Georgia,'Times New Roman',serif";
const FOOTER = "Everyfield · church planting, one step at a time";
const IGNORE = "If you did not request this, you can ignore this email.";
const EXPIRY = `The link expires in ${counted(IDENTITY_LINK_SECONDS / 3600, "hour")}.`;

function systemEmail(m: {
	title: string;
	lead: string;
	action: string;
	url: string;
	note: string;
	reason: string;
	code?: string;
}) {
	const url = escapeHtml(m.url);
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
		`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;">` +
		`<tr><td data-email-brand style="padding:4px 6px 16px 6px;font-family:${DISPLAY};font-size:22px;line-height:1.2;color:${INK};">Everyfield</td></tr>` +
		`<tr><td class="ef-card" bgcolor="#FFFFFF" style="background-color:#FFFFFF;padding:30px 30px 28px 30px;font-family:${FONT};">` +
		`<h1 class="ef-h1" style="margin:0 0 12px 0;font-family:${DISPLAY};font-size:28px;line-height:1.15;font-weight:400;letter-spacing:-0.02em;color:${INK};">${escapeHtml(m.title)}</h1>` +
		`<p style="margin:0 0 14px 0;font-size:17px;line-height:1.6;color:${INK};">${escapeHtml(m.lead)}</p>` +
		(m.code
			? `<p style="margin:0 0 4px 0;font-size:14px;line-height:1.6;color:#6B6F68;">Your invitation code</p>` +
				`<p data-email-code style="margin:0 0 14px 0;font-family:Menlo,Consolas,'Courier New',monospace;font-size:26px;line-height:1.3;font-weight:600;letter-spacing:0.12em;color:${INK};">${escapeHtml(m.code)}</p>`
			: "") +
		`<table class="ef-btn" role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 6px 0;"><tr>` +
		`<td align="center" bgcolor="${INK}" style="background-color:${INK};">` +
		`<!--[if mso]><v:rect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${url}" style="height:46px;v-text-anchor:middle;width:220px;" stroke="f" fillcolor="${INK}"><w:anchorlock/><center style="color:#FFFFFF;font-family:Arial,sans-serif;font-size:15px;font-weight:600;">${escapeHtml(m.action)}</center></v:rect><![endif]-->` +
		`<!--[if !mso]><!--><a data-email-action href="${url}" style="display:inline-block;padding:13px 22px;background-color:${INK};color:#FFFFFF;font-family:${FONT};font-size:15px;font-weight:600;line-height:20px;text-align:center;text-decoration:none;">${escapeHtml(m.action)}</a><!--<![endif]-->` +
		`</td></tr></table>` +
		`<p style="margin:12px 0 0 0;font-size:14px;line-height:1.6;color:#6B6F68;">${escapeHtml(m.note)}</p>` +
		`</td></tr>` +
		`<tr><td align="center" style="padding:18px 10px 0 10px;font-family:${FONT};font-size:12.5px;line-height:1.6;color:#666A64;">${escapeHtml(m.reason)}<br>${escapeHtml(FOOTER)}</td></tr>` +
		`</table>` +
		`<!--[if mso]></td></tr></table><![endif]-->` +
		`</td></tr></table></body></html>`
	);
}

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
	const subject = "Your Everyfield invitation",
		lead =
			m.purpose === "seat_invitation"
				? `${m.inviter} invited you to join ${m.workspace} as ${m.role === "admin" ? "an Admin" : "a Member"}.`
				: `${m.inviter} invited you to link your account to ${m.workspace}. You can accept or decline. This link does not add a seat in ${m.workspace}'s account.`,
		note = `This invitation expires ${churchTime(m.expiresAt, m.zone)}. If you did not expect it, you can ignore this email.`,
		reason = `You get this email because ${m.inviter} invited this address on Everyfield.`;
	if (m.code)
		return {
			subject,
			text: `${lead}\n\nAccept the invitation:\n${m.url}\n\nOr enter this code when you sign up: ${m.code}\n\n${note}\n\n--\n${reason}\n${FOOTER}`,
			html: systemEmail({ title: subject, lead, action: "Accept invitation", url: m.url, note, reason, code: m.code }),
		};
	return {
		subject,
		text: `${lead}\n\nReview the invitation:\n${m.url}\n\n${note}\n\n--\n${reason}\n${FOOTER}`,
		html: systemEmail({ title: subject, lead, action: "Review invitation", url: m.url, note, reason }),
	};
}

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
	const subjects = {
		password_reset: "Reset your password",
		email_verification: "Verify your email",
		email_change: "Confirm your email change",
		seat_invitation: "Your Everyfield invitation",
		relationship_invitation: "Your Everyfield relationship invitation",
	} as const;
	if (p === "email_verification") {
		const lead = "Confirm this email address for your Everyfield account.",
			note = `${EXPIRY} ${IGNORE}`,
			reason = "You get this email because someone entered this address on Everyfield.";
		return {
			subject: subjects[p],
			text: `${subjects[p]}\n\n${url.href}\n\nOpen the link to confirm this email address for your Everyfield account. ${note}\n\n--\n${reason}\n${FOOTER}`,
			html: systemEmail({ title: subjects[p], lead, action: subjects[p], url: url.href, note, reason }),
		};
	}
	return {
		subject: subjects[p],
		text: `${subjects[p]}\n\n${url.href}\n\n${IGNORE}`,
	};
}
