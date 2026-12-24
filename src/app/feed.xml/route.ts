import { absoluteUrl, blogExcerpt, blogPath } from "@/lib/blog";
import { getAllBlogs } from "@/lib/content";
import { SITE_ORIGIN } from "@/lib/seo";

/** /feed.xml: RSS 2.0 feed of the newest blog posts, for feed readers and aggregators. */
export const revalidate = 3600;

const XML_ENTITIES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&apos;",
};
const escapeXml = (value: string) => value.replace(/[&<>"']/g, (char) => XML_ENTITIES[char]);

export async function GET() {
	const blogs = (await getAllBlogs().catch(() => [])).slice(0, 50);

	const items = blogs.map((blog) => {
		const url = escapeXml(absoluteUrl(blogPath(blog)));
		return [
			"<item>",
			`<title>${escapeXml(blog.title)}</title>`,
			`<link>${url}</link>`,
			`<guid isPermaLink="true">${url}</guid>`,
			`<pubDate>${new Date(blog.publishedAt).toUTCString()}</pubDate>`,
			`<description>${escapeXml(blogExcerpt(blog, 300))}</description>`,
			blog.category ? `<category>${escapeXml(blog.category)}</category>` : "",
			blog.image?.url
				? `<enclosure url="${escapeXml(absoluteUrl(blog.image.url))}" type="${escapeXml(blog.image.mime || "image/jpeg")}" length="${Math.round((blog.image.size || 0) * 1024)}" />`
				: "",
			"</item>",
		]
			.filter(Boolean)
			.join("");
	});

	const xml = [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
		"<channel>",
		"<title>KetaLearn Blog</title>",
		`<link>${SITE_ORIGIN}</link>`,
		"<description>Sınav hazırlığı, çalışma yöntemleri ve tercih dönemi için rehber yazılar.</description>",
		"<language>tr-TR</language>",
		`<atom:link href="${SITE_ORIGIN}/feed.xml" rel="self" type="application/rss+xml" />`,
		blogs[0]
			? `<lastBuildDate>${new Date(blogs[0].publishedAt).toUTCString()}</lastBuildDate>`
			: "",
		...items,
		"</channel>",
		"</rss>",
	]
		.filter(Boolean)
		.join("\n");

	return new Response(xml, {
		headers: {
			"Content-Type": "application/rss+xml; charset=utf-8",
			// Feed readers use it; it is not a page to show in search results.
			"X-Robots-Tag": "noindex",
			"Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
		},
	});
}
