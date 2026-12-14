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
	InsightCard,
	InsightPill,
	InsightText,
	InsightTitle,
	PageHeader,
	StatePanel,
} from "@everyfield/ui/controls";
import {
	articlePath,
	humanCredit,
	phaseLabel,
	stepsAround,
	type Step,
	wikiSectionName,
} from "@everyfield/contracts/wiki";

import { Icon } from "@everyfield/ui/foundations";
import Link from "next/link";
import {
	ArticleColumns,
	ArticleSession,
	ArticleTools,
	Meter,
	OrderSettingsButton,
	ReadStatus,
	SourceBar,
	WikiSearchButton,
} from "./client.tsx";
import { FixedFrame } from "../../components/frame/FixedFrame.tsx";
import { FRAME, SOURCE_BAR_GAP } from "./layout.ts";
import { WikiEditor } from "./editor.tsx";
import { ReadOnlySteps } from "./steps-editor.tsx";
import { ArticleFeedback } from "./feedback.tsx";
import { OriginalBadge } from "./badge.tsx";
import { WikiSharingCard } from "./prompt-card.tsx";
import type { OrganizationArticles } from "@everyfield/contracts/wiki";
import { type ArticleVersion, articleBlocks, editPath, percentLabel, type Listed } from "./model.ts";
import { ArticleBody } from "./prose.tsx";
import { SuggestedTasks } from "../tasks/Suggested.tsx";
import type { WikiPageData } from "./server.ts";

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
			className={`group flex items-center gap-2 rounded-md border border-line bg-surface px-4 py-3 transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${next ? "flex-row-reverse text-right app-sm:col-start-2" : ""}`}
		>
			<Icon
				icon={next ? ArrowRight01Icon : ArrowLeft01Icon}
				size={22}
				className="flex-none text-text-3 group-hover:text-ink"
			/>
			<span className="min-w-0">
				<span className="block text-sm text-text-3">{next ? "Next" : "Previous"}</span>
				{step.group ? <span className="mt-0.5 block text-sm text-text-2">{step.group}</span> : null}
				<span className="block text-sm font-medium text-ink">{step.title}</span>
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

type ScreenProps = { data: WikiPageData; source: string | null };

export function WikiScreen(props: ScreenProps) {
	return <WikiPage {...props} />;
}

function WikiPage({ data, source, backdrop = false }: ScreenProps & { backdrop?: boolean }) {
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
	const resume = article?.article.body && !data.editing ? data.resume : null;
	const editLink =
		data.editorName && article ? (
			<Button asChild variant="outline" size="sm">
				<Link href={editPath(article.article.slug)}>Edit article</Link>
			</Button>
		) : null;
	const breadcrumb = article
		? [
				{ label: "Wiki", href: "/wiki" },
				...(phase != null ? [{ label: phaseLabel(phase) }] : []),
				data.editing
					? { label: article.article.title, href: articlePath(article.article.slug) }
					: { label: article.article.title },
				...(data.editing ? [{ label: "Edit" }] : []),
			]
		: undefined;
	const back = article ? (
		<Button asChild variant="outline" size="sm">
			<Link href={articlePath(article.article.slug)}>Back to article</Link>
		</Button>
	) : null;
	const editorSubtitle = data.editorName ? `This version belongs to ${data.editorName}` : "Organization version";
	if (data.editing && article && data.draft && !data.draftLost && !data.missing)
		return (
			<WikiEditor
				reader={
					article.article.body && !article.block ? (
						<WikiPage data={{ ...data, editing: false, draft: null }} source={source} backdrop />
					) : null
				}
				breadcrumb={breadcrumb}
				back={back}
				subtitle={editorSubtitle}
				title={article.article.title}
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
		);
	const header = (
		<PageHeader
			title={title}
			className={article ? "min-[1280px]:[&>div>p]:leading-5" : undefined}
			size={data.editing ? "default" : "xl"}
			breadcrumb={breadcrumb}
			subtitle={
				data.editing ? (
					editorSubtitle
				) : article ? (
					<ReadStatus credit={credit} version={article.version} />
				) : (
					`${data.readCount} of ${data.articleCount} articles read`
				)
			}
			actions={
				article ? (
					<>
						{!data.editing ? <WikiSearchButton /> : null}
						{data.editing ? (
							back
						) : (
							<>
								{article.sources.length ? null : editLink}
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
						admin={editLink}
						adminLabel={data.editorName ?? undefined}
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
				sidebar={
					resume ? (
						<InsightCard size="sm" className="min-h-0">
							<InsightPill icon={BookOpen01Icon}>Continue reading</InsightPill>
							<InsightTitle size="sm" className="mt-3.5 text-[20px]">
								<Link href={articlePath(resume.slug)}>{resume.title}</Link>
							</InsightTitle>
							<InsightText>{percentLabel(resume.observedFraction)}</InsightText>
						</InsightCard>
					) : null
				}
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
							counted={article?.article.completed}
						/>
					) : data.articleCount ? (
						<Meter
							label="Articles read"
							done={data.readCount}
							total={data.articleCount}
							counted={article?.article.completed}
						/>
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
						<div id="wiki-article" className="rounded-card bg-surface px-6 py-9 shadow-card max-app-sm:px-4 sm:px-11">
							{article.article.originalBy ? (
								<div className="mx-auto mb-6 flex max-w-[700px] flex-col gap-2 border-b border-line pb-5">
									<div className="flex flex-wrap items-center gap-2 text-sm text-text-2">
										<OriginalBadge by={article.article.originalBy} />
										<span>{wikiSectionName(article.article.sectionKey)}</span>
									</div>
									{article.article.excerpt ? <p className="text-text-2">{article.article.excerpt}</p> : null}
								</div>
							) : null}
							<ArticleBody
								className="[&>p:first-child]:text-[18px] [&>p:first-child]:text-ink"
								contentType={article.article.contentType}
								body={article.article.body}
							/>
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
							{steps && (steps.previous || steps.next) ? (
								<nav
									aria-label="More articles"
									className="mt-6 grid gap-3 border-t border-line pt-5 app-sm:grid-cols-2"
								>
									{steps.previous ? <StepCard step={steps.previous} direction="previous" /> : null}
									{steps.next ? <StepCard step={steps.next} direction="next" /> : null}
								</nav>
							) : null}
						</div>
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
			backdrop={backdrop}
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
