import type { CmsBlock, CmsBlog } from "./cms";
import { SITE_ORIGIN } from "./seo";
import { normalizeTurkish } from "./utils";

/**
 * Everything derived from a blog post's rich-text blocks: plain text, reading time, the heading
 * outline, question/answer pairs and a Markdown copy.
 *
 * One module on purpose. The article page, the cards, the structured data, /llms.txt and the
 * feed all describe the same post, and they only agree if they read it the same way.
 */

type BlockOf<T extends CmsBlock["type"]> = Extract<CmsBlock, { type: T }>;
type InlineNode = BlockOf<"paragraph">["children"][number];
type ListBlock = BlockOf<"list">;
type ListChild = ListBlock["children"][number];

/** Dates are formatted in Turkey's time zone so the server and the browser print the same day. */
const DATE_FORMAT = new Intl.DateTimeFormat("tr-TR", {
	day: "numeric",
	month: "long",
	year: "numeric",
	timeZone: "Europe/Istanbul",
});

export function formatBlogDate(iso: string): string {
	const date = new Date(iso);
	return Number.isNaN(date.getTime()) ? "" : DATE_FORMAT.format(date);
}

const DAY_MS = 86_400_000;
/** Turkey is three hours ahead of UTC all year. */
const ISTANBUL_OFFSET_MS = 3 * 3_600_000;

/** The day a moment falls on in Turkey, counted in whole days. */
export function istanbulDay(time: number): number {
	return Math.floor((time + ISTANBUL_OFFSET_MS) / DAY_MS);
}

/**
 * How long ago a post came out, for a blog with a new post every day: "Bugün", "Dün", then days
 * for a week, then the date. `today` is `istanbulDay(Date.now())`.
 */
export function postAge(iso: string, today: number): string {
	const time = new Date(iso).getTime();
	if (Number.isNaN(time)) return "";
	const days = today - istanbulDay(time);
	if (days <= 0) return "Bugün";
	if (days === 1) return "Dün";
	if (days < 7) return `${days} gün önce`;
	return formatBlogDate(iso);
}

// ---------- Text ----------

function inlineText(nodes: readonly InlineNode[] = []): string {
	return nodes
		.map((node) => (node.type === "link" ? inlineText(node.children) : (node.text ?? "")))
		.join("");
}

function listItemTexts(list: ListBlock): string[] {
	return list.children.flatMap((child: ListChild) =>
		child.type === "list" ? listItemTexts(child) : [inlineText(child.children).trim()],
	);
}

/** The readable text of one block; images have none. */
export function blockText(block: CmsBlock): string {
	if (block.type === "image") return "";
	if (block.type === "list") return listItemTexts(block).filter(Boolean).join("\n");
	return inlineText(block.children).trim();
}

function blogPlainText(content: CmsBlock[] = []): string {
	return content.map(blockText).filter(Boolean).join("\n\n");
}

function countWords(text: string): number {
	return text.split(/\s+/).filter(Boolean).length;
}

/** Minutes to read at 200 words a minute, never less than one. */
function readingMinutes(content: CmsBlock[] = [], words?: number): number {
	return Math.max(1, Math.round((words ?? countWords(blogPlainText(content))) / 200));
}

/** Drops the given characters from the end; a loop instead of a backtracking `[…]+$` regex. */
function trimEndChars(text: string, chars: string): string {
	let end = text.length;
	while (end > 0 && chars.includes(text[end - 1])) end--;
	return text.slice(0, end);
}

/** Drops the given characters from both ends. */
function trimChars(text: string, chars: string): string {
	let start = 0;
	while (start < text.length && chars.includes(text[start])) start++;
	return trimEndChars(text.slice(start), chars);
}

/** Cuts at a word boundary, so an excerpt never ends mid-word. */
export function truncate(text: string, max: number): string {
	const clean = text.replace(/\s+/g, " ").trim();
	if (clean.length <= max) return clean;
	const cut = clean.slice(0, max - 1);
	const lastSpace = cut.lastIndexOf(" ");
	const words = lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut;
	return `${trimEndChars(words, " \t\n.,;:–—-")}…`;
}

function firstParagraph(content: CmsBlock[] = []): string {
	for (const block of content) {
		if (block.type !== "paragraph") continue;
		const text = blockText(block);
		if (text) return text;
	}
	return "";
}

/** The editor's meta description when there is one, else the opening paragraph. */
export function blogExcerpt(blog: Pick<CmsBlog, "content" | "SEO">, max = 180): string {
	return truncate(blog.SEO?.metaDescription?.trim() || firstParagraph(blog.content), max);
}

// ---------- URLs ----------

function slugify(text: string): string {
	const slug = trimChars(
		normalizeTurkish(text)
			.normalize("NFKD")
			.replace(/[̀-ͯ]/g, "")
			.replace(/[^a-z0-9]+/g, "-"),
		"-",
	);
	return slug || "bolum";
}

/** Blog posts have no route of their own: they live under their page at /sayfalar/[page]/[slug]. */
export function blogPath(blog: Pick<CmsBlog, "slug" | "page">, pageSlug?: string): string {
	return `/sayfalar/${pageSlug ?? blog.page?.slug}/${blog.slug}`;
}

export function absoluteUrl(path: string): string {
	if (/^https?:\/\//i.test(path)) return path;
	const rooted = path.startsWith("/") ? path : `/${path}`;
	return `${SITE_ORIGIN}${rooted}`;
}

// ---------- Article structure ----------

export interface BlogHeading {
	id: string;
	text: string;
	/** Level as rendered: the post's top heading level becomes h2 (the title is the only h1). */
	level: number;
}

export interface ArticleBlock {
	key: string;
	block: CmsBlock;
	/** Set on heading blocks. */
	heading?: BlogHeading;
}

interface Article {
	blocks: ArticleBlock[];
	/** Headings that make up the table of contents (rendered h2 and h3). */
	outline: BlogHeading[];
	/** Caption of a cover image that also opened the body, where editors put the photo credit. */
	coverCaption: string | null;
	wordCount: number;
	minutes: number;
}

const isEmptyParagraph = (block: CmsBlock) => block.type === "paragraph" && !blockText(block);

/**
 * Prepares a post for rendering: drops empty paragraphs and a leading image that repeats the
 * cover, gives every heading a stable id, and shifts heading levels to start at h2.
 */
export function buildArticle(blog: Pick<CmsBlog, "content" | "image">): Article {
	const content = (blog.content ?? []).filter((block) => !isEmptyParagraph(block));

	let coverCaption = blog.image?.caption?.trim() || null;
	const first = content[0];
	const coverUrl = blog.image?.url;
	if (coverUrl !== undefined && first?.type === "image" && first.image.url === coverUrl) {
		coverCaption = coverCaption || first.image.caption?.trim() || null;
		content.shift();
	}

	const levels = content.flatMap((block) => (block.type === "heading" ? [block.level] : []));
	const topLevel = levels.length ? Math.min(...levels) : 2;

	const usedIds = new Map<string, number>();
	const outline: BlogHeading[] = [];
	const blocks = content.map((block, index): ArticleBlock => {
		const key = `${block.type}-${index}`;
		if (block.type !== "heading") return { key, block };

		const text = blockText(block);
		const base = slugify(text);
		const seen = usedIds.get(base) ?? 0;
		usedIds.set(base, seen + 1);
		const heading: BlogHeading = {
			id: seen ? `${base}-${seen + 1}` : base,
			text,
			level: Math.min(6, block.level - topLevel + 2),
		};
		if (text && heading.level <= 3) outline.push(heading);
		return { key, block, heading };
	});

	const wordCount = countWords(blogPlainText(content));
	return {
		blocks,
		outline,
		coverCaption,
		wordCount,
		minutes: Math.max(1, Math.round(wordCount / 200)),
	};
}

interface FaqEntry {
	question: string;
	answer: string;
}

/**
 * Question-and-answer pairs already written into the post: a heading that ends with "?" and
 * the text under it. A title that is itself a question is answered by the introduction.
 * Nothing is invented; every answer is text the reader sees on the page.
 */
export function extractFaq(blog: Pick<CmsBlog, "title" | "content" | "image">): FaqEntry[] {
	const { blocks } = buildArticle(blog);
	const sections: { question: string | null; parts: string[] }[] = [
		{ question: blog.title.trim().endsWith("?") ? blog.title.trim() : null, parts: [] },
	];

	for (const { block, heading } of blocks) {
		if (heading) {
			sections.push({ question: heading.text.endsWith("?") ? heading.text : null, parts: [] });
			continue;
		}
		const text = blockText(block);
		if (text) sections.at(-1)?.parts.push(text.replace(/\n/g, " "));
	}

	return sections.flatMap(({ question, parts }) => {
		const answer = truncate(parts.join(" "), 900);
		return question && answer ? [{ question, answer }] : [];
	});
}

// ---------- Cards ----------

/** What a card needs. Passed to client components instead of the whole post and its content. */
export interface BlogSummary {
	id: number;
	slug: string;
	title: string;
	href: string;
	excerpt: string;
	category: string | null;
	/** The blog page the post belongs to. */
	topic: { title: string; href: string } | null;
	publishedAt: string;
	dateLabel: string;
	minutes: number;
	isPopular: boolean;
	image: { url: string; alt: string } | null;
}

export function toBlogSummary(blog: CmsBlog, pageSlug?: string): BlogSummary {
	const topicSlug = pageSlug ?? blog.page?.slug;
	return {
		id: blog.id,
		slug: blog.slug,
		title: blog.title,
		href: blogPath(blog, pageSlug),
		excerpt: blogExcerpt(blog, 170),
		category: blog.category ?? null,
		topic:
			blog.page?.title && topicSlug
				? { title: blog.page.title, href: `/sayfalar/${topicSlug}` }
				: null,
		publishedAt: blog.publishedAt,
		dateLabel: formatBlogDate(blog.publishedAt),
		minutes: readingMinutes(blog.content, blog.wordCount),
		isPopular: Boolean(blog.isPopular),
		image: blog.image?.url
			? { url: blog.image.url, alt: blog.image.alternativeText || blog.title }
			: null,
	};
}

/** When a post last changed: it can be edited after publishing, or published after its last edit. */
export function lastModified(blog: Pick<CmsBlog, "updatedAt" | "publishedAt">): string {
	// ISO timestamps sort as text.
	return (
		[blog.publishedAt, blog.updatedAt]
			.filter(Boolean)
			.sort((a, b) => a.localeCompare(b))
			.at(-1) ?? blog.publishedAt
	);
}

/** Newest first. */
export function sortByNewest<T extends { publishedAt: string }>(items: T[]): T[] {
	return [...items].sort(
		(a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
	);
}

// ---------- Markdown ----------

function inlineMarkdown(nodes: readonly InlineNode[] = []): string {
	return nodes
		.map((node) => {
			if (node.type === "link") {
				const label = inlineMarkdown(node.children) || node.url;
				return `[${label}](${absoluteUrl(node.url)})`;
			}
			const text = node.text ?? "";
			if (!text.trim()) return text;
			// Markers must hug the text: "**bold **" is not bold in Markdown.
			const lead = text.slice(0, text.length - text.trimStart().length);
			const trail = text.slice(text.trimEnd().length);
			let marked = text.trim();
			if (node.code) marked = `\`${marked}\``;
			if (node.bold) marked = `**${marked}**`;
			if (node.italic) marked = `*${marked}*`;
			if (node.strikethrough) marked = `~~${marked}~~`;
			return `${lead}${marked}${trail}`;
		})
		.join("");
}

function listMarkdown(list: ListBlock, depth = 0): string {
	let number = 0;
	return list.children
		.map((child: ListChild) => {
			if (child.type === "list") return listMarkdown(child, depth + 1);
			number += 1;
			const marker = list.format === "ordered" ? `${number}.` : "-";
			return `${"  ".repeat(depth)}${marker} ${inlineMarkdown(child.children).trim()}`;
		})
		.join("\n");
}

/** The post body as Markdown, with the same heading levels as the page. */
function blocksToMarkdown(blog: Pick<CmsBlog, "content" | "image">): string {
	return buildArticle(blog)
		.blocks.map(({ block, heading }) => {
			switch (block.type) {
				case "heading":
					return `${"#".repeat(heading?.level ?? 2)} ${inlineMarkdown(block.children).trim()}`;
				case "list":
					return listMarkdown(block);
				case "quote":
					return `> ${inlineMarkdown(block.children).trim().replace(/\n/g, "\n> ")}`;
				case "code":
					return `\`\`\`\n${inlineText(block.children)}\n\`\`\``;
				case "image": {
					const { url, alternativeText, caption } = block.image;
					const image = `![${alternativeText ?? ""}](${absoluteUrl(url)})`;
					return caption ? `${image}\n\n*${caption.trim()}*` : image;
				}
				default:
					return inlineMarkdown(block.children).trim();
			}
		})
		.filter(Boolean)
		.join("\n\n");
}

/** A whole post as a standalone Markdown document, for `.md` URLs and /llms-full.txt. */
export function blogToMarkdown(blog: CmsBlog, pageSlug?: string): string {
	const url = absoluteUrl(blogPath(blog, pageSlug));
	const { minutes } = buildArticle(blog);
	const updated =
		blog.updatedAt && blog.updatedAt.slice(0, 10) !== blog.publishedAt.slice(0, 10)
			? `- Güncelleme: ${formatBlogDate(blog.updatedAt)}`
			: null;

	const facts = [
		`- Kaynak: ${url}`,
		"- Yayıncı: KetaLearn",
		`- Yayın tarihi: ${formatBlogDate(blog.publishedAt)}`,
		updated,
		blog.category ? `- Kategori: ${blog.category}` : null,
		`- Okuma süresi: ${minutes} dakika`,
	].filter(Boolean);

	return [
		`# ${blog.title}`,
		`> ${blogExcerpt(blog, 300)}`,
		facts.join("\n"),
		blocksToMarkdown(blog),
	].join("\n\n");
}

// ---------- Reading on ----------

/**
 * Posts to offer after this one: the editor's own picks first, then the newest in the same
 * category, then the newest in the collection.
 */
export function pickMorePosts(
	blog: CmsBlog,
	siblings: CmsBlog[],
	pageSlug: string,
	limit = 3,
): BlogSummary[] {
	const others = sortByNewest(siblings.filter((post) => post.documentId !== blog.documentId));
	const byDocumentId = new Map(others.map((post) => [post.documentId, post]));
	const picked = new Map<string, CmsBlog>();
	const add = (post: CmsBlog) => {
		if (picked.size < limit && post.documentId !== blog.documentId) {
			picked.set(post.documentId, picked.get(post.documentId) ?? post);
		}
	};

	// A related post comes back without its page; the collection's copy of it is complete.
	for (const related of blog.related_datas ?? []) {
		add(byDocumentId.get(related.documentId) ?? related);
	}
	for (const post of others) if (blog.category && post.category === blog.category) add(post);
	for (const post of others) add(post);

	return [...picked.values()].map((post) => toBlogSummary(post, pageSlug));
}
