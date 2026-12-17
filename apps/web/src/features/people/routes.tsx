import { PeopleHeader } from "./PeopleHeader.tsx";
import type { PlantSeat } from "@/server/request-context";
import { requireSeat } from "@/server/sign-in";
import type { SitePath } from "@everyfield/contracts/identity";
import { privateStorage } from "@everyfield/db/schema";
import { LockKeyIcon, UserSearch01Icon } from "@hugeicons/core-free-icons";
import { personRequest } from "@everyfield/contracts/people";
import { buttonVariants, Card, EmptyState, PageHeader, Skeleton, StatePanel } from "@everyfield/ui/controls";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { parseQuery, querySearch } from "./model.ts";
import { PeopleScreen } from "./PeopleScreen.tsx";
import { PersonScreen } from "./PersonScreen.tsx";
import { canWrite } from "../../components/seat-role.ts";
import { loadPeople, loadPerson } from "./server.ts";
import { params } from "../../components/search-params.ts";
import { lost } from "@everyfield/contracts/common";

type Search = Promise<Record<string, string | string[] | undefined>>;
export async function gate(returnTo: SitePath): Promise<{ viewer: PlantSeat } | { blocked: ReactNode }> {
	const viewer = await requireSeat(returnTo);
	if (viewer) return { viewer };
	return {
		blocked: (
			<>
				<PeopleHeader />
				<Card>
					<StatePanel
						tone="lock"
						actions={
							<Link href="/overview" className={buttonVariants({ variant: "ghost" })}>
								Back to overview
							</Link>
						}
						icon={LockKeyIcon}
						title="People is not part of your seat"
						headingLevel="h2"
					>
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
			inviter={loaded.value.inviter}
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
		<div aria-busy="true">
			<PeopleHeader />
			<Card>
				<div className="mb-[18px] flex flex-wrap gap-3">
					<Skeleton height={44} width={320} className="max-w-full" />
					<Skeleton height={44} width={110} />
					<Skeleton height={44} width={110} />
				</div>
				<table
					aria-hidden="true"
					className="w-full border-separate border-spacing-0 max-app-md:[&_tr>*:nth-child(n+4)]:hidden max-app-sm:[&_tr>*:first-child]:hidden"
				>
					<thead>
						<tr>
							{["", "Person", "Stage", "Last contact", "Vision meetings", "Ministry"].map((label) => (
								<th
									key={label}
									className="border-b border-line px-3.5 pb-3 text-left text-sm font-normal text-text-3 first:w-9"
								>
									{label}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{[60, 72, 55, 66, 50, 62].map((width) => (
							<tr key={width} className="last:[&>td]:border-0 [&>td]:border-b [&>td]:border-line [&>td]:p-3.5">
								<td>
									<Skeleton height={18} width={18} />
								</td>
								<td>
									<div className="flex items-center gap-3">
										<Skeleton shape="circle" height={32} width={32} />
										<div className="flex flex-1 flex-col gap-1.5">
											<Skeleton height={12} width={`${width}%`} />
											<Skeleton height={10} width={`${width - 25}%`} />
										</div>
									</div>
								</td>
								<td>
									<Skeleton height={22} width={90} className="rounded-pill" />
								</td>
								<td>
									<Skeleton height={12} width={50} />
								</td>
								<td>
									<Skeleton height={12} width={30} />
								</td>
								<td>
									<Skeleton height={22} width={70} />
								</td>
							</tr>
						))}
					</tbody>
				</table>
				<span role="status" className="mt-3.5 text-center text-xs text-text-3">
					Loading people
				</span>
			</Card>
		</div>
	);
}
