import type { Database } from "../../packages/db/src/client.ts";

export const unusedOutbox = new Proxy(
	{},
	{
		get() {
			throw new Error("this test gives the transport no outbox database");
		},
	},
) as Database;
