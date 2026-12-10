import { Card, CardHeader, CardHeading, CardTitle, IntentLink, StatePanel } from "@everyfield/ui/controls";
import type { MinistryDocuments } from "@everyfield/domain/documents";

const templateHref = {
	library: (id: string) => `/documents?template=${id}#selected-template`,
	church: (id: string) => `/documents/church?template=${id}`,
};

export function DocumentsCard({ documents }: { documents: MinistryDocuments | null }) {
	return (
		<Card as="section" aria-labelledby="ministry-documents">
			<CardHeader>
				<CardHeading>
					<CardTitle id="ministry-documents" size="sm">
						Documents
					</CardTitle>
				</CardHeading>
			</CardHeader>
			{documents === null ? (
				<StatePanel tone="error" title="The documents did not load" headingLevel="h3">
					Nothing was changed. Reload the page in a moment.
				</StatePanel>
			) : documents.templates.length === 0 && documents.documents.length === 0 ? (
				<p className="text-text-2">No templates are matched to this ministry.</p>
			) : (
				<div className="flex flex-col gap-4">
					<Group
						title="Templates"
						links={documents.templates.map((t) => ({
							key: t.id,
							name: t.name,
							href: templateHref[t.opensIn](t.id),
						}))}
					/>
					<Group
						title="Your church's documents"
						links={documents.documents.map((d) => ({ key: d.id, name: d.title, href: `/documents/church/${d.id}` }))}
					/>
				</div>
			)}
			<p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-ink [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:no-underline">
				<IntentLink href="/documents">Documents library</IntentLink>
				<IntentLink href="/documents/church">Church documents</IntentLink>
			</p>
		</Card>
	);
}

function Group({ title, links }: { title: string; links: { key: string; name: string; href: string }[] }) {
	if (links.length === 0) return null;
	return (
		<section aria-label={title} className="flex flex-col gap-1">
			<h3 className="section-label font-sans text-text-3">{title}</h3>
			<ul className="flex flex-col divide-y divide-line">
				{links.map(({ key, name, href }) => (
					<li key={key}>
						<IntentLink
							href={href}
							className="-mx-2 block rounded-sm px-2 py-2.5 font-medium wrap-anywhere text-ink hover:bg-surface-sunken"
						>
							{name}
						</IntentLink>
					</li>
				))}
			</ul>
		</section>
	);
}
