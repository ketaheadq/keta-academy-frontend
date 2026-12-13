/**
 * Rich text is stored in Strapi's "blocks" JSON format (the site's renderer reads it). The admin
 * panel edits it as Markdown: these two functions convert between the two.
 *
 * Supported: paragraphs, headings (#…######), bullet and numbered lists, quotes (>), code blocks
 * (```), images (![alt](url)), and inline **bold**, *italic*, ~~strike~~, `code`, [links](url).
 * Underline has no Markdown syntax and is written as <u>text</u>.
 */

type Inline = {
	type: "text" | "link";
	text?: string;
	url?: string;
	bold?: boolean;
	italic?: boolean;
	underline?: boolean;
	strikethrough?: boolean;
	code?: boolean;
	children?: Inline[];
};
// biome-ignore lint/suspicious/noExplicitAny: blocks JSON
type Block = Record<string, any>;

// ─── blocks → Markdown ───────────────────────────────────────────────────────

function inlineToMd(nodes: Inline[] = []): string {
	return nodes
		.map((node) => {
			if (node.type === "link") return `[${inlineToMd(node.children)}](${node.url ?? ""})`;
			let text = node.text ?? "";
			if (!text) return "";
			if (node.code) return `\`${text}\``;
			if (node.bold) text = `**${text}**`;
			if (node.italic) text = `*${text}*`;
			if (node.strikethrough) text = `~~${text}~~`;
			if (node.underline) text = `<u>${text}</u>`;
			return text;
		})
		.join("");
}

export function blocksToMarkdown(blocks: unknown): string {
	if (!Array.isArray(blocks)) return "";
	return (blocks as Block[])
		.map((block) => {
			switch (block.type) {
				case "heading":
					return `${"#".repeat(block.level ?? 2)} ${inlineToMd(block.children)}`;
				case "list":
					return (block.children ?? [])
						.map((item: Block, i: number) => {
							const marker = block.format === "ordered" ? `${i + 1}.` : "-";
							return `${marker} ${inlineToMd(item.children)}`;
						})
						.join("\n");
				case "quote":
					return inlineToMd(block.children)
						.split("\n")
						.map((line) => `> ${line}`)
						.join("\n");
				case "code":
					return `\`\`\`\n${(block.children ?? []).map((c: Inline) => c.text ?? "").join("")}\n\`\`\``;
				case "image": {
					const image = block.image ?? {};
					return `![${image.alternativeText ?? ""}](${image.url ?? ""})`;
				}
				default:
					return inlineToMd(block.children);
			}
		})
		.join("\n\n");
}

// ─── Markdown → blocks ───────────────────────────────────────────────────────

/** Styles written with the same mark on both sides; "**" must come before "*". */
const STYLES: { mark: string; style: Partial<Inline> }[] = [
	{ mark: "**", style: { bold: true } },
	{ mark: "*", style: { italic: true } },
	{ mark: "~~", style: { strikethrough: true } },
	{ mark: "`", style: { code: true } },
];

type Span = { nodes: Inline[]; end: number };

/** `**text**` and the like at `start`. The mark's own character can't be inside the text. */
function styledAt(text: string, start: number, marks: Partial<Inline>): Span | null {
	for (const { mark, style } of STYLES) {
		if (!text.startsWith(mark, start)) continue;
		const from = start + mark.length;
		const to = text.indexOf(mark[0], from);
		if (to <= from || !text.startsWith(mark, to)) continue;
		const inner = text.slice(from, to);
		const styled = { ...marks, ...style };
		return {
			// Code is taken as it is; the others can hold more Markdown.
			nodes: style.code ? [{ type: "text", text: inner, ...styled }] : parseInline(inner, styled),
			end: to + mark.length,
		};
	}
	return null;
}

const UNDERLINE = { open: "<u>", close: "</u>" };

/** `<u>text</u>` at `start`, on one line. */
function underlinedAt(text: string, start: number, marks: Partial<Inline>): Span | null {
	if (!text.startsWith(UNDERLINE.open, start)) return null;
	const from = start + UNDERLINE.open.length;
	const to = text.indexOf(UNDERLINE.close, from + 1);
	if (to < 0) return null;
	const inner = text.slice(from, to);
	if (inner.includes("\n")) return null;
	return {
		nodes: parseInline(inner, { ...marks, underline: true }),
		end: to + UNDERLINE.close.length,
	};
}

/** `[text](url)` at `start`. */
function linkAt(text: string, start: number, marks: Partial<Inline>): Span | null {
	if (text[start] !== "[") return null;
	const textEnd = text.indexOf("]", start);
	if (textEnd <= start + 1 || text[textEnd + 1] !== "(") return null;
	const urlEnd = text.indexOf(")", textEnd);
	const url = text.slice(textEnd + 2, urlEnd);
	if (urlEnd < 0 || !url || /\s/.test(url)) return null;
	const children = parseInline(text.slice(start + 1, textEnd), marks);
	return { nodes: [{ type: "link", url, children }], end: urlEnd + 1 };
}

function parseInline(text: string, marks: Partial<Inline> = {}): Inline[] {
	const out: Inline[] = [];
	let plainFrom = 0;
	let i = 0;
	while (i < text.length) {
		const span = styledAt(text, i, marks) ?? underlinedAt(text, i, marks) ?? linkAt(text, i, marks);
		if (!span) {
			i++;
			continue;
		}
		if (i > plainFrom) out.push({ type: "text", text: text.slice(plainFrom, i), ...marks });
		out.push(...span.nodes);
		i = span.end;
		plainFrom = i;
	}
	if (plainFrom < text.length) out.push({ type: "text", text: text.slice(plainFrom), ...marks });
	return out.length ? out : [{ type: "text", text: "" }];
}

/** One block read from `lines`, and the index of the first line after it. */
type Read = { block: Block; next: number };

const LIST_ITEM = /^\s*(?:[-*]|\d+[.)])\s(.*)$/;

/** A ``` fence at `start`, up to the closing fence (or the end of the text). */
function codeAt(lines: string[], start: number): Read | null {
	if (!lines[start].startsWith("```")) return null;
	const code: string[] = [];
	let i = start + 1;
	while (i < lines.length && !lines[i].startsWith("```")) code.push(lines[i++]);
	return {
		block: { type: "code", children: [{ type: "text", text: code.join("\n") }] },
		next: i + 1,
	};
}

function headingAt(lines: string[], start: number): Read | null {
	const heading = /^(#{1,6})\s(.*)$/.exec(lines[start]);
	if (!heading) return null;
	return {
		block: {
			type: "heading",
			level: heading[1].length,
			children: parseInline(heading[2].trimStart()),
		},
		next: start + 1,
	};
}

/** An image on a line of its own; `knownImages` holds the stored metadata by URL. */
function imageAt(lines: string[], start: number, knownImages: Map<string, Block>): Read | null {
	const image = /^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/.exec(lines[start]);
	if (!image) return null;
	return {
		block: {
			type: "image",
			image: {
				...(knownImages.get(image[2]) ?? { url: image[2], name: image[2].split("/").pop() }),
				alternativeText: image[1] || null,
			},
			children: [{ type: "text", text: "" }],
		},
		next: start + 1,
	};
}

function quoteAt(lines: string[], start: number): Read | null {
	if (!/^>\s?/.test(lines[start])) return null;
	const quote: string[] = [];
	let i = start;
	while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ""));
	return { block: { type: "quote", children: parseInline(quote.join("\n")) }, next: i };
}

/** A run of list items of one kind: a numbered item after bullets starts a new list. */
function listAt(lines: string[], start: number): Read | null {
	if (!LIST_ITEM.test(lines[start])) return null;
	const ordered = /^\s*\d/.test(lines[start]);
	const items: Block[] = [];
	let i = start;
	while (i < lines.length && LIST_ITEM.test(lines[i]) && /^\s*\d/.test(lines[i]) === ordered) {
		const [, text] = LIST_ITEM.exec(lines[i]) as RegExpExecArray;
		items.push({ type: "list-item", children: parseInline(text.trimStart()) });
		i++;
	}
	return {
		block: { type: "list", format: ordered ? "ordered" : "unordered", children: items },
		next: i,
	};
}

function paragraphAt(lines: string[], start: number): Read {
	// The first line is taken whatever it looks like: an unfinished image ("![") is plain text,
	// and leaving it would repeat this line forever.
	const paragraph = [lines[start]];
	let i = start + 1;
	while (
		i < lines.length &&
		lines[i].trim() &&
		!/^(#{1,6}\s|```|>|!\[)/.test(lines[i]) &&
		!LIST_ITEM.test(lines[i])
	) {
		paragraph.push(lines[i++]);
	}
	return { block: { type: "paragraph", children: parseInline(paragraph.join("\n")) }, next: i };
}

/**
 * `previous` is the value being edited: images keep their stored metadata (size, formats) when
 * their URL is unchanged.
 */
export function markdownToBlocks(markdown: string, previous?: unknown): Block[] {
	const knownImages = new Map<string, Block>(
		(Array.isArray(previous) ? (previous as Block[]) : [])
			.filter((b) => b.type === "image" && b.image?.url)
			.map((b) => [b.image.url as string, b.image]),
	);
	const lines = markdown.replace(/\r\n/g, "\n").split("\n");
	const blocks: Block[] = [];
	let i = 0;
	while (i < lines.length) {
		if (!lines[i].trim()) {
			i++;
			continue;
		}
		const read =
			codeAt(lines, i) ??
			headingAt(lines, i) ??
			imageAt(lines, i, knownImages) ??
			quoteAt(lines, i) ??
			listAt(lines, i) ??
			paragraphAt(lines, i);
		blocks.push(read.block);
		i = read.next;
	}
	return blocks;
}
