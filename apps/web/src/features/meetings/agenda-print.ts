import "server-only";
import { requestDatabase } from "@/server/database";
import { getViewer } from "@/server/request-context";
import { meetingId as meetingIdSchema } from "@everyfield/contracts/meetings";
import { documentsReader } from "@everyfield/domain/documents";
import { NextResponse } from "next/server";
import { transient } from "../../server/platform/transient.ts";
import { privateNoStore } from "../../server/platform/cache-control.ts";
import { missingPage as missing } from "../../server/platform/refusal-page.ts";

type Sheet = "agenda" | "sign-in";
type Params = { params: Promise<{ meetingId: string }> };

export const agendaRoute = (request: Request, context: Params) => printRoute("agenda", request, context);
export const signInRoute = (request: Request, context: Params) => printRoute("sign-in", request, context);

async function printRoute(sheet: Sheet, request: Request, context: Params) {
	const raw = (await context.params).meetingId;
	const viewer = await getViewer();
	if (viewer.status === "unauthenticated") {
		const signin = new URL("/signin", request.url);
		signin.searchParams.set("returnTo", `/meetings/${encodeURIComponent(raw)}/${sheet}`);
		return NextResponse.redirect(signin);
	}
	const id = meetingIdSchema.safeParse(raw);
	const authority = viewer.status === "active" ? viewer.authority : null;
	if (!id.success || !authority) return missing();
	const db = requestDatabase();
	return transient(
		{ component: "documents", outcome: "agenda_print_failed" },
		async () => {
			const reply = await documentsReader.printAgenda(db, authority, { meetingId: id.data, sheet });
			if (reply.status === "refused") return reply.error.code === "render_failed" ? failed(sheet) : missing();
			const { templateId, localDate, artifact } = reply.value;
			return new Response(Buffer.from(artifact, "base64"), {
				headers: {
					...privateNoStore,
					"Content-Type": "application/pdf",
					"Content-Disposition": `inline; filename="${templateId}-${localDate}.pdf"`,
				},
			});
		},
		failed(sheet),
	);
}
const failed = (sheet: Sheet) =>
	new Response(`The ${sheet === "agenda" ? "agenda" : "sign-in sheet"} did not print. Try again in a moment.`, {
		status: 503,
		headers: privateNoStore,
	});
