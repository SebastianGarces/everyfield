import "server-only";

import { listOutbox, outboxHtml, type OutboxEntry } from "@everyfield/domain/jobs";
import { requestDatabase } from "../../server/database.ts";

export const readOutbox = (): Promise<OutboxEntry[]> => listOutbox(requestDatabase());

export const readOutboxHtml = (id: string): Promise<string | null> => outboxHtml(requestDatabase(), id);
