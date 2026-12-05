import { isTestDeployment } from "@everyfield/db/deployment";
import { readOutbox, readOutboxHtml } from "./outbox.ts";
import { serverEnv } from "../../server/config.ts";
import { noStore } from "../../server/platform/cache-control.ts";

const escape = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const html = (body: string) =>
	new Response(body, {
		headers: {
			"Content-Type": "text/html; charset=utf-8",
			"Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src https: data:",
			...noStore,
		},
	});

export async function outboxRoute(request: Request) {
	if (!isTestDeployment(serverEnv())) return new Response(null, { status: 404 });
	const id = new URL(request.url).searchParams.get("id");
	if (id !== null) {
		const message = await readOutboxHtml(id);
		return message === null ? new Response(null, { status: 404 }) : html(message);
	}
	const entries = await readOutbox();
	const rows = entries
		.map(
			(e) =>
				`<tr><td>${escape(e.at)}</td><td>${escape(e.to)}</td><td><a href="?id=${escape(encodeURIComponent(e.id))}">${escape(e.subject)}</a></td><td><code>${Object.entries(
					e.headers,
				)
					.map(([name, value]) => escape(`${name}: ${value}`))
					.join("<br>")}</code></td></tr>`,
		)
		.join("");
	return html(
		`<!doctype html><title>Dev outbox</title><body style="font-family:system-ui;margin:2rem"><h1>Dev outbox</h1><p>${entries.length} recorded. Mail to delivered+…@resend.dev and test recipients also went to Resend; all other mail was only recorded here.</p><table cellpadding="6"><tr><th align="left">Recorded</th><th align="left">To</th><th align="left">Subject</th><th align="left">Headers</th></tr>${rows}</table>`,
	);
}
