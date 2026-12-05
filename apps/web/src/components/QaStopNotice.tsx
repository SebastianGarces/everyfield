import { connection } from "next/server";
import { serverEnv } from "../server/config";
import { requestDatabase } from "../server/database";
import { isQaPreview, readWriteRefusal } from "../server/qa-stop";
import { QaStopWatch } from "./QaStopWatch";

export async function QaStopNotice() {
	if (!isQaPreview(serverEnv())) return null;
	await connection();
	return <QaStopWatch refusal={await readWriteRefusal(requestDatabase())} />;
}
