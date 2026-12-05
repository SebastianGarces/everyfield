import "server-only";
import { requestDatabase } from "@/server/database";
import { drainPeopleImports } from "./drain";
import { plantSeat, type PlantSeat } from "@/server/request-context";
import {
	exportPeopleRequest,
	importLimits,
	importReceiptRequest,
	type PeopleReply,
} from "@everyfield/contracts/people";
import { type Lost, lost } from "@everyfield/contracts/common";
import { privateStorage } from "@everyfield/db/schema";
import { readBoundedBody } from "@everyfield/domain/operations";
import {
	executeStoredImport,
	peopleCsv,
	previewStoredImport,
	retryStoredImport,
	signPeopleImport,
} from "@everyfield/domain/people";
import { listRequest, parseQuery } from "../model.ts";
import { canWrite } from "../../../components/seat-role.ts";
import { read } from "../server.ts";
import { mutatingRoute } from "../../../server/platform/boundary.ts";
import { refusedWhileStopped } from "../../../server/qa-stop.ts";
import { parseJson } from "../../../server/platform/json.ts";
import { transient } from "../../../server/platform/transient.ts";
import { privateNoStore } from "../../../server/platform/cache-control.ts";

type Answer = { status: "ok"; value: unknown } | { status: "refused"; code: string; line?: number };
const json = (body: Answer) => Response.json(body, { headers: privateNoStore });
const unreachable = () => Response.json(lost, { status: 503, headers: privateNoStore });
const refused = (code: string) => json({ status: "refused", code });

function answer<T>(reply: PeopleReply<T> | Lost, ok: (value: T) => unknown = (v) => v) {
	if (reply.status === "lost") return unreachable();
	if (reply.status === "refused") {
		const line = (reply.error.details as { line?: number } | undefined)?.line;
		return json({ status: "refused", code: reply.error.code, ...(line ? { line } : {}) });
	}
	return json({ status: "ok", value: ok(reply.value) });
}

const BODY_LIMIT = importLimits.rows * 48 + 64 * 1024;
export async function templateRoute() {
	if (!(await plantSeat())) return new Response(null, { status: 403, headers: privateNoStore });
	const file = peopleCsv.generateCsvTemplate();
	return new Response(file.text, {
		headers: {
			...privateNoStore,
			"Content-Type": file.mediaType,
			"Content-Disposition": `attachment; filename="${file.filename}"`,
		},
	});
}

function streamed(body: Answer) {
	const text = new TextEncoder().encode(JSON.stringify(body));
	const PIECE = 256 * 1024;
	let at = 0;
	const stream = new ReadableStream<Uint8Array>({
		pull(controller) {
			if (at >= text.length) return controller.close();
			controller.enqueue(text.subarray(at, (at += PIECE)));
		},
	});
	return new Response(stream, { headers: { ...privateNoStore, "Content-Type": "application/json" } });
}

async function jsonBody(request: Request): Promise<unknown> {
	const body = await readBoundedBody(request, BODY_LIMIT);
	return body ? parseJson(body) : undefined;
}

async function importDeps() {
	const v = await plantSeat();
	if (!v) return refused("access_denied");
	const storage = privateStorage();
	if (!storage) return refused("storage_unavailable");
	const db = requestDatabase();
	return { v, db, storage };
}

export const uploadRoute = mutatingRoute(
	refusedWhileStopped(async function uploadRoute(request: Request) {
		const deps = await importDeps();
		if (deps instanceof Response) return deps;
		const input = await jsonBody(request);
		return transient(
			{ component: "people-import", outcome: "sign_failed" },
			async () => {
				return answer(await signPeopleImport(deps.db, deps.storage, deps.v.authority, input));
			},
			unreachable(),
		);
	}),
);

export const previewRoute = mutatingRoute(async function previewRoute(request: Request) {
	const deps = await importDeps();
	if (deps instanceof Response) return deps;
	const input = await jsonBody(request);
	return transient(
		{ component: "people-import", outcome: "preview_failed" },
		async () => {
			const reply = await previewStoredImport(deps.db, deps.storage, deps.v.authority, input);
			if (reply.status !== "ok") return answer(reply);
			return streamed({ status: "ok", value: reply.value });
		},
		unreachable(),
	);
});

export const importRoute = mutatingRoute(async function importRoute(request: Request) {
	const deps = await importDeps();
	if (deps instanceof Response) return deps;
	const input = await jsonBody(request);
	return transient(
		{ component: "people-import", outcome: "import_failed" },
		async () => {
			const reply = await executeStoredImport(deps.db, deps.storage, deps.v.authority, input);
			if (reply.status === "ok") drainPeopleImports();
			return answer(reply);
		},
		unreachable(),
	);
});

export const retryRoute = mutatingRoute(async function retryRoute(request: Request) {
	const deps = await importDeps();
	if (deps instanceof Response) return deps;
	const input = await jsonBody(request);
	return transient(
		{ component: "people-import", outcome: "retry_failed" },
		async () => {
			const reply = await retryStoredImport(deps.db, deps.storage, deps.v.authority, input);
			if (reply.status === "ok") drainPeopleImports();
			return answer(reply);
		},
		unreachable(),
	);
});

export function readReceipt(v: PlantSeat, requestKey: unknown) {
	const input = importReceiptRequest.safeParse({ requestKey });
	return input.success ? read(v, (tx, ctx) => peopleCsv.getImportReceipt(tx, ctx, input.data)) : null;
}

export async function receiptRoute(request: Request) {
	const v = await plantSeat();
	if (!v) return refused("access_denied");
	const reply = await readReceipt(v, new URL(request.url).searchParams.get("key"));
	if (!reply) return refused("unavailable");
	if (reply.status === "ok" && reply.value.status === "in_progress") drainPeopleImports();
	return answer(reply);
}

function exportFilters(search: URLSearchParams) {
	const r = listRequest(parseQuery(search));
	return exportPeopleRequest.parse({
		...(r.search ? { search: r.search } : {}),
		stages: r.stages,
		sources: r.sources,
		tags: r.tags,
		tagOperator: r.tagOperator,
		...(r.adultClassification ? { adultClassification: r.adultClassification } : {}),
		commitment: r.commitment,
		archived: r.archived,
	});
}

const seatRefused = () =>
	new Response("Your seat can't do this.", {
		status: 403,
		headers: { ...privateNoStore, "Content-Type": "text/plain; charset=utf-8" },
	});

export async function exportRoute(request: Request) {
	const v = await plantSeat();
	if (!v) return new Response(null, { status: 403, headers: privateNoStore });
	if (!canWrite(v)) return seatRefused();
	const filters = exportFilters(new URL(request.url).searchParams);
	const reply = await read(v, (tx, ctx) => peopleCsv.exportPeople(tx, ctx, filters));
	if (reply.status === "lost") return new Response(null, { status: 503, headers: privateNoStore });
	if (reply.status !== "ok") return seatRefused();
	const { text, filename, mediaType, receipt } = reply.value;
	return new Response(text, {
		headers: {
			...privateNoStore,
			"Content-Type": mediaType,
			"Content-Disposition": `attachment; filename="${filename}"`,
			"X-Export-Matched": String(receipt.matched),
			"X-Export-Returned": String(receipt.returned),
			"X-Export-Completeness": receipt.completeness,
		},
	});
}
