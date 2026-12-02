import { Prose, WikiDiagram } from "@everyfield/ui/display";
import { diagramSummary } from "@everyfield/contracts/wiki";
import { HEADING_STOP } from "./layout.ts";
import { articleBlocks, calloutParagraphs, inlineParts, listItem, type Block, type Inline } from "./model.ts";

function InlineText({ text }: { text: string }) {
	const parts = inlineParts(text);
	return (
		<>
			{parts.map((part, index) => (
				<Piece key={index} part={part} />
			))}
		</>
	);
}

function Piece({ part }: { part: Inline }) {
	if (part.kind === "strong") return <strong className="font-medium text-ink">{part.text}</strong>;
	if (part.kind === "em") return <em>{part.text}</em>;
	if (part.kind === "link") return <a href={part.href}>{part.text}</a>;
	return part.text;
}

function Paragraphs({ text }: { text: string }) {
	return calloutParagraphs(text).map((paragraph, index) => (
		<p key={index}>
			<InlineText text={paragraph} />
		</p>
	));
}

function Item({ text }: { text: string }) {
	const item = listItem(text);
	if (!item.check)
		return (
			<li>
				<InlineText text={text} />
			</li>
		);
	return (
		<li className="relative list-none">
			<span
				aria-hidden="true"
				className={`absolute top-[0.4em] -left-[22px] grid size-[0.9em] place-items-center rounded-xs ${item.check === "done" ? "bg-ink text-on-ink" : "shadow-[inset_0_0_0_1.5px_var(--ef-text-3)]"}`}
			>
				{item.check === "done" ? (
					<svg viewBox="0 0 12 12" className="size-[0.75em]">
						<path
							d="M2.5 6.2 4.9 8.5 9.5 3.6"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
						/>
					</svg>
				) : null}
			</span>
			{item.check === "done" ? <span className="sr-only">Done: </span> : null}
			<InlineText text={item.text} />
		</li>
	);
}

const TABLE_LINES =
	"[&_td]:border [&_td]:border-line [&_td]:px-2.5 [&_td]:py-1.5 [&_th]:border [&_th]:border-line [&_th]:px-2.5 [&_th]:py-1.5 [&_table]:w-full [&_table]:border-collapse max-sm:[&_table]:text-[14px] max-sm:[&_table]:leading-[1.5] max-sm:[&_td]:px-2 max-sm:[&_th]:px-2";

function ArticleBlock({ block }: { block: Block }) {
	if (block.kind === "heading") {
		const Tag = block.level === 3 ? "h3" : "h2";
		return <Tag id={block.id}>{block.text}</Tag>;
	}
	if (block.kind === "quote")
		return (
			<blockquote>
				<InlineText text={block.text} />
			</blockquote>
		);
	if (block.kind === "list") {
		const Tag = block.ordered ? "ol" : "ul";
		return (
			<Tag>
				{block.items.map((item, itemIndex) => (
					<Item key={itemIndex} text={item} />
				))}
			</Tag>
		);
	}
	if (block.kind === "table")
		return (
			<div className="my-4 overflow-x-auto">
				<table>
					<tbody>
						{block.rows.map((row, rowIndex) => (
							<tr key={rowIndex}>
								{row.map((cell, cellIndex) => (
									<td key={cellIndex}>
										<InlineText text={cell} />
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>
		);
	if (block.kind === "code")
		return (
			<pre
				tabIndex={0}
				className="my-5 max-w-full overflow-x-auto rounded-card border border-line bg-surface-2 px-4 py-3.5 font-mono text-[13.5px] leading-[1.6] text-ink"
			>
				<code>{block.text}</code>
			</pre>
		);
	if (block.kind === "diagram") return <WikiDiagram diagram={block.diagram} summary={diagramSummary(block.diagram)} />;
	if (block.kind === "callout")
		return (
			<aside role="note" className="my-5 rounded-card bg-surface-2 px-5 py-4">
				{block.label ? <p className="mb-1 font-medium text-ink">{block.label}</p> : null}
				<Paragraphs text={block.text} />
			</aside>
		);
	return (
		<p>
			<InlineText text={block.text} />
		</p>
	);
}

export function ArticleBlocks({
	blocks,
	size,
	className = "",
}: {
	blocks: readonly Block[];
	size?: "md" | "sm" | "excerpt";
	className?: string;
}) {
	return (
		<Prose size={size} className={`${className} ${HEADING_STOP} ${TABLE_LINES}`}>
			{blocks.map((block, index) => (
				<ArticleBlock key={block.kind === "heading" ? block.id : index} block={block} />
			))}
		</Prose>
	);
}

export function ArticleBody({
	contentType,
	body,
	size,
	className = "",
}: {
	contentType: string;
	body: string;
	size?: "md" | "sm" | "excerpt";
	className?: string;
}) {
	return <ArticleBlocks blocks={articleBlocks(contentType, body)} size={size} className={className} />;
}
