import { Card, PageHeader, StatePanel } from "@everyfield/ui/controls";
import { OriginalEditor } from "./original.tsx";
import type { OriginalPage } from "./server.ts";

export function OriginalScreen({ page }: { page: OriginalPage }) {
	const title = page.kind === "form" && page.draft ? `Edit ${page.draft.title || "article"}` : "New article";
	return (
		<div className="mx-auto flex w-full max-w-[880px] flex-col gap-6 pb-10">
			<PageHeader
				title={title}
				breadcrumb={[
					{ label: "Wiki", href: "/wiki" },
					{ label: page.kind === "form" && page.draft ? "Edit" : "New article" },
				]}
				subtitle={`This article belongs to ${page.organizationName}`}
			/>
			{page.kind === "form" ? (
				<OriginalEditor
					organizationId={page.organizationId}
					organizationName={page.organizationName}
					sections={page.sections}
					draft={page.draft}
				/>
			) : (
				<Card>
					<StatePanel tone="lock" title="You cannot write articles" headingLevel="h2">
						Only {page.organizationName}&apos;s Owners and Admins can write articles.
					</StatePanel>
				</Card>
			)}
		</div>
	);
}
