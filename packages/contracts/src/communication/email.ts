import { ACTION_WIDTH, FONT, escapeHtml, renderBody, type RenderMode } from "./html.ts";

export type EmailContext = {
	churchName: string;
	mailingAddress: string | null;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
	guardianOf?: readonly string[];
};

const MISSING_ADDRESS = "Mailing address missing. Add it in Church profile before this email can go out.";

function namesList(names: readonly string[]): string {
	if (names.length <= 1) return names[0] ?? "";
	return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export const guardianNote = (children: readonly string[]) =>
	`We are sending you this email as the parent or guardian of ${namesList(children)}.`;

function guardianLine(children: readonly string[] | undefined): string {
	if (!children?.length) return "";
	return `<p style="margin:0 0 18px 0;padding:10px 12px;background-color:#F4F2EE;font-size:14px;line-height:1.5;color:#3A3F3B;">${escapeHtml(guardianNote(children))}</p>`;
}

const INK = "#181D19";

const blockStyles: Record<string, string> = {
	p: "margin:0 0 14px 0;font-size:16px;line-height:1.6;color:#3A3F3B;",
	h1: "margin:0 0 12px 0;font-family:'DM Serif Display',Georgia,serif;letter-spacing:-0.02em;font-size:28px;font-size:clamp(24px,5vw,28px);line-height:1.15;font-weight:400;color:#181D19;",
	h2: "margin:0 0 12px 0;font-size:22px;line-height:1.2;font-weight:600;color:#181D19;",
	h3: "margin:0 0 10px 0;font-size:18px;line-height:1.3;font-weight:600;color:#181D19;",
	ul: "margin:0 0 14px 0;padding-left:22px;font-size:16px;line-height:1.6;color:#3A3F3B;",
	ol: "margin:0 0 14px 0;padding-left:22px;font-size:16px;line-height:1.6;color:#3A3F3B;",
	li: "margin:0 0 4px 0;",
	blockquote:
		"margin:0 0 14px 0;padding-left:14px;border-left:3px solid #E7E4DE;font-size:16px;line-height:1.6;color:#3A3F3B;",
};

function inlineStyles(body: string, church: string): string {
	return body
		.replace(/^<p>(?!<a )/, '<p style="margin:0 0 14px;font-size:17px;line-height:1.6;color:#181D19;">')
		.replace(
			/(<h1>[^<]+<\/h1>)((?:<p>[^<]+<\/p>)+)<p>([^<]+)<\/p>(?=<table data-rsvp-button)/,
			(_match, heading: string, details: string, prompt: string) =>
				heading +
				'<div style="background:#F7F5F1;padding:14px 16px;margin:16px 0;font-size:15px;line-height:1.55;font-weight:600;color:#181D19;">' +
				details.replaceAll("<p>", '<div style="padding:4px 0;">').replaceAll("</p>", "</div>") +
				'</div><p style="margin:0;font-weight:600;color:#181D19;">' +
				prompt +
				"</p>",
		)
		.replace(/(<\/a><\/p>)<p>([^<]+)<br \/>([^<]+)<\/p>$/, (match, end: string, name: string, role: string) =>
			/^(?:lead )?(?:planter|pastor|minister|director|coordinator), /i.test(role) && role.endsWith(`, ${church}`)
				? end +
					`<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-top:18px;font-size:14px;line-height:1.45;color:#181D19;"><tr><td align="center" width="40" style="width:40px;min-width:40px;height:40px;border-radius:50%;background:#CAFBDC;color:#0B5C38;font-weight:700;">${escapeHtml(emailInitials(name))}</td><td style="padding-left:12px;"><b>${name}</b><br><span style="font-size:14px;color:#666A64;">${role}</span></td></tr></table>`
				: match,
		)
		.replace(
			/<p><a href="([^"]+)">([^<]+)<\/a><\/p>/g,
			`<div style="margin:18px 0 6px;"><a href="$1" style="display:inline-block;box-sizing:border-box;${ACTION_WIDTH}padding:13px 22px;background:#181D19;color:white;font-size:15px;font-weight:600;line-height:1.45;text-align:center;text-decoration:none;">$2</a></div>`,
		)
		.replace(/<(p|h1|h2|h3|ul|ol|li|blockquote)>/g, (_m, tag: string) => `<${tag} style="${blockStyles[tag]}">`)
		.replace(/<a href="([^"]*)">/g, '<a href="$1" style="color:#181D19;text-decoration:underline;">');
}

export function emailInitials(name: string): string {
	const letters = name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.flatMap((word) => Array.from(word).slice(0, 1))
		.map((letter) => letter.toUpperCase());
	return letters.join("") || "•";
}

function addressLine(church: string, address: string | null): string {
	if (address === null) return `<span data-mailing-address="missing" style="color:#B42318;">${MISSING_ADDRESS}</span>`;
	return `<span data-mailing-address>${church} · ${escapeHtml(address)}</span>`;
}

export function renderEmailText(body: string, context: EmailContext): string {
	const church = context.churchName.trim() || "Your church";
	const address = context.mailingAddress;
	const footer = [
		`You get this email because you are part of ${church}.`,
		address === null ? MISSING_ADDRESS : `${church} · ${address}`,
		...(context.preferencesUrl ? [`Email preferences: ${context.preferencesUrl}`] : []),
		...(context.unsubscribeUrl ? [`Unsubscribe: ${context.unsubscribeUrl}`] : []),
	];
	return `${body}\n\n--\n${footer.join("\n")}`;
}

function footerLinks(context: EmailContext): string {
	const links = [
		...(context.preferencesUrl ? [{ label: "Email preferences", url: context.preferencesUrl }] : []),
		...(context.unsubscribeUrl ? [{ label: "Unsubscribe", url: context.unsubscribeUrl }] : []),
	].map((l) => `<a href="${escapeHtml(l.url)}" style="color:#4D5361;text-decoration:underline;">${l.label}</a>`);
	return links.length ? `<br>${links.join(" · ")}` : "";
}

export function renderEmailHtml(
	body: string,
	merge: Readonly<Record<string, string>>,
	context: EmailContext,
	mode: RenderMode = "send",
): string {
	const church = escapeHtml(context.churchName.trim() || "Your church");
	const content = inlineStyles(renderBody(body, merge, mode), church);
	return (
		`<!DOCTYPE html><html lang="en" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><head>` +
		`<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light">` +
		`<!--[if mso]><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><![endif]-->` +
		`<title>${church}</title></head>` +
		`<body style="margin:0;padding:0;background-color:#F4F2EE;font-family:${FONT};color:${INK};">` +
		`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F4F2EE" style="background-color:#F4F2EE;"><tr>` +
		`<td align="center">` +
		`<!--[if mso]><table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->` +
		`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;table-layout:fixed;overflow-wrap:anywhere;">` +
		`<tr><td style="padding:22px 18px 26px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed;"><tr><td style="padding:4px 6px 16px 6px;font-size:14px;line-height:1.45;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>` +
		`<td width="34" height="34" align="center" valign="middle" bgcolor="${INK}" style="width:34px;height:34px;background-color:${INK};color:#F6F0E9;font-family:${FONT};font-size:13px;font-weight:700;line-height:1.45;">${escapeHtml(emailInitials(context.churchName))}</td>` +
		`<td style="padding-left:10px;font-family:${FONT};font-size:15px;font-weight:600;line-height:1.45;color:${INK};"><span style="display:block;">${church}</span></td>` +
		`</tr></table></td></tr>` +
		`<tr><td bgcolor="#FFFFFF" style="background-color:#FFFFFF;padding:30px 30px 28px 30px;padding:clamp(24px,5vw,30px) clamp(20px,5vw,30px) clamp(24px,5vw,28px);font-family:${FONT};font-size:16px;line-height:1.6;color:#3A3F3B;">${guardianLine(context.guardianOf)}${content}</td></tr>` +
		`<tr><td align="center" style="padding:18px 10px 0 10px;font-family:${FONT};font-size:12.5px;line-height:1.6;color:#666A64;">You get this email because you are part of ${church}.<br>${addressLine(church, context.mailingAddress)}${footerLinks(context)}</td></tr>` +
		`</table></td></tr></table>` +
		`<!--[if mso]></td></tr></table><![endif]-->` +
		`</td></tr></table></body></html>`
	);
}
