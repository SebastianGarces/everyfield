import "server-only";
import type { Transaction } from "@everyfield/db/client";
import { isTestDeployment } from "@everyfield/db/deployment";
import { readDriveHeard, readFlags, recordDriveHeard, setFlag } from "@everyfield/domain/flags";
import { z } from "zod";
import { driveSilentMessage, QA_STOP_HEADER, QA_STOP_MESSAGE, type QaRefusal } from "../components/qa-stop.ts";
import { serverEnv, type ServerEnv } from "./config.ts";
import { jobDatabase, requestDatabase } from "./database.ts";
import { cronRoute } from "./platform/cron.ts";
import { privateHeaders, tokenRoute } from "./platform/boundary.ts";

type Db = Pick<Transaction, "execute">;

const QA_ID = /^qa-[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const isQaPreview = (env: ServerEnv): boolean => isTestDeployment(env) && QA_ID.test(env.QA_PREVIEW_ID ?? "");

const READS = new Set(["GET", "HEAD", "OPTIONS"]);
const OPEN_DURING_STOP = [
	/^\/api\/auth\/(?:sign-in\/email|sign-out)$/,
	/^\/api\/evry\/(?:open|conversations(?:\/[^/]+(?:\/(?:turns|cancel|retry|attachments))?)?)$/,
	/^\/api\/webhooks\//,
	/^\/api\/qa\/(?:stop|heartbeat)$/,
];

export const stopRefuses = (method: string, path: string): boolean =>
	!READS.has(method) && !OPEN_DURING_STOP.some((open) => open.test(path));

export async function readWriteRefusal(db: Db): Promise<QaRefusal | null> {
	const [flags, heard] = await Promise.all([readFlags(db, null), readDriveHeard(db)]);
	if (!flags.value("qa-writes")) return { kind: "STOP-P0", message: QA_STOP_MESSAGE };
	return heard.silent ? { kind: "drive-silent", message: driveSilentMessage(heard.heardAt) } : null;
}

export const setWritesStopped = (db: Db, stopped: boolean): Promise<void> =>
	setFlag(db, {
		flag: "qa-writes",
		scope: { kind: "global" },
		value: stopped ? false : null,
		operator: { cause: "qa-drive" },
	});

export function writeStopRefusal(
	request: Request,
	env: ServerEnv,
	refusal: () => Promise<QaRefusal | null>,
): Promise<Response | null> | null {
	if (!isQaPreview(env) || !stopRefuses(request.method, new URL(request.url).pathname)) return null;
	return refusal().then((refused) =>
		refused
			? new Response(refused.message, {
					status: 503,
					headers: { ...privateHeaders, "Content-Type": "text/plain", [QA_STOP_HEADER]: refused.kind },
				})
			: null,
	);
}

export const qaWriteStop = (request: Request): Promise<Response | null> | null =>
	writeStopRefusal(request, serverEnv(), () => readWriteRefusal(requestDatabase()));

export const refusedWhileStopped =
	<A extends unknown[]>(handler: (request: Request, ...rest: A) => Promise<Response>) =>
	async (request: Request, ...rest: A): Promise<Response> =>
		(await qaWriteStop(request)) ?? handler(request, ...rest);

const stopBody = z.object({ stopped: z.boolean() }).strict();

export function stopRoute(env: ServerEnv, db: () => Db) {
	return async (request: Request): Promise<Response> => {
		if (!isQaPreview(env)) return new Response(null, { status: 404 });
		return cronRoute(env.CRON_SECRET, async (authorized) => {
			const body = stopBody.safeParse(await authorized.json());
			if (!body.success) return Response.json({ status: "invalid_input" }, { status: 400, headers: privateHeaders });
			await setWritesStopped(db(), body.data.stopped);
			return Response.json({ status: "ok", stopped: body.data.stopped }, { headers: privateHeaders });
		})(request);
	};
}

export function heartbeatRoute(env: ServerEnv, db: () => Db) {
	return async (request: Request): Promise<Response> => {
		if (!isQaPreview(env)) return new Response(null, { status: 404 });
		return cronRoute(env.CRON_SECRET, async () => {
			const heardAt = await recordDriveHeard(db());
			return Response.json({ status: "ok", heard_at: heardAt.toISOString() }, { headers: privateHeaders });
		})(request);
	};
}

export const qaStopPost = tokenRoute((request: Request) => stopRoute(serverEnv(), jobDatabase)(request));
export const qaHeartbeatPost = tokenRoute((request: Request) => heartbeatRoute(serverEnv(), jobDatabase)(request));
