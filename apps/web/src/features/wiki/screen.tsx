import {
	ArrowLeft01Icon,
	ArrowRight01Icon,
	BookOpen01Icon,
	PencilEdit02Icon,
	SortingIcon,
} from "@hugeicons/core-free-icons";
import {
	Button,
	CalloutLabel,
	CalloutText,
	CalloutTitle,
	Card,
	EmptyState,
	PageHeader,
	StatePanel,
} from "@everyfield/ui/controls";
import { articlePath, humanCredit, PHASE_NAME, stepsAround, type Step } from "@everyfield/contracts/wiki";
import { Icon } from "@everyfield/ui/foundations";
import Link from "next/link";
import {
	ArticleColumns,
	ArticleSession,
	ArticleTools,
	OrderSettingsButton,
	ReadStatus,
	SourceBar,
	WikiSearchButton,
} from "./client.tsx";
import { FixedFrame } from "../../components/frame/FixedFrame.tsx";
import { FRAME, HEADER_GAP, SOURCE_BAR_GAP } from "./layout.ts";
import { WikiEditor } from "./editor.tsx";
import { ReadOnlySteps } from "./steps-editor.tsx";
import { ArticleFeedback } from "./feedback.tsx";
import { OriginalBadge } from "./badge.tsx";
import { WikiSharingCard } from "./prompt-card.tsx";
import { sectionLabel } from "./model.ts";
import type { OrganizationArticles } from "@everyfield/contracts/wiki";
import { type ArticleVersion, articleBlocks, editPath, percentLabel, type Listed } from "./model.ts";
import { ArticleBody } from "./prose.tsx";
import { SuggestedTasks } from "../tasks/Suggested.tsx";
import type { WikiPageData } from "./server.ts";

function Meter({ label, done, total }: { label: string; done: number; total: number }) {
	const width = total === 0 ? 0 : Math.round((done / total) * 100);
	return (
		<div className="rounded-md bg-surface-2 p-3.5">
			<div className="flex items-center justify-between gap-3 text-sm">
				<span className="text-text-2">{label}</span>
				<span className="font-medium text-ink">
					{done} of {total}
				</span>
			</div>
			<div
				className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface"
				role="progressbar"
				aria-valuemin={0}
				aria-valuemax={total}
				aria-valuenow={done}
				aria-label={label}
			>
				<div className="h-full bg-ink" style={{ width: `${width}%` }} />
			</div>
		</div>
	);
}

function ArticleList({ title, articles }: { title: string; articles: Listed[] }) {
	if (!articles.length) return null;
	return (
		<section className="mt-8">
			<h2 className="mb-3 font-title text-[22px] tracking-[-0.02em] text-ink">{title}</h2>
			<ul className="flex flex-col gap-2">
				{articles.map((article) => (
					<li key={article.articleId}>
						<Link
							href={articlePath(article.slug)}
							className="block rounded-md bg-surface px-4 py-3 shadow-card hover:bg-surface-2"
						>
							<span className="flex flex-wrap items-center gap-x-2 gap-y-1">
								<span className="font-medium text-ink">{article.title}</span>
								{article.originalBy ? <OriginalBadge by={article.originalBy} /> : null}
							</span>
							<span className="mt-1 block text-sm text-text-2">
								{article.section ? `${article.section} · ` : ""}
								{article.completed ? "Read" : percentLabel(article.observedFraction)}
								{article.updated ? (
									<>
										{" · "}
										<span className="font-medium text-ink">Updated since you read it</span>
									</>
								) : null}
								{article.excerpt ? ` · ${article.excerpt}` : ""}
							</span>
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}

const STATE_LABEL = { published: "Published", draft: "Draft", hide: "Hidden" } as const;

function OwnArticles({ own }: { own: OrganizationArticles }) {
	const mine = own.articles.filter((article) => article.original);
	const name = own.organizationName;
	return (
		<Card as="section" aria-labelledby="own-articles-title" className="mb-8">
			<div className="flex flex-wrap items-start gap-x-4 gap-y-3">
				<div className="min-w-0 flex-1 basis-64">
					<h2 id="own-articles-title" className="font-title text-[22px] tracking-[-0.02em] text-ink">
						{name}&apos;s articles
					</h2>
					{own.canWrite ? null : (
						<p className="mt-1 text-text-2">Only {name}&apos;s Owners and Admins can write articles.</p>
					)}
				</div>
				{own.canWrite ? (
					<Button asChild variant="primary" icon={PencilEdit02Icon}>
						<Link href="/wiki/new">Write a new article</Link>
					</Button>
				) : null}
			</div>
			{mine.length ? (
				<ul className="mt-4 flex flex-col">
					{mine.map((article) => (
						<li key={article.articleId} className="border-t border-line first:border-t-0">
							<Link
								href={own.canWrite ? editPath(article.slug) : articlePath(article.slug)}
								className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 hover:text-ink"
							>
								<span className="min-w-0 flex-1 font-medium text-ink">{article.title}</span>
								<span className="text-sm text-text-2">
									{article.phase == null ? "No phase yet" : `Phase ${article.phase}`}
									{" · "}
									{STATE_LABEL[article.state]}
								</span>
							</Link>
						</li>
					))}
				</ul>
			) : own.canWrite ? (
				<p className="mt-4 text-text-2">
					No articles of your own yet. Write one to share your own guidance and suggested tasks with your church plants.
				</p>
			) : null}
		</Card>
	);
}

function StepCard({ step, direction }: { step: Step; direction: "previous" | "next" }) {
	const next = direction === "next";
	return (
		<Link
			href={step.href}
			className={`group flex items-center gap-4 rounded-card bg-surface p-5 shadow-card transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${next ? "flex-row-reverse text-right app-sm:col-start-2" : ""}`}
		>
			<Icon
				icon={next ? ArrowRight01Icon : ArrowLeft01Icon}
				size={22}
				className="flex-none text-text-3 group-hover:text-ink"
			/>
			<span className="min-w-0">
				<span className="block text-sm text-text-3">{next ? "Next" : "Previous"}</span>
				{step.group ? <span className="mt-0.5 block text-sm text-text-2">{step.group}</span> : null}
				<span className="mt-1 block font-title text-[20px] leading-tight tracking-[-0.02em] text-ink">
					{step.title}
				</span>
			</span>
		</Link>
	);
}

function OrderPrompt({ fallback }: { fallback: ArticleVersion | null }) {
	return (
		<Card variant="callout" tone="amber" className="mb-6">
			<CalloutLabel tone="amber" icon={SortingIcon}>
				Order needed
			</CalloutLabel>
			<CalloutTitle>Choose which church version comes first</CalloutTitle>
			<CalloutText>
				More than one sending church published its own version of this article. Until you choose an order, everyone
				reads the {fallback?.kind === "network" ? "network version" : "global version"} below.
			</CalloutText>
			<div className="mt-4">
				<OrderSettingsButton>Choose the order</OrderSettingsButton>
			</div>
		</Card>
	);
}

export function WikiScreen({ data, source }: { data: WikiPageData; source: string | null }) {
	const article = data.article;
	const headings =
		!data.editing && article?.article.body
			? articleBlocks(article.article.contentType, article.article.body).flatMap((block) =>
					block.kind === "heading" ? [{ id: block.id, label: block.text, level: block.level }] : [],
				)
			: [];
	const title = data.editing ? `Edit ${article?.article.title ?? "article"}` : (article?.article.title ?? "Wiki");
	const phase = article?.article.phase;
	const credit = article && !article.version ? humanCredit(article.article.credit) : null;
	const fixed = !data.editing;
	const header = (
		<PageHeader
			className={fixed ? HEADER_GAP : undefined}
			title={title}
			size={article ? "default" : "xl"}
			breadcrumb={
				article
					? [
							{ label: "Wiki", href: "/wiki" },
							...(phase != null ? [{ label: PHASE_NAME[phase] ?? `Phase ${phase}` }] : []),
							data.editing
								? { label: article.article.title, href: articlePath(article.article.slug) }
								: { label: article.article.title },
							...(data.editing ? [{ label: "Edit" }] : []),
						]
					: undefined
			}
			subtitle={
				data.editing ? (
					data.editorName ? (
						`This version belongs to ${data.editorName}`
					) : (
						"Organization version"
					)
				) : article ? (
					<ReadStatus credit={credit} version={article.version} />
				) : (
					`${data.readCount} of ${data.articleCount} articles read`
				)
			}
			actions={
				article ? (
					<>
						<WikiSearchButton />
						{data.editing ? (
							<Button asChild variant="outline">
								<Link href={articlePath(article.article.slug)}>Back to article</Link>
							</Button>
						) : (
							<>
								{data.editorName ? (
									<Button asChild variant="outline">
										<Link href={editPath(article.article.slug)}>Edit article</Link>
									</Button>
								) : null}
								<ArticleTools />
							</>
						)}
					</>
				) : (
					<WikiSearchButton />
				)
			}
		/>
	);
	const steps = article && !data.editing ? stepsAround(data.tree, article.article.articleId) : null;
	const frame = (
		<FixedFrame fixed={fixed} className={FRAME}>
			{header}
			{article && article.sources.length && !data.editing ? (
				<div className={SOURCE_BAR_GAP}>
					<SourceBar
						sources={article.sources}
						currentId={article.currentSourceId}
						preferredId={article.preferredSourceId}
						defaultId={article.defaultSourceId}
						personal={article.personal}
						fallbackFrom={article.fallbackFrom}
						plantName={article.plantName}
						canOrder={article.canOrder}
						order={article.order}
					/>
				</div>
			) : null}
			<ArticleColumns
				fixed={fixed}
				phases={data.tree.phases}
				more={data.tree.more}
				currentId={article?.article.articleId}
				headings={headings}
				meter={
					data.phaseRead ? (
						<Meter
							label={`Phase ${data.phaseRead.phase} read`}
							done={data.phaseRead.done}
							total={data.phaseRead.total}
						/>
					) : data.articleCount ? (
						<Meter label="Articles read" done={data.readCount} total={data.articleCount} />
					) : null
				}
			>
				{data.missing ? (
					<Card>
						<StatePanel tone="lock" title="This article is not available" headingLevel="h2">
							It is not in the wiki you can read. Pick another article from the list.
						</StatePanel>
					</Card>
				) : data.editing && data.draftLost ? (
					<Card>
						<StatePanel
							tone="error"
							title="We could not open the editor"
							headingLevel="h2"
							actions={
								article ? (
									<Button asChild>
										<Link href={editPath(article.article.slug)}>Try again</Link>
									</Button>
								) : undefined
							}
						>
							This is a loading problem. Try again in a moment.
						</StatePanel>
					</Card>
				) : data.editing && article && data.draft ? (
					<WikiEditor
						articleId={article.article.articleId}
						slug={article.article.slug}
						organizationId={data.draft.organizationId}
						revision={data.draft.revision}
						state={data.draft.state}
						initialBody={data.draft.initialBody}
						initialContentType={data.draft.initialContentType}
						baselineBody={data.draft.baselineBody}
						baselineContentType={data.draft.baselineContentType}
						steps={data.draft.steps}
					/>
				) : data.editing ? (
					<>
						<Card>
							<StatePanel tone="lock" title="You cannot edit this article" headingLevel="h2">
								An Owner or Admin of this organization can edit it.
							</StatePanel>
						</Card>
						{data.readOnlySteps ? <ReadOnlySteps view={data.readOnlySteps} /> : null}
					</>
				) : article?.block === "order" ? (
					<Card>
						<StatePanel tone="neutral" title="Choose a source order" headingLevel="h2">
							This church has more than one Wiki source. An Owner or Admin sets the order before a source can be chosen
							for you. You can still open a named source above.
						</StatePanel>
					</Card>
				) : article?.block === "hidden" ? (
					<Card>
						<StatePanel tone="lock" title="This source is hidden" headingLevel="h2">
							The article text stays hidden. Choose another source to read a published version.
						</StatePanel>
					</Card>
				) : article?.block === "denied" ? (
					<Card>
						<StatePanel tone="lock" title="You cannot read this source" headingLevel="h2">
							Your account does not include this version. Choose another source, or go back to your preferred one.
						</StatePanel>
					</Card>
				) : article?.article.body ? (
					<>
						{article.orderPrompt ? <OrderPrompt fallback={article.version} /> : null}
						<div id="wiki-article" className="rounded-card bg-surface px-6 py-8 shadow-card max-app-sm:px-4 sm:px-11">
							{article.article.originalBy ? (
								<div className="mx-auto mb-6 flex max-w-[700px] flex-col gap-2 border-b border-line pb-5">
									<div className="flex flex-wrap items-center gap-2 text-sm text-text-2">
										<OriginalBadge by={article.article.originalBy} />
										<span>{sectionLabel(article.article.sectionKey)}</span>
									</div>
									{article.article.excerpt ? <p className="text-text-2">{article.article.excerpt}</p> : null}
								</div>
							) : null}
							<ArticleBody contentType={article.article.contentType} body={article.article.body} />
							{article.suggestions ? <SuggestedTasks data={article.suggestions} /> : null}
							{data.feedback ? (
								<ArticleFeedback articleId={article.article.articleId} vote={data.feedback.vote} />
							) : null}
							{article.related.length ? (
								<section className="mx-auto mt-8 max-w-[700px]">
									<h2 className="mb-3 font-title text-[22px] tracking-[-0.02em] text-ink">Related</h2>
									<ul className="flex flex-col gap-1">
										{article.related.map((item) => (
											<li key={item.articleId}>
												<Link
													href={item.href}
													className="text-ink underline decoration-green-500 decoration-2 underline-offset-[3px]"
												>
													{item.title}
												</Link>
											</li>
										))}
									</ul>
								</section>
							) : null}
						</div>
						{steps && (steps.previous || steps.next) ? (
							<nav aria-label="More articles" className="mt-6 grid gap-4 app-sm:grid-cols-2">
								{steps.previous ? <StepCard step={steps.previous} direction="previous" /> : null}
								{steps.next ? <StepCard step={steps.next} direction="next" /> : null}
							</nav>
						) : null}
					</>
				) : (
					<>
						{data.prompts.map((prompt) => (
							<WikiSharingCard key={prompt.organizationId} prompt={prompt} className="mb-6" />
						))}
						{data.own ? <OwnArticles own={data.own} /> : null}
						{!data.tree.phases.length && !data.tree.more.length ? (
							<Card>
								<EmptyState icon={BookOpen01Icon} title="No articles yet">
									Published wiki articles will show up here.
								</EmptyState>
							</Card>
						) : null}
						<ArticleList title="Continue reading" articles={data.resume ? [data.resume] : []} />
						<ArticleList title="Recent" articles={data.recent} />
						<ArticleList title="Bookmarks" articles={data.bookmarks} />
						<ArticleList title="Suggested" articles={data.recommended} />
					</>
				)}
			</ArticleColumns>
		</FixedFrame>
	);
	return article && !data.editing ? (
		<ArticleSession
			key={article.article.articleId}
			articleId={article.article.articleId}
			slug={article.article.slug}
			source={source}
			readingRevision={article.readingRevision}
			plantId={article.plantId}
			bookmarked={article.article.bookmarked}
			observedFraction={article.article.observedFraction}
			completed={article.article.completed}
			updated={article.article.updatedLabel}
		>
			{frame}
		</ArticleSession>
	) : (
		frame
	);
}
