import { FileText, Rss } from "lucide-react";
import { BlogIndex } from "@/components/features/blog/blog-index";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import PermissionWarning from "@/components/shared/feedback/permission-warning";
import { JsonLd } from "@/components/shared/json-ld";
import { formatBlogDate, sortByNewest, toBlogSummary } from "@/lib/blog";
import { getBlogsByPage } from "@/lib/content";
import type { StrapiPage } from "@/lib/strapi";
import { blogCollectionGraph } from "@/lib/structured-data";

const DEFAULT_DESCRIPTION =
	"Sınav hazırlığı, çalışma yöntemleri ve tercih dönemi için güncel rehber yazılar.";

/** A blog collection (a Strapi page of type "Bloglar"): masthead, then its posts. */
export default async function BlogCollection({ page }: Readonly<{ page: StrapiPage }>) {
	const blogs = sortByNewest(await getBlogsByPage(page.slug));
	const description = page.SEO?.metaDescription?.trim() || DEFAULT_DESCRIPTION;
	const posts = blogs.map((blog) => toBlogSummary(blog, page.slug));

	return (
		<>
			<JsonLd data={blogCollectionGraph(page, blogs, description)} />
			<BreadcrumbNav breadcrumbs={[{ label: page.title, href: `/sayfalar/${page.slug}` }]} />

			<header className="mb-10 flex flex-col gap-6 sm:mb-14 lg:flex-row lg:items-end lg:justify-between">
				<div className="max-w-3xl">
					<p className="eyebrow mb-4">KetaLearn Blog</p>
					<h1 className="display-title">{page.title}</h1>
					<p className="text-muted-foreground mt-5 max-w-2xl text-lg leading-relaxed text-pretty">
						{description}
					</p>
				</div>
				{posts.length > 0 && (
					<div className="text-muted-foreground flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium">
						<span className="inline-flex items-center gap-2">
							<FileText className="text-electric size-4" aria-hidden="true" />
							<span>
								<strong className="text-foreground font-bold">{posts.length}</strong> yazı
							</span>
						</span>
						<span>
							Son yazı:{" "}
							<time dateTime={posts[0].publishedAt}>{formatBlogDate(posts[0].publishedAt)}</time>
						</span>
						<a
							href="/feed.xml"
							className="hover:text-electric inline-flex items-center gap-1.5 transition-colors"
						>
							<Rss className="size-4" aria-hidden="true" />
							RSS
						</a>
					</div>
				)}
			</header>

			{posts.length > 0 ? (
				<BlogIndex posts={posts} />
			) : (
				<PermissionWarning
					contentType="Blog Yazıları"
					endpoint={`blogs?filters[page][slug][$eq]=${page.slug}`}
				/>
			)}
		</>
	);
}
