import { requestDatabase } from "@/server/database";
import { viewerActor } from "@/server/request-context";
import { recordId } from "@everyfield/contracts/common";
import type { OwnedVersion, OwnedVersionList } from "@everyfield/contracts/documents";
import type { Database } from "@everyfield/db/client";
import type { RequestActor } from "@everyfield/domain/access";
import { documentsWriter } from "@everyfield/domain/documents";
import "server-only";
import { privateNoStore } from "../../../server/platform/cache-control.ts";
import { transient } from "../../../server/platform/transient.ts";
import { refused, type DocumentOutcome } from "../outcome.ts";

export const notAvailable = { status: "refused", code: "unavailable" } as const;

export async function versionsOf(
	db: Database,
	actor: RequestActor,
	input: { documentId: string },
): Promise<DocumentOutcome<OwnedVersionList>> {
	const reply = await documentsWriter.listMineVersions(db, actor, input);
	return reply.status === "ok" ? reply : refused(reply.error);
}

export async function versionOf(
	db: Database,
	actor: RequestActor,
	input: { documentId: string; version: number },
): Promise<DocumentOutcome<OwnedVersion>> {
	const reply = await documentsWriter.readMineVersion(db, actor, input);
	return reply.status === "ok" ? reply : refused(reply.error);
}

const gone = (status = 404) => new Response("This document is not available.", { status, headers: privateNoStore });

const encoded = (name: string) =>
	encodeURIComponent(name).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);

export async function ownFileRoute(request: Request, { params }: { params: Promise<{ documentId: string }> }) {
	const id = recordId.safeParse((await params).documentId);
	const actor = id.success ? await viewerActor() : null;
	if (!actor) return gone();
	const query = new URL(request.url).searchParams;
	const version = query.get("version");
	return transient(
		{ component: "documents", outcome: "own_file_failed" },
		async () => {
			const reply = await documentsWriter.readMineFile(requestDatabase(), actor, {
				documentId: id.data,
				format: query.get("format"),
				...(version === null ? {} : { version: Number(version) }),
			});
			if (reply.status === "refused") return gone(reply.error.code === "render_failed" ? 500 : 404);
			const file = reply.value;
			return new Response(Buffer.from(file.bytes, "base64"), {
				headers: {
					...privateNoStore,
					"Content-Type": file.mediaType,
					"Content-Disposition": `attachment; filename="document.${file.format}"; filename*=UTF-8''${encoded(file.downloadName)}`,
					"X-Content-Type-Options": "nosniff",
				},
			});
		},
		gone(503),
	);
}
