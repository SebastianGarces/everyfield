"use client";

import { ORGANIZATION_HOME } from "@everyfield/contracts/identity";
import { Button, Field, Input } from "@everyfield/ui/controls";
import { useRef, useState, type FormEvent } from "react";
import { loadPage } from "../identity/api";
import { FormMessage } from "../identity/parts";
import { SessionActions } from "../identity/SessionActions";
import { submitOrganizationName } from "./actions";
import { OnboardingFrame, StepHeading } from "./parts";

const COPY = {
	sending_church: { title: "Name your church", label: "Church name", noun: "church" },
	network: { title: "Name your network", label: "Network name", noun: "network" },
} as const;
const LIMIT = 200;

type Status = { step: "form"; field: string | null; failed: boolean } | { step: "busy" };

export function OrganizationName({ organization }: { organization: keyof typeof COPY }) {
	const copy = COPY[organization];
	const [status, setStatus] = useState<Status>({ step: "form", field: null, failed: false });
	const input = useRef<HTMLInputElement>(null);
	const busy = status.step === "busy";
	const fieldError = (name: string) =>
		name ? `Use ${LIMIT} characters or fewer.` : `Enter the ${copy.label.toLowerCase()}.`;

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (busy) return;
		const organizationName = String(new FormData(event.currentTarget).get("organizationName") ?? "").trim();
		if (!organizationName || organizationName.length > LIMIT) {
			setStatus({ step: "form", field: fieldError(organizationName), failed: false });
			input.current?.focus();
			return;
		}
		setStatus({ step: "busy" });
		const result = await submitOrganizationName({ organizationName }).catch(() => "unavailable" as const);
		if (result === "ok") {
			loadPage(ORGANIZATION_HOME);
			return;
		}
		setStatus({
			step: "form",
			field: result === "invalid" ? fieldError(organizationName) : null,
			failed: result !== "invalid",
		});
	}

	return (
		<OnboardingFrame>
			<section data-onboarding-step="organization-name">
				<StepHeading title={copy.title}>
					One more step: add your {copy.noun}’s name to finish setting it up.
				</StepHeading>
				<form
					noValidate
					onSubmit={submit}
					className="mx-auto mt-[30px] flex w-full max-w-[420px] flex-col items-stretch gap-4"
				>
					<Field label={copy.label} error={status.step === "form" ? status.field : null}>
						<Input ref={input} name="organizationName" autoComplete="organization" maxLength={LIMIT} />
					</Field>
					<FormMessage tone="error">
						{status.step === "form" && status.failed
							? `Your ${copy.noun} wasn’t set up. Check your connection and try again.`
							: null}
					</FormMessage>
					<Button type="submit" variant="primary" loading={busy}>
						Continue
					</Button>
				</form>
				<div className="mt-6 flex justify-center">
					<SessionActions />
				</div>
			</section>
		</OnboardingFrame>
	);
}
