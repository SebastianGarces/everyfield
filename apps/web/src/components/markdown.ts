import { safeLinkAddress } from "@everyfield/contracts/common";

export type Inline =
	| { kind: "text"; text: string }
	| { kind: "strong"; children: Inline[] }
	| { kind: "em"; children: Inline[] }
	| { kind: "code"; text: string }
	| { kind: "link"; href: string; external: boolean; children: Inline[] };

export type Align = "left" | "center" | "right" | null;

export type Block =
	| { kind: "paragraph"; lines: Inline[][] }
	| { kind: "list"; ordered: boolean; items: Inline[][] }
	| { kind: "heading"; level: number; children: Inline[] }
	| { kind: "table"; align: Align[]; head: Inline[][]; rows: Inline[][][] }
	| { kind: "code"; text: string };

export function safeHref(raw: string): { href: string; external: boolean } | null {
	const external = safeLinkAddress(raw);
	if (external !== null) return { href: external, external: true };
	const href = raw.trim();
	if (href.startsWith("/") && !href.startsWith("//") && !/[\\\u0000- \u007f-\u009f]/.test(href))
		return { href, external: false };
	return null;
}

const ESCAPABLE = "\\`*[]()_";

function parseInline(text: string, open = false): Inline[] {
	const out: Inline[] = [];
	let buffer = "";
	const flush = () => {
		if (buffer) out.push({ kind: "text", text: buffer });
		buffer = "";
	};
	let i = 0;
	while (i < text.length) {
		const c = text.charAt(i);
		if (c === "\\" && i + 1 < text.length && ESCAPABLE.includes(text.charAt(i + 1))) {
			buffer += text[i + 1];
			i += 2;
			continue;
		}
		if (c === "`") {
			const end = text.indexOf("`", i + 1);
			if (end > i + 1) {
				flush();
				out.push({ kind: "code", text: text.slice(i + 1, end) });
				i = end + 1;
				continue;
			}
			if (end === -1 && open) {
				flush();
				const rest = text.slice(i + 1);
				if (rest) out.push({ kind: "code", text: rest });
				return out;
			}
		} else if (c === "*" && text[i + 1] === "*") {
			const end = text.indexOf("**", i + 2);
			if (end > i + 2) {
				flush();
				out.push({ kind: "strong", children: parseInline(text.slice(i + 2, end), false) });
				i = end + 2;
				continue;
			}
			if (end === -1 && open) {
				flush();
				const rest = text.slice(i + 2);
				if (rest.trim()) out.push({ kind: "strong", children: parseInline(rest, true) });
				return out;
			}
		} else if (c === "*") {
			if (open && i === text.length - 1) return (flush(), out);
			const after = text.charAt(i + 1);
			if (after && !/\s/.test(after) && after !== "*") {
				let end = i + 1;
				while ((end = text.indexOf("*", end + 1)) !== -1 && (/\s/.test(text.charAt(end - 1)) || text[end + 1] === "*"));
				if (end > i + 1) {
					flush();
					out.push({ kind: "em", children: parseInline(text.slice(i + 1, end), false) });
					i = end + 1;
					continue;
				}
				if (end === -1 && open) {
					flush();
					out.push({ kind: "em", children: parseInline(text.slice(i + 1), true) });
					return out;
				}
			}
		} else if (c === "[") {
			const close = text.indexOf("](", i + 1);
			if (close > i + 1) {
				const end = text.indexOf(")", close + 2);
				if (end !== -1) {
					const label = text.slice(i + 1, close);
					const safe = safeHref(text.slice(close + 2, end));
					if (safe) {
						flush();
						out.push({ kind: "link", ...safe, children: parseInline(label, false) });
					} else buffer += text.slice(i, end + 1);
					i = end + 1;
					continue;
				}
				if (open) {
					flush();
					out.push(...parseInline(text.slice(i + 1, close), true));
					return out;
				}
			} else if (open && text.indexOf("]", i + 1) === -1) {
				flush();
				out.push(...parseInline(text.slice(i + 1), true));
				return out;
			} else if (open && text.indexOf("]", i + 1) === text.length - 1) {
				flush();
				out.push(...parseInline(text.slice(i + 1, -1), true));
				return out;
			}
		}
		buffer += c;
		i++;
	}
	flush();
	return out;
}

const BULLET = /^\s{0,3}[-*•]\s+(.*)$/;
const NUMBER = /^\s{0,3}\d{1,3}[.)]\s+(.*)$/;
const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const FENCE = /^( {0,3})(`{3,}|~{3,})[^`]*$/;
const DELIMITER = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
const PARTIAL_DELIMITER = /^ {0,3}(?:\|[ \t:|-]*)?$/;

function cells(line: string): string[] {
	const parts: string[] = [];
	let cell = "";
	const row = line.trim().replace(/^\|/, "");
	for (let i = 0; i < row.length; i++) {
		const c = row.charAt(i);
		if (c === "\\" && row[i + 1] === "|") {
			cell += "|";
			i++;
		} else if (c === "|") {
			parts.push(cell.trim());
			cell = "";
		} else cell += c;
	}
	if (cell.trim() || !row.endsWith("|")) parts.push(cell.trim());
	return parts;
}

const alignOf = (cell: string): Align =>
	cell.startsWith(":") ? (cell.endsWith(":") ? "center" : "left") : cell.endsWith(":") ? "right" : null;

const startsBlock = (line: string) => HEADING.test(line) || FENCE.test(line);

export function parseMarkdown(text: string, open = false): Block[] {
	const blocks: Block[] = [];
	const lines = text.replace(/\r\n?/g, "\n").split("\n");
	let paragraph: string[] = [];
	let list: { ordered: boolean; items: string[] } | null = null;
	const last = (index: number) => open && index === lines.length - 1;
	const endParagraph = (finalIndex: number) => {
		if (paragraph.length)
			blocks.push({
				kind: "paragraph",
				lines: paragraph.map((line, n) => parseInline(line, last(finalIndex - paragraph.length + 1 + n))),
			});
		paragraph = [];
	};
	const endList = (finalIndex: number) => {
		const ending = list;
		if (ending)
			blocks.push({
				kind: "list",
				ordered: ending.ordered,
				items: ending.items.map((item, n) => parseInline(item, last(finalIndex - ending.items.length + 1 + n))),
			});
		list = null;
	};
	const endBlocks = (finalIndex: number) => {
		endParagraph(finalIndex);
		endList(finalIndex);
	};
	let index = 0;
	while (index < lines.length) {
		const line = lines[index] ?? "";
		const fence = FENCE.exec(line);
		if (fence) {
			const [, indent = "", marker = ""] = fence;
			endBlocks(index - 1);
			const body: string[] = [];
			let end = index + 1;
			const closing = new RegExp(`^ {0,3}${marker.charAt(0)}{${marker.length},}[ \\t]*$`);
			while (end < lines.length && !closing.test(lines[end] ?? "")) {
				const content = lines[end] ?? "";
				body.push(content.slice(Math.min(indent.length, content.length - content.trimStart().length)));
				end++;
			}
			if (open && end >= lines.length && /^ {0,3}(`{1,2}|~{1,2})$/.test(body.at(-1) ?? "")) body.pop();
			blocks.push({ kind: "code", text: body.join("\n") });
			index = end + 1;
			continue;
		}
		const heading = HEADING.exec(line);
		if (heading) {
			endBlocks(index - 1);
			const [, marks = "", title = ""] = heading;
			if (title.trim())
				blocks.push({ kind: "heading", level: marks.length, children: parseInline(title.trim(), last(index)) });
			index++;
			continue;
		}
		const next = lines[index + 1];
		const partialHead =
			next !== undefined && last(index + 1) && line.trimStart().startsWith("|") && PARTIAL_DELIMITER.test(next);
		if (line.includes("|") && next !== undefined && (DELIMITER.test(next) || partialHead)) {
			const head = cells(line);
			const align = cells(next).map(alignOf);
			if (partialHead || align.length === head.length) {
				endBlocks(index - 1);
				const rows: Inline[][][] = [];
				let end = index + 2;
				while (end < lines.length && (lines[end] ?? "").includes("|") && !startsBlock(lines[end] ?? "")) {
					const row = lines[end] ?? "";
					const parts = cells(row);
					const writing = last(end) && !row.trimEnd().endsWith("|") ? parts.length - 1 : -1;
					if (!(last(end) && row.trim() === "|"))
						rows.push(head.map((_, n) => parseInline(parts[n] ?? "", n === writing)));
					end++;
				}
				blocks.push({
					kind: "table",
					align: head.map((_, n) => align[n] ?? null),
					head: head.map((cell) => parseInline(cell, false)),
					rows,
				});
				index = end;
				continue;
			}
		}
		if (last(index) && (/^ {0,3}(`{2}|~{2})$/.test(line) || line.trimStart().startsWith("|"))) {
			index++;
			continue;
		}
		const bullet = BULLET.exec(line);
		const number = bullet ? null : NUMBER.exec(line);
		const item = bullet ?? number;
		if (item) {
			endParagraph(index - 1);
			const ordered = number !== null;
			if (list && list.ordered !== ordered) endList(index - 1);
			const [, body] = item;
			if (body === undefined) throw new Error("A list item matched without its text");
			(list ??= { ordered, items: [] }).items.push(body);
		} else if (!line.trim()) {
			endBlocks(index - 1);
		} else if (list && /^\s{2,}\S/.test(line)) {
			list.items[list.items.length - 1] += " " + line.trim();
		} else {
			endList(index - 1);
			paragraph.push(line);
		}
		index++;
	}
	endBlocks(lines.length - 1);
	return blocks;
}

export const inlineText = (parts: Inline[]): string =>
	parts.map((part) => (part.kind === "text" || part.kind === "code" ? part.text : inlineText(part.children))).join("");

export function blockLines(block: Block): string[] {
	switch (block.kind) {
		case "paragraph":
			return block.lines.map(inlineText);
		case "list":
			return block.items.map(inlineText);
		case "heading":
			return [inlineText(block.children)];
		case "table":
			return [block.head, ...block.rows].map((row) => row.map(inlineText).join(", "));
		case "code":
			return block.text.split("\n");
	}
}

export const plainText = (text: string): string =>
	parseMarkdown(text)
		.map((block) => blockLines(block).join("\n"))
		.join("\n\n");
