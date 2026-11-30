import { createElement as h, Fragment, type ComponentType, type ReactNode } from "react";
import { parseMarkdown, type Align, type Inline } from "../../../components/markdown.ts";

const CODE = "rounded-sm bg-surface-2 px-1 py-0.5 font-mono text-[0.9em] text-ink";
const LINK = "text-ink underline decoration-green-500 decoration-2 underline-offset-[3px]";
export const PRE =
	"px-3 pb-3 font-mono text-sm leading-[1.5] whitespace-pre-wrap text-ink [overflow-wrap:anywhere]";
const HEADING = "font-body text-md font-semibold text-ink";
const CELL = "border-b border-line px-2 py-1.5 align-top break-words first:pl-0 last:pr-0";
const ALIGN = { left: "text-left", center: "text-center", right: "text-right" } as const;

function pieces(parts: Inline[]): ReactNode[] {
	return parts.map((part, key) => {
		switch (part.kind) {
			case "text":
				return h(Fragment, { key }, part.text);
			case "strong":
				return h("strong", { key, className: "font-medium text-ink" }, ...pieces(part.children));
			case "em":
				return h("em", { key }, ...pieces(part.children));
			case "code":
				return h("code", { key, className: CODE }, part.text);
			case "link":
				return h(
					"a",
					{
						key,
						href: part.href,
						className: LINK,
						...(part.external ? { target: "_blank", rel: "noopener noreferrer" } : {}),
					},
					...pieces(part.children),
				);
		}
	});
}

export type CodeView = ComponentType<{ text: string }>;

const PlainCode: CodeView = ({ text }) =>
	h("pre", { className: `rounded-md bg-surface-2 pt-3 ${PRE}`, "data-code-block": "" }, h("code", null, text));

const cell = (tag: "th" | "td", align: Align, content: Inline[], key: number) =>
	h(
		tag,
		{ key, className: `${CELL} ${ALIGN[align ?? "left"]}${tag === "th" ? " font-medium text-ink" : ""}` },
		...pieces(content),
	);

export function renderMarkdown(text: string, open = false, Code: CodeView = PlainCode): ReactNode[] {
	return parseMarkdown(text, open).map((block, key) => {
		switch (block.kind) {
			case "paragraph":
				return h(
					"p",
					{ key },
					...block.lines.map((line, n) => h("span", { key: n }, n ? h("br") : null, ...pieces(line))),
				);
			case "list":
				return h(
					block.ordered ? "ol" : "ul",
					{
						key,
						className: `${block.ordered ? "list-decimal" : "list-disc"} flex flex-col gap-1 pl-5 marker:text-text-3`,
					},
					...block.items.map((item, n) => h("li", { key: n }, ...pieces(item))),
				);
			case "heading":
				return h(block.level <= 2 ? "h3" : "h4", { key, className: HEADING }, ...pieces(block.children));
			case "table":
				return h(
					"div",
					{ key, className: "max-w-full overflow-x-auto" },
					h(
						"table",
						{ className: "w-full border-collapse text-sm" },
						h(
							"thead",
							null,
							h(
								"tr",
								null,
								block.head.map((content, n) => cell("th", block.align[n] ?? null, content, n)),
							),
						),
						h(
							"tbody",
							null,
							block.rows.map((row, r) =>
								h(
									"tr",
									{ key: r },
									row.map((content, n) => cell("td", block.align[n] ?? null, content, n)),
								),
							),
						),
					),
				);
			case "code":
				return h(Code, { key, text: block.text });
		}
	});
}
