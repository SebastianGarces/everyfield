import type { PlantSeat } from "@/server/request-context";
import { requireSeat } from "@/server/sign-in";
import type { SitePath } from "@everyfield/contracts/identity";
import { privateStorage } from "@everyfield/db/schema";
import { LockKeyIcon, UserSearch01Icon } from "@hugeicons/core-free-icons";
import { personRequest } from "@everyfield/contracts/people";
import { buttonVariants, Card, EmptyState, PageHeader, Skeleton, StatePanel } from "@everyfield/ui/controls";
import { TableSkeleton } from "@everyfield/ui/display";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { parseQuery, querySearch } from "./model.ts";
import { PeopleScreen } from "./PeopleScreen.tsx";
import { PersonScreen } from "./PersonScreen.tsx";
import { canWrite } from "../../components/seat-role.ts";
import { loadInviter, loadPeople, loadPerson } from "./server.ts";
import { params } from "../../components/search-params.ts";
import { lost } from "@everyfield/contracts/common";

type Search = Promise<Record<string, string | string[] | undefined>>;
export async function gate(returnTo: SitePath): Promise<{ viewer: PlantSeat } | { blocked: ReactNode }> {
	const viewer = await requireSeat(returnTo);
	if (viewer) return { viewer };
	return {
		blocked: (
			<>
				<PageHeader size="xl" title="People" />
				<Card>
					<StatePanel tone="lock" icon={LockKeyIcon} title="People is not part of your seat" headingLevel="h2">
						People belongs to a church plant account. You have no current seat in one, so there is nothing to show here.
					</StatePanel>
				</Card>
			</>
		),
	};
}

export const peopleMetadata: Metadata = { title: "People", robots: { index: false, follow: false } };
export async function PeoplePage({ searchParams }: { searchParams: Search }) {
	const query = parseQuery(params(await searchParams));
	const g = await gate(`/people${querySearch(query)}`);
	if ("blocked" in g) return g.blocked;
	const { viewer } = g;

	const write = canWrite(viewer);
	return <PeopleScreen loaded={await loadPeople(viewer, query, write)} canWrite={write} />;
}

export const personMetadata: Metadata = { title: "Person", robots: { index: false, follow: false } };
export async function PersonPage({
	params,
	searchParams,
}: {
	params: Promise<{ personId: string }>;
	searchParams: Search;
}) {
	const raw = (await params).personId;
	const followed = (await searchParams).merged !== undefined;
	const g = await gate(`/people/${encodeURIComponent(raw)}`);
	if ("blocked" in g) return g.blocked;
	const { viewer } = g;
	const parsed = personRequest.safeParse({ personId: raw });
	if (!parsed.success) notFound();
	const { personId } = parsed.data;

	const loaded = await loadPerson(viewer, personId);
	if (loaded.status === "lost") return failed();
	if (loaded.status === "refused") {
		if (loaded.error.code !== "unavailable" && loaded.error.code !== "invalid_input") return failed();
		notFound();
	}
	const { found, activities, link, survivor } = loaded.value;
	if (found.status !== "available" || !("stage" in found.person)) notFound();
	const person = found.person;
	if (person.lifecycle.state === "merged" && survivor?.status === "ok" && survivor.value.status === "available")
		redirect(`/people/${survivor.value.person.id}?merged`);

	return (
		<PersonScreen
			inviter={
				canWrite(viewer) && !person.email && !person.phone && person.lifecycle.state === "live"
					? await loadInviter(viewer, person.id, person.displayName)
					: null
			}
			key={person.id}
			person={person}
			activities={
				activities?.status === "ok"
					? { status: "ok", value: activities.value }
					: activities?.status === "refused"
						? { status: "refused", code: activities.error.code }
						: lost
			}
			linked={link?.status === "ok" && link.value.status === "linked"}
			accountOwned={loaded.value.accountOwned}
			isYou={viewer.ownPersonId === person.id}
			survivor={
				survivor?.status === "ok" && survivor.value.status === "available"
					? { id: survivor.value.person.id, name: survivor.value.person.displayName }
					: null
			}
			accountId={viewer.accountId}
			canWrite={canWrite(viewer)}
			fields={loaded.value.fields}
			duplicates={loaded.value.duplicates}
			followedMerge={followed}
			records={loaded.value.records}
			ministries={loaded.value.ministries}
			training={loaded.value.training}
			followUps={loaded.value.followUps}
			photosEnabled={privateStorage() !== null}
			documentsEnabled={privateStorage() !== null}
		/>
	);
}

function failed() {
	return (
		<>
			<PageHeader title="Person" breadcrumb={[{ label: "People", href: "/people" }, { label: "Person" }]} />
			<Card>
				<StatePanel tone="error" title="This person did not load" headingLevel="h2">
					This is a loading problem. Nothing was changed. Reload the page in a moment.
				</StatePanel>
			</Card>
		</>
	);
}

export function PersonNotFound() {
	return (
		<>
			<PageHeader
				title="Person not found"
				breadcrumb={[{ label: "People", href: "/people" }, { label: "Not found" }]}
			/>
			<Card>
				<EmptyState
					icon={UserSearch01Icon}
					title="This person is not here"
					headingLevel="h2"
					action={
						<Link href="/people" className={buttonVariants({ variant: "primary" })}>
							Back to People
						</Link>
					}
				>
					The link may be old, or the person belongs to another church.
				</EmptyState>
			</Card>
		</>
	);
}

export function PeopleLoading() {
	return (
		<div aria-busy="true" className="flex flex-col gap-6">
			<span className="sr-only" role="status">
				Loading people
			</span>
			<Skeleton className="h-14 w-60" />
			<Card className="gap-4">
				<div className="flex flex-wrap gap-3">
					<Skeleton className="h-11 w-[320px] max-w-full" />
					<Skeleton className="h-11 w-28" />
					<Skeleton className="h-11 w-28" />
				</div>
				<TableSkeleton rows={6} />
			</Card>
		</div>
	);
}
