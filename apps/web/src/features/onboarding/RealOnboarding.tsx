"use client";

import { useState } from "react";
import { ONBOARDING_HOME } from "@everyfield/contracts/identity";
import { loadPage } from "../identity/api";
import { SessionActions } from "../identity/SessionActions";
import { runOnboardingCommand } from "./actions";
import { loadOnboardingEntry } from "./fetch.ts";
import type { Entry, StepKey } from "./model";
import { OnboardingFlow, type Article } from "./OnboardingFlow";
import { createPort } from "./port";

const SIGN_IN = "/signin?returnTo=%2Fonboarding";

export function RealOnboarding({
	entry,
	step,
	articles,
	linkNames = {},
}: {
	entry: Entry;
	step: StepKey | null;
	articles: Article[];
	linkNames?: Record<string, string>;
}) {
	const [port] = useState(() => createPort({ entry: loadOnboardingEntry, command: runOnboardingCommand }));
	return (
		<OnboardingFlow
			port={port}
			entry={entry}
			step={step}
			articles={articles}
			linkNames={linkNames}
			leave={(to) => loadPage(to === "sign_in" ? SIGN_IN : ONBOARDING_HOME)}
			account={<SessionActions />}
		/>
	);
}
