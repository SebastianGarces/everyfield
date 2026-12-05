import { Alert } from "@everyfield/ui/controls";
import { connection } from "next/server";
import { serverEnv } from "../server/config";
import { requestDatabase } from "../server/database";
import { isQaPreview, readWritesStopped } from "../server/qa-stop";
import { QA_STOP_MESSAGE } from "./qa-stop";
import { QaStopWatch } from "./QaStopWatch";

export async function QaStopNotice() {
	if (!isQaPreview(serverEnv())) return null;
	await connection();
	return (
		<QaStopWatch stopped={await readWritesStopped(requestDatabase())}>
			<Alert role="alert" tone="error" title="STOP-P0" className="rounded-none px-4">
				{QA_STOP_MESSAGE}
			</Alert>
		</QaStopWatch>
	);
}
