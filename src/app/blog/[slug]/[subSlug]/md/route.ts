import { absoluteUrl, blogPath, blogToMarkdown } from "@/lib/blog";
import { getBlogBySlug } from "@/lib/content";
import { TEXT_HEADERS } from "@/lib/llms";
import { decodeSlug } from "@/lib/utils";

/**
 * A blog post as Markdown. Reached at `<post address>.md` through the rewrite in
 * next.config.ts; the page links to it with `<link rel="alternate" type="text/markdown">`.
 */
export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ slug: string; subSlug: string }> },
) {
	const raw = await params;
	const slug = decodeSlug(raw.slug);
	const subSlug = decodeSlug(raw.subSlug);
	const blog = await getBlogBySlug(subSlug);
	if (!blog) {
		return new Response("Yazı bulunamadı.\n", {
			status: 404,
			headers: { "Content-Type": "text/plain; charset=utf-8" },
		});
	}

	// One Markdown address per post: the one under its own page. An old address redirects there.
	if (blog.page?.slug && blog.page.slug !== slug) {
		return Response.redirect(absoluteUrl(encodeURI(`${blogPath(blog)}.md`)), 308);
	}

	return new Response(`${blogToMarkdown(blog, slug)}\n`, {
		headers: {
			...TEXT_HEADERS,
			// Built on each request, so a shared cache keeps it for an hour.
			"Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
			// The HTML page stays the one search engines index; this is a copy of it.
			// Percent-encoded: a header may only hold Latin-1, and a page slug such as
			// "ders-kitapları" made the response throw (Search Console: server error 5xx).
			Link: `<${absoluteUrl(encodeURI(blogPath(blog, slug)))}>; rel="canonical"`,
			// Readable by crawlers and AI assistants, but kept out of the search index: Search
			// Console listed these copies as "crawled, not indexed" next to their HTML pages.
			"X-Robots-Tag": "noindex",
		},
	});
}
