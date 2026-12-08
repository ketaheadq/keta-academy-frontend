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
						.map(
							(item: Block, i: number) =>
								`${block.format === "ordered" ? `${i + 1}.` : "-"} ${inlineToMd(item.children)}`,
						)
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

const INLINE =
	/(\*\*([^*]+)\*\*|\*([^*]+)\*|~~([^~]+)~~|`([^`]+)`|<u>(.+?)<\/u>|\[([^\]]+)\]\(([^)\s]+)\))/;

function parseInline(text: string, marks: Partial<Inline> = {}): Inline[] {
	const out: Inline[] = [];
	let rest = text;
	while (rest) {
		const match = INLINE.exec(rest);
		if (!match) {
			out.push({ type: "text", text: rest, ...marks });
			break;
		}
		if (match.index > 0) out.push({ type: "text", text: rest.slice(0, match.index), ...marks });
		const [whole, , bold, italic, strike, code, underline, linkText, linkUrl] = match;
		if (bold !== undefined) out.push(...parseInline(bold, { ...marks, bold: true }));
		else if (italic !== undefined) out.push(...parseInline(italic, { ...marks, italic: true }));
		else if (strike !== undefined)
			out.push(...parseInline(strike, { ...marks, strikethrough: true }));
		else if (code !== undefined) out.push({ type: "text", text: code, ...marks, code: true });
		else if (underline !== undefined)
			out.push(...parseInline(underline, { ...marks, underline: true }));
		else if (linkText !== undefined)
			out.push({ type: "link", url: linkUrl, children: parseInline(linkText, marks) });
		rest = rest.slice(match.index + whole.length);
	}
	return out.length ? out : [{ type: "text", text: "" }];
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
		const line = lines[i];
		if (!line.trim()) {
			i++;
			continue;
		}
		if (line.startsWith("```")) {
			const code: string[] = [];
			i++;
			while (i < lines.length && !lines[i].startsWith("```")) code.push(lines[i++]);
			i++;
			blocks.push({ type: "code", children: [{ type: "text", text: code.join("\n") }] });
			continue;
		}
		const heading = /^(#{1,6})\s+(.*)$/.exec(line);
		if (heading) {
			blocks.push({ type: "heading", level: heading[1].length, children: parseInline(heading[2]) });
			i++;
			continue;
		}
		const image = /^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/.exec(line);
		if (image) {
			blocks.push({
				type: "image",
				image: {
					...(knownImages.get(image[2]) ?? { url: image[2], name: image[2].split("/").pop() }),
					alternativeText: image[1] || null,
				},
				children: [{ type: "text", text: "" }],
			});
			i++;
			continue;
		}
		if (/^>\s?/.test(line)) {
			const quote: string[] = [];
			while (i < lines.length && /^>\s?/.test(lines[i]))
				quote.push(lines[i++].replace(/^>\s?/, ""));
			blocks.push({ type: "quote", children: parseInline(quote.join("\n")) });
			continue;
		}
		const listItem = /^(\s*)([-*]|\d+[.)])\s+(.*)$/;
		if (listItem.test(line)) {
			const ordered = /^\s*\d/.test(line);
			const items: Block[] = [];
			while (i < lines.length && listItem.test(lines[i]) && /^\s*\d/.test(lines[i]) === ordered) {
				const [, , , text] = listItem.exec(lines[i]) as RegExpExecArray;
				items.push({ type: "list-item", children: parseInline(text) });
				i++;
			}
			blocks.push({ type: "list", format: ordered ? "ordered" : "unordered", children: items });
			continue;
		}
		const paragraph: string[] = [];
		while (
			i < lines.length &&
			lines[i].trim() &&
			!/^(#{1,6}\s|```|>|!\[)/.test(lines[i]) &&
			!listItem.test(lines[i])
		) {
			paragraph.push(lines[i++]);
		}
		blocks.push({ type: "paragraph", children: parseInline(paragraph.join("\n")) });
	}
	return blocks;
}
