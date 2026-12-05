import { requestDatabase } from "@/server/database";
import { viewerActor } from "@/server/request-context";
import { IMPORT_BYTES_MAX, IMPORT_TOO_LARGE } from "@everyfield/contracts/documents";
import { privateStorage } from "@everyfield/db/schema";
import { documentsWriter } from "@everyfield/domain/documents";
import { readBoundedBody } from "@everyfield/domain/operations";
import "server-only";
import type { DocumentOutcome } from "../outcome.ts";
import { writtenView, type WrittenView } from "../model.ts";
import { mutatingRoute } from "../../../server/platform/boundary.ts";
import { refusedWhileStopped } from "../../../server/qa-stop.ts";
import { transient } from "../../../server/platform/transient.ts";
import { lost } from "@everyfield/contracts/common";
import { privateNoStore } from "../../../server/platform/cache-control.ts";

const answer = (outcome: DocumentOutcome<WrittenView>) => Response.json(outcome, { headers: privateNoStore });
const tooLarge = () => answer({ status: "refused", code: "invalid_input", problem: IMPORT_TOO_LARGE });

export const importRoute = mutatingRoute(
	refusedWhileStopped(async function importRoute(request: Request) {
		const actor = await viewerActor();
		if (!actor) return answer({ status: "refused", code: "access_denied" });
		const bytes = await readBoundedBody(request, IMPORT_BYTES_MAX);
		if (!bytes) return tooLarge();
		const query = new URL(request.url).searchParams;
		const documentId = query.get("documentId");
		const input = {
			title: query.get("title"),
			format: query.get("format"),
			bytes,
			expectedRevision: query.get("expectedRevision"),
			requestKey: query.get("requestKey"),
			...(documentId ? { documentId } : {}),
		};
		const storage = privateStorage();
		if (!storage)
			return answer({ status: "refused", code: "unavailable", problem: "Saving is not available right now." });
		const importFile = query.get("scope") === "account" ? documentsWriter.importMine : documentsWriter.importTextOrWord;
		const reply = await transient(
			{ component: "documents", outcome: "import_failed" },
			() => importFile(requestDatabase(), actor, input, storage),
			lost,
		);
		if (reply.status === "lost") return answer(reply);
		if (reply.status === "refused") {
			const error = reply.error;
			const problem = error.code === "invalid_input" ? error.details.issues[0]?.problem : undefined;
			return answer(
				problem ? { status: "refused", code: error.code, problem } : { status: "refused", code: error.code },
			);
		}
		return answer({ status: "ok", value: writtenView(reply.value) });
	}),
);
