import { LANDING_ROUTE, landingFor, safeReturn } from "@everyfield/contracts/identity";
import { dashboardReader } from "@everyfield/domain/dashboard";
import { provisionOrganization } from "@everyfield/domain/identity";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { requestDatabase } from "@/server/database";
import { hasLinkProof } from "@/server/link-proof";
import { getViewer } from "@/server/request-context";
import { invitationService } from "@/server/invitations";
import { workspaceZoneOf } from "../organizations/mount";
import { AuthFrame } from "./AuthFrame";
import { InvitationOffer, InvitationScreen } from "./invitation/InvitationScreen";
import { RecoverScreen, ResetPasswordScreen, VerifyEmailScreen } from "./RecoveryScreens";
import { RegisterScreen } from "./RegisterScreen";
import { SignInScreen } from "./SignInScreen";

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : null);

export function IdentityLayout({ children }: { children: ReactNode }) {
	return <AuthFrame>{children}</AuthFrame>;
}

export const signInMetadata: Metadata = { title: "Sign in" };
export async function SignInPage({ searchParams }: { searchParams: Search }) {
	const [search, viewer] = await Promise.all([searchParams, getViewer()]);
	const signedIn =
		viewer.status === "pending_domain" && viewer.verified
			? ((await provisionOrganization(requestDatabase(), viewer.sessionId)) ?? viewer.status)
			: viewer.status !== "unauthenticated"
				? viewer.status
				: null;
	const invited =
		signedIn === "pending_domain" &&
		viewer.status === "pending_domain" &&
		(await invitationService().offered(viewer.sessionId)) !== null;
	return <SignInScreen returnTo={safeReturn(one(search.returnTo))} signedIn={signedIn} invited={invited} />;
}

export const homeMetadata: Metadata = { title: "Home", robots: { index: false, follow: false } };
export async function HomePage({ searchParams }: { searchParams: Search }) {
	const [search, viewer] = await Promise.all([searchParams, getViewer()]);
	const returnTo = one(search.returnTo);
	if (viewer.status === "unauthenticated") redirect("/signin");
	const setup =
		viewer.status !== "active"
			? "none"
			: viewer.discovery
				? "discovery"
				: await dashboardReader.resolveHome(requestDatabase(), viewer.authority ?? null);
	const plant =
		(setup === "none" || setup === "discovery") && (await invitationService().offered(viewer.sessionId))
			? "invited"
			: setup;
	redirect(landingFor({ status: viewer.status, plant, returnTo }));
}

export const registerMetadata: Metadata = { title: "Create your account" };
export function RegisterPage() {
	return <RegisterScreen />;
}

export const recoverMetadata: Metadata = { title: "Reset your password" };
export function RecoverPage() {
	return <RecoverScreen />;
}

const proofPage: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export const resetMetadata: Metadata = { title: "Choose a new password", ...proofPage };
export async function ResetPasswordPage() {
	return <ResetPasswordScreen linked={await hasLinkProof("/reset-password")} />;
}

export const verifyMetadata: Metadata = { title: "Confirm your email", ...proofPage };
export async function VerifyEmailPage() {
	return <VerifyEmailScreen linked={await hasLinkProof("/verify-email")} />;
}

export const invitationMetadata: Metadata = { title: "Your invitation", ...proofPage };
export function InvitationPage() {
	return <InvitationScreen />;
}

export const invitationOfferMetadata: Metadata = { title: "Your invitation", robots: { index: false, follow: false } };
export async function InvitationOfferPage() {
	const viewer = await getViewer();
	if (viewer.status === "unauthenticated") redirect("/signin");
	const found = await invitationService().offered(viewer.sessionId);
	const offer = found?.offer;
	if (offer?.status !== "pending" || offer.subject.purpose !== "seat") redirect(LANDING_ROUTE);
	const discovery = viewer.status === "active" && viewer.discovery;
	return (
		<InvitationOffer
			description={offer}
			zone={await workspaceZoneOf(offer.subject.workspace)}
			later={discovery ? "discovery" : "church"}
			linked={found?.linked === true}
		/>
	);
}
