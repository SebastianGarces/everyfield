import { connection } from "next/server";
import { serverEnv } from "../server/config";
import { requestDatabase } from "../server/database";
import { isQaPreview, readWriteRefusal } from "../server/qa-stop";
import { QaStopWatch } from "./QaStopWatch";

const TITLES = { "STOP-P0": "STOP-P0", "drive-silent": "bin/qa drive is silent" } as const;

export async function QaStopNotice() {
	if (!isQaPreview(serverEnv())) return null;
	await connection();
	return <QaStopWatch refusal={await readWriteRefusal(requestDatabase())} titles={TITLES} />;
}
