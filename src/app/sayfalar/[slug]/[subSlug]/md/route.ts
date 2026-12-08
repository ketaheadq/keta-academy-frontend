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
	// Only under the page the post belongs to, so there is one Markdown address per post.
	if (!blog || (blog.page?.slug ?? slug) !== slug) {
		return new Response("Yazı bulunamadı.\n", {
			status: 404,
			headers: { "Content-Type": "text/plain; charset=utf-8" },
		});
	}

	return new Response(`${blogToMarkdown(blog, slug)}\n`, {
		headers: {
			...TEXT_HEADERS,
			// The HTML page stays the one search engines index; this is a copy of it.
			Link: `<${absoluteUrl(blogPath(blog, slug))}>; rel="canonical"`,
		},
	});
}
