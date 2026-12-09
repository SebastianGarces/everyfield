type Chars<S extends string, Found = never> = S extends `${infer C}${infer Rest}` ? Chars<Rest, Found | C> : Found;
export type SitePath = `/${Chars<"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789">}${string}`;

export function safeReturn(input: string | null | undefined): string | null {
	if (!input || input.length > 8192 || !input.startsWith("/") || input.startsWith("//")) return null;
	let decoded = input;
	try {
		for (;;) {
			if (/[\\\u0000-\u001f\u007f]/.test(decoded) || decoded.startsWith("//")) return null;
			const next = decoded.replace(/%([a-f0-9]{2})/gi, (_, hex: string) =>
				String.fromCharCode(Number.parseInt(hex, 16)),
			);
			if (next === decoded) break;
			decoded = next;
		}
		const url = new URL(input, "https://local.invalid");
		if (url.origin !== "https://local.invalid" || url.pathname.startsWith("//")) return null;
		return input;
	} catch {
		return null;
	}
}

export const DASHBOARD_HOME = "/overview";
export const ONBOARDING_HOME = "/onboarding";
export const ORGANIZATION_HOME = "/network";
export const LANDING_ROUTE = "/home";
export const DISCOVERY_HOME = "/my-discovery";
export const START_CHURCH = "/onboarding?start=church";
export const FEEDBACK_TRIAGE = "/feedback/triage";
export const INVITATION_OFFER = "/invitation/offer";

export type PlantSetup = "complete" | "incomplete" | "organization" | "discovery" | "triage" | "invited" | "none";

const BEFORE_SETUP = /^\/(?:invitation|join|confirm-email|connections\/respond|account-deletion)(?:[/?#]|$)/;

export function landingFor(input: {
	returnTo?: string | null;
	status: "pending_domain" | "active";
	plant: PlantSetup;
}): string {
	const safe = safeReturn(input.returnTo);
	const back = safe && !/^\/home(?:[/?#]|$)/.test(safe) ? safe : null;
	const beforeSetup = back && BEFORE_SETUP.test(back) ? back : null;
	if (input.plant === "invited") return beforeSetup ?? INVITATION_OFFER;
	if (input.status === "pending_domain" || input.plant === "incomplete") return beforeSetup ?? ONBOARDING_HOME;
	if (back) return back;
	if (input.plant === "organization") return ORGANIZATION_HOME;
	if (input.plant === "discovery") return DISCOVERY_HOME;
	if (input.plant === "triage") return FEEDBACK_TRIAGE;
	return input.plant === "complete" ? DASHBOARD_HOME : ONBOARDING_HOME;
}

export function afterSignIn(returnTo: string | null | undefined): string {
	const back = safeReturn(returnTo);
	return back ? `${LANDING_ROUTE}?returnTo=${encodeURIComponent(back)}` : LANDING_ROUTE;
}

export function invalidSessionReturn(returnTo: string | null | undefined): string {
	const path = safeReturn(returnTo);
	if (!path || /^\/(?:signin|login|recover-password)(?:[/?#]|$)/.test(path)) return "/signin";
	return `/signin?returnTo=${encodeURIComponent(path)}`;
}
