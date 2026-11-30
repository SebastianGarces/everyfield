import "server-only";
import type { Database } from "@everyfield/db/client";
import type { WriteTx } from "@everyfield/domain/access";
import type { LogWord } from "@everyfield/domain/log";
import { gatedTransaction } from "@everyfield/domain/operations";
import { requestDatabase } from "../database.ts";
import { transient } from "./transient.ts";
import { lost } from "@everyfield/contracts/common";

export function readTx<const C extends string, T>(component: LogWord<C>, run: (tx: WriteTx) => Promise<T>) {
	return transient({ component, outcome: "read_failed" }, () => gatedTransaction(requestDatabase(), run), lost);
}

export function readDb<const C extends string, T>(component: LogWord<C>, run: (db: Database) => Promise<T>) {
	return transient({ component, outcome: "read_failed" }, () => run(requestDatabase()), lost);
}

export function guardedWrite<const C extends string, T>(component: LogWord<C>, run: () => Promise<T>) {
	return transient({ component, outcome: "write_failed" }, run, lost);
}
