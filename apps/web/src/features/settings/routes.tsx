import type { Metadata } from "next";
import { readEmailChangeProof } from "@/server/email-change-proof";
import { requireActor } from "@/server/sign-in";
import { instant, timeZone } from "@everyfield/contracts/common";
import { confirmEmailChange } from "./actions";
import { ConfirmEmailScreen } from "./restricted/ConfirmEmailScreen";
import { AccountDeletionScreen } from "./restricted/AccountDeletionScreen";
import { OrganizationDeletionScreen } from "./restricted/OrganizationDeletionScreen";
import { WorkspaceDeletionScreen } from "./restricted/WorkspaceDeletionScreen";
import { restrictedStatus } from "./server";

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : null);

export const accountDeletionMetadata: Metadata = {
	title: "Account deletion",
	robots: { index: false, follow: false },
	referrer: "no-referrer",
};

export async function AccountDeletionPage({ searchParams }: { searchParams: Search }) {
	const until = instant.safeParse(one((await searchParams).until));
	return (
		<AccountDeletionScreen initial={restrictedStatus("account")} requestedUntil={until.success ? until.data : null} />
	);
}

export const workspaceDeletionMetadata: Metadata = {
	...accountDeletionMetadata,
	title: "Church plant account deletion",
};

export async function WorkspaceDeletionPage({ searchParams }: { searchParams: Search }) {
	const params = await searchParams;
	const until = instant.safeParse(one(params.until));
	const zone = timeZone.safeParse(one(params.zone));
	return (
		<WorkspaceDeletionScreen
			requestedZone={zone.data ?? "UTC"}
			initial={restrictedStatus("plant")}
			requestedUntil={until.success ? until.data : null}
		/>
	);
}

export const organizationDeletionMetadata: Metadata = {
	...accountDeletionMetadata,
	title: "Organization deletion",
};

export async function OrganizationDeletionPage({ searchParams }: { searchParams: Search }) {
	const params = await searchParams;
	const until = instant.safeParse(one(params.until));
	const zone = timeZone.safeParse(one(params.zone));
	return (
		<OrganizationDeletionScreen
			zone={zone.data ?? "UTC"}
			initial={restrictedStatus("organization")}
			requestedUntil={until.success ? until.data : null}
		/>
	);
}

export const confirmEmailMetadata: Metadata = {
	title: "Confirm your new email",
	robots: { index: false, follow: false },
	referrer: "no-referrer",
};

export async function ConfirmEmailPage() {
	await requireActor("/confirm-email");
	const linked = (await readEmailChangeProof()) !== null;
	return <ConfirmEmailScreen linked={linked} confirm={confirmEmailChange} accountHref="/settings/account" />;
}
