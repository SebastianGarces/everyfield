import { signIn } from "@/server/sign-in";
import type { SitePath } from "@everyfield/contracts/identity";
import { LockKeyIcon } from "@hugeicons/core-free-icons";
import { Card, PageHeader, StatePanel } from "@everyfield/ui/controls";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { CommunicationScreen } from "./CommunicationScreen.tsx";
import { parseRoute, routeHref } from "./model.ts";
import { params } from "../../components/search-params.ts";
import { messagesAccess } from "./access.ts";
import { communicationViewer, loadCommunicationPage, messageLink, type Viewer } from "./server.ts";

async function gate(returnTo: SitePath, title: string): Promise<{ viewer: Viewer } | { blocked: ReactNode }> {
	const access = messagesAccess(await communicationViewer());
	if (access.kind === "signIn") signIn(returnTo);
	if (access.kind === "open") return access;
	if (access.kind === "member")
		return {
			blocked: (
				<>
					<PageHeader size="xl" title={title} />
					<Card>
						<StatePanel tone="lock" icon={LockKeyIcon} title={access.title} headingLevel="h2">
							Your Member seat does not include the church&apos;s messages, their recipients or drafts. Ask an Owner or
							Admin if you need one.
						</StatePanel>
					</Card>
				</>
			),
		};
	return {
		blocked: (
			<>
				<PageHeader size="xl" title={title} />
				<Card>
					{access.kind === "noPlant" ? (
						<StatePanel tone="lock" icon={LockKeyIcon} title={access.title} headingLevel="h2">
							Messages belong to a church plant account. You have no current seat in one, so there is nothing to show
							here.
						</StatePanel>
					) : (
						<StatePanel tone="error" title={access.title} headingLevel="h2">
							This is a loading problem. Nothing was changed. Try again in a moment.
						</StatePanel>
					)}
				</Card>
			</>
		),
	};
}

export const communicationMetadata: Metadata = { title: "Messages", robots: { index: false, follow: false } };

type Search = Promise<Record<string, string | string[] | undefined>>;

export async function CommunicationPage({ searchParams }: { searchParams?: Search }) {
	const query = searchParams ? Object.fromEntries(params(await searchParams)) : {};
	const g = await gate("/communication", "Messages");
	if ("blocked" in g) return g.blocked;
	const route = parseRoute(query);
	if (route.kind === "compose" && route.id === "new" && !route.handoff && route.step !== "who")
		redirect(routeHref({ ...route, step: "who" }));
	if (route.kind === "history" && route.message) {
		const link = await messageLink(g.viewer, route.message);
		if (link === "missing") notFound();
		if (link === "reviewed") redirect(routeHref({ kind: "compose", id: route.message, step: "review", handoff: null }));
	}
	const loaded = await loadCommunicationPage(g.viewer);
	if (loaded.status !== "ok") {
		return (
			<>
				<PageHeader size="xl" title="Messages" />
				<Card>
					<StatePanel tone="error" title="Messages did not load" headingLevel="h2">
						This is a loading problem. Nothing was changed. Reload the page in a moment.
					</StatePanel>
				</Card>
			</>
		);
	}
	return <CommunicationScreen data={loaded.value} />;
}
