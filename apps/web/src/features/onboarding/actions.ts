"use server";

import { z } from "zod";
import { getViewer } from "../../server/request-context";
import { nameOrganizationFor, onboardingCommand } from "./mount";

const op = z.enum(["createPlant", "createDiscovery", "convertDiscovery", "declareJourney", "answerLead", "complete"]);

export async function runOnboardingCommand(name: unknown, command: unknown) {
	const parsed = op.safeParse(name);
	if (!parsed.success) return { status: "refused" as const, error: null };
	return onboardingCommand(parsed.data, command);
}

export async function submitOrganizationName(input: unknown) {
	return nameOrganizationFor(await getViewer(), input);
}
