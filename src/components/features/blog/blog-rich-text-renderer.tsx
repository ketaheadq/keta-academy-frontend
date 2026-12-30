import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Fragment, type JSX, type ReactNode } from "react";
import { type ArticleBlock, blockText } from "@/lib/blog";
import type { CmsBlock } from "@/lib/cms";
import { SITE_ORIGIN } from "@/lib/seo";

/**
 * Renders a post's rich-text blocks as plain semantic HTML on the server: headings with ids,
 * real lists, figures with captions. All styling comes from `.article-prose` in globals.css,
 * so the markup stays small and reads the same to a browser, a screen reader and a crawler.
 */

type BlockOf<T extends CmsBlock["type"]> = Extract<CmsBlock, { type: T }>;
type InlineNode = BlockOf<"paragraph">["children"][number];
type TextNode = Extract<InlineNode, { type: "text" }>;
type ListBlock = BlockOf<"list">;
type ListItem = Extract<ListBlock["children"][number], { type: "list-item" }>;

/** Pairs each item with a key up front, so render callbacks never key by array index. */
function keyed<T>(items: readonly T[], prefix: string): { item: T; key: string }[] {
	return items.map((item, index) => ({ item, key: `${prefix}-${index}` }));
}

function TextSpan({ node }: Readonly<{ node: TextNode }>) {
	if (!node.text) return null;
	let content: ReactNode = keyed(node.text.split("\n"), "line").map(({ item, key }, position) => (
		<Fragment key={key}>
			{position > 0 && <br />}
			{item}
		</Fragment>
	));
	if (node.code) content = <code>{content}</code>;
	if (node.bold) content = <strong>{content}</strong>;
	if (node.italic) content = <em>{content}</em>;
	if (node.underline) content = <u>{content}</u>;
	if (node.strikethrough) content = <s>{content}</s>;
	return content;
}

function ArticleLink({ url, children }: Readonly<{ url: string; children: ReactNode }>) {
	const href = url.trim();
	if (href.startsWith("#") || /^(mailto|tel):/i.test(href)) return <a href={href}>{children}</a>;

	// Links to our own pages stay in the tab and go through the router.
	if (href.startsWith("/") || href === SITE_ORIGIN || href.startsWith(`${SITE_ORIGIN}/`)) {
		const path = href.startsWith("/") ? href : href.slice(SITE_ORIGIN.length) || "/";
		return <Link href={path}>{children}</Link>;
	}

	// Anything that is not a web address (javascript:, data:) is shown as text only.
	if (!/^https?:\/\//i.test(href)) return <>{children}</>;

	return (
		<a href={href} target="_blank" rel="noopener noreferrer">
			{children}
			{/* Word joiner: keeps the arrow on the same line as the last word. */}
			{"⁠"}
			<ArrowUpRight aria-hidden="true" className="external-mark" />
			<span className="sr-only"> (yeni sekmede açılır)</span>
		</a>
	);
}

function Inline({ nodes }: Readonly<{ nodes: readonly InlineNode[] }>) {
	return keyed(nodes, "inline").map(({ item, key }) =>
		item.type === "link" ? (
			<ArticleLink key={key} url={item.url}>
				<Inline nodes={item.children} />
			</ArticleLink>
		) : (
			<TextSpan key={key} node={item} />
		),
	);
}

/** "**Label:** text": the item opens with a bold label and goes on after it. */
function hasLabel({ children }: ListItem): boolean {
	const [first, ...rest] = children.filter((node) => node.type === "link" || node.text?.trim());
	return first?.type === "text" && Boolean(first.bold) && rest.length > 0;
}

/**
 * How a list is drawn, read from how it is written, so older posts get it too: a checklist under
 * a "kontrol listesi" heading, labelled items as steps (numbered) or cards, anything else plain.
 */
function listVariant(block: ListBlock, items: ListItem[], heading: string) {
	if (/kontrol listesi/i.test(heading)) return "check";
	if (items.length < 3 || items.length < block.children.length || !items.every(hasLabel)) return;
	return block.format === "ordered" ? "steps" : "cards";
}

function List({ block, heading = "" }: Readonly<{ block: ListBlock; heading?: string }>) {
	// The blocks format stores a nested list as a sibling of the items; HTML wants it inside the item above.
	const items: { item: ListItem; nested: ListBlock[] }[] = [];
	for (const child of block.children) {
		if (child.type === "list-item") items.push({ item: child, nested: [] });
		else items.at(-1)?.nested.push(child);
	}

	const Tag = block.format === "ordered" ? "ol" : "ul";
	const variant = listVariant(
		block,
		items.map(({ item }) => item),
		heading,
	);
	return (
		<Tag data-variant={variant}>
			{keyed(items, "item").map(({ item: { item, nested }, key }) => (
				<li key={key}>
					<Inline nodes={item.children} />
					{keyed(nested, "nested").map(({ item: list, key: nestedKey }) => (
						<List key={nestedKey} block={list} />
					))}
				</li>
			))}
		</Tag>
	);
}

/** Captions carry photo credits; a licence or source URL in one becomes a link. */
function Caption({ text }: Readonly<{ text: string }>) {
	return keyed(text.split(/(https?:\/\/[^\s)]+)/g), "part").map(({ item, key }) =>
		/^https?:\/\//.test(item) ? (
			<a key={key} href={item} target="_blank" rel="noopener noreferrer nofollow">
				{item.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
			</a>
		) : (
			<Fragment key={key}>{item}</Fragment>
		),
	);
}

function ArticleFigure({
	image,
	sizes = "(min-width: 1024px) 720px, 100vw",
}: Readonly<{ image: BlockOf<"image">["image"]; sizes?: string }>) {
	if (!image?.url) return null;
	return (
		<figure>
			<Image
				src={image.url}
				alt={image.alternativeText ?? ""}
				width={image.width || 1200}
				height={image.height || 675}
				sizes={sizes}
			/>
			{image.caption && (
				<figcaption>
					<Caption text={image.caption} />
				</figcaption>
			)}
		</figure>
	);
}

type BlockProps = Pick<ArticleBlock, "block" | "heading"> & {
	/** The heading this block sits under. */
	section: string;
	role?: "lede" | "updated";
};

function Block({ block, heading, section, role }: Readonly<BlockProps>) {
	switch (block.type) {
		case "heading": {
			const Tag = `h${heading?.level ?? 2}` as keyof JSX.IntrinsicElements;
			return (
				<Tag id={heading?.id}>
					<Inline nodes={block.children} />
					{heading?.id && (
						<a
							href={`#${heading.id}`}
							className="heading-anchor"
							aria-label={`“${heading.text}” bölümünün bağlantısı`}
						>
							#
						</a>
					)}
				</Tag>
			);
		}
		case "list":
			return <List block={block} heading={section} />;
		case "quote":
			return (
				<blockquote>
					<p>
						<Inline nodes={block.children} />
					</p>
				</blockquote>
			);
		case "code":
			return (
				<pre>
					<code>
						<Inline nodes={block.children} />
					</code>
				</pre>
			);
		case "image":
			return <ArticleFigure image={block.image} />;
		default:
			return (
				<p data-role={role}>
					<Inline nodes={block.children} />
				</p>
			);
	}
}

export { Caption };

export default function BlogRichTextRenderer({
	blocks,
	className = "",
}: Readonly<{ blocks: ArticleBlock[]; className?: string }>) {
	// The opening paragraph answers the question; some posts put a "Son güncelleme" line before it.
	const isUpdated = ({ block }: ArticleBlock) =>
		block.type === "paragraph" && /^son güncelleme/i.test(blockText(block));
	const updated = blocks.slice(0, 2).find(isUpdated);
	const opening = blocks.find((item) => item !== updated);
	const lede = opening?.block.type === "paragraph" ? opening : undefined;

	const roleOf = (item: ArticleBlock) => {
		if (item === lede) return "lede";
		return item === updated ? "updated" : undefined;
	};

	let section = "";
	const rows = blocks.map((item) => {
		if (item.heading) section = item.heading.text;
		return { ...item, section, role: roleOf(item) } as const;
	});

	return (
		<div className={`article-prose ${className}`}>
			{rows.map(({ key, ...row }) => (
				<Block key={key} {...row} />
			))}
		</div>
	);
}
