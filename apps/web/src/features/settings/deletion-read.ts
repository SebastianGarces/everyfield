import "server-only";
import { z } from "zod";
import { defineReads } from "../../server/platform/reads.ts";
import { restrictedStatus } from "./server";

export const GET = defineReads(
	async () => ({}),
	"proof_invalid",
	(get) => ({
		organization: get(z.undefined(), () => restrictedStatus("organization")),
	}),
);
