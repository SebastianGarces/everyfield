import { Alert } from "@everyfield/ui/controls";
import { connection } from "next/server";
import { serverEnv } from "../server/config";
import { requestDatabase } from "../server/database";
import { isQaPreview, readWritesStopped } from "../server/qa-stop";
import { QA_STOP_MESSAGE } from "./qa-stop";

export async function QaStopNotice() {
	if (!isQaPreview(serverEnv())) return null;
	await connection();
	if (!(await readWritesStopped(requestDatabase()))) return null;
	return (
		<Alert role="alert" tone="error" title="STOP-P0" className="rounded-none px-4">
			{QA_STOP_MESSAGE}
		</Alert>
	);
}
