import { getViewer } from "@/server/request-context";
import "server-only";
import { z } from "zod";
import { defineReads } from "../../server/platform/reads.ts";
import { loadLaunch, loadUpNext } from "../overview/server.ts";
import { onboardingEntry } from "./mount";
import { welcomeOf } from "./model.ts";

export const GET = defineReads(
	async () => ({ session: await getViewer() }),
	"unavailable",
	(get) => ({
		entry: get(
			z.undefined(),
			async ({ session }) => ({ status: "ok", value: await onboardingEntry(session) }) as const,
		),
		welcome: get(z.undefined(), async () => {
			const [upNext, launch] = await Promise.all([loadUpNext(), loadLaunch()]);
			return { status: "ok", value: welcomeOf(upNext, launch) } as const;
		}),
	}),
);
