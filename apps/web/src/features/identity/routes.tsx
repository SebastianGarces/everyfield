import { LANDING_ROUTE, landingFor, safeReturn } from "@everyfield/contracts/identity";
import { dashboardReader } from "@everyfield/domain/dashboard";
import { provisionOrganization } from "@everyfield/domain/identity";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { requestDatabase } from "@/server/database";
import { readVerificationLink, resolveInvitationCode } from "@/server/identity";
import { headers } from "next/headers";
import { hasLinkProof, linkProof } from "@/server/link-proof";
import { getViewer } from "@/server/request-context";
import { invitationService } from "@/server/invitations";
import { onboardingEntry } from "../onboarding/mount";
import { workspaceZoneOf } from "../organizations/mount";
import { AuthFrame } from "./AuthFrame";
import { InvitationOffer, InvitationScreen } from "./invitation/InvitationScreen";
import { RecoverScreen, ResetPasswordScreen, VerifyEmailScreen } from "./RecoveryScreens";
import { RegisterScreen } from "./RegisterScreen";
import { SIGNED_OUT_ROUTE } from "./signed-out";
import { SignInScreen, type SignedIn } from "./SignInScreen";

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : null);

export function IdentityLayout({ children }: { children: ReactNode }) {
	return <AuthFrame>{children}</AuthFrame>;
}

export const signInMetadata: Metadata = { title: "Sign in" };
export async function SignInPage({ searchParams }: { searchParams: Search }) {
	const [search, viewer] = await Promise.all([searchParams, getViewer()]);
	return <SignInScreen returnTo={safeReturn(one(search.returnTo))} signedIn={await signedInAs(viewer)} />;
}

async function signedInAs(viewer: Awaited<ReturnType<typeof getViewer>>): Promise<SignedIn | null> {
	if (viewer.status === "unauthenticated") return null;
	const status =
		viewer.status === "pending_domain" && viewer.verified
			? ((await provisionOrganization(requestDatabase(), viewer.sessionId)) ?? viewer.status)
			: viewer.status;
	if (status === "active") return "active";
	if (viewer.status === "pending_domain" && (await invitationService().offered(viewer.sessionId)) !== null)
		return "invited";
	const entry = await onboardingEntry(viewer);
	return entry.kind === "start" && entry.offer === "discovery" ? "pending_discovery" : "pending_church";
}

export const homeMetadata: Metadata = { title: "Home", robots: { index: false, follow: false } };
export async function HomePage({ searchParams }: { searchParams: Search }) {
	const [search, viewer] = await Promise.all([searchParams, getViewer()]);
	const returnTo = one(search.returnTo);
	if (viewer.status === "unauthenticated")
		redirect(`${SIGNED_OUT_ROUTE}?from=${encodeURIComponent(one(search.from) ?? "")}`);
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

const proofPage: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export const registerMetadata: Metadata = { title: "Create your account" };
export function RegisterPage() {
	return <RegisterScreen access={null} typed="" />;
}

function decoded(value: string) {
	try {
		return decodeURIComponent(value).slice(0, 64);
	} catch {
		return "";
	}
}

export const joinMetadata: Metadata = { title: "Your invitation", ...proofPage };
export async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
	const [{ code }, viewer] = await Promise.all([params, getViewer()]);
	const typed = decoded(code);
	return (
		<RegisterScreen
			access={await resolveInvitationCode(typed, { headers: await headers() })}
			typed={typed}
			signedIn={viewer.status !== "unauthenticated"}
		/>
	);
}

export const recoverMetadata: Metadata = { title: "Reset your password" };
export function RecoverPage() {
	return <RecoverScreen />;
}

export const resetMetadata: Metadata = { title: "Choose a new password", ...proofPage };
export async function ResetPasswordPage() {
	return <ResetPasswordScreen linked={await hasLinkProof("/reset-password")} />;
}

export const verifyMetadata: Metadata = { title: "Confirm your email", ...proofPage };
export async function VerifyEmailPage() {
	const [proof, viewer] = await Promise.all([linkProof("/verify-email"), getViewer()]);
	return (
		<VerifyEmailScreen
			link={proof ? await readVerificationLink(proof) : null}
			signedIn={viewer.status !== "unauthenticated"}
		/>
	);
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
