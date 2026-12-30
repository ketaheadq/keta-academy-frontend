import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BlogIndex } from "@/components/features/blog/blog-index";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { JsonLd } from "@/components/shared/json-ld";
import { PageHeader } from "@/components/shared/page-header";
import { toBlogSummary } from "@/lib/blog";
import { getAllBlogs, getPageCategories } from "@/lib/content";
import { canonicalUrl } from "@/lib/seo";
import { collectionGraph } from "@/lib/structured-data";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
	title: "Blog – Sınav, Tercih ve Ders Çalışma Rehberleri | KetaLearn",
	description:
		"Üniversite taban puanları, bölüm tanıtımları, videolar ve blog yazıları — tüm KetaLearn içerikleri.",
	alternates: { canonical: canonicalUrl("/blog") },
};

export default async function BlogPage() {
	const [pageCategories, blogs] = await Promise.all([getPageCategories(), getAllBlogs()]);
	const posts = blogs.map((blog) => toBlogSummary(blog));

	return (
		<>
			<JsonLd
				data={collectionGraph({
					path: "/blog",
					name: "KetaLearn Blog",
					description: metadata.description as string,
					crumbs: [{ name: "Blog", url: canonicalUrl("/blog") }],
					items: pageCategories.flatMap((category) =>
						category.pages.map((page) => ({ name: page.title, path: `/blog/${page.slug}` })),
					),
				})}
			/>
			<BreadcrumbNav breadcrumbs={[{ label: "Blog", href: "/blog" }]} />
			<PageHeader
				eyebrow="İçerik haritası"
				title={
					<>
						Bilgiye açılan <span className="text-electric">tüm kapılar.</span>
					</>
				}
				description="Taban puanları, bölüm tanıtımları, videolar ve yazılar. Aradığın içeriğe doğrudan ulaş."
			/>

			{/* The posts come first: with a new one every day, they are what changed since the last visit. */}
			{posts.length > 0 && (
				<div className="mb-14 sm:mb-20">
					<BlogIndex posts={posts} filterBy="topic" lead="newest" />
				</div>
			)}

			<div className="grid gap-5 md:grid-cols-2">
				{pageCategories.map((category) => (
					<section
						key={category.id}
						aria-labelledby={`kategori-${category.id}`}
						// A category on its own takes the whole row and spreads its pages over columns.
						className={cn(
							"bg-card min-w-0 rounded-2xl border p-6 sm:p-7",
							pageCategories.length === 1 && "md:col-span-2",
						)}
					>
						<div className="border-border mb-5 border-b pb-5">
							<p className="text-muted-foreground font-mono text-[0.6rem] tracking-[0.15em] uppercase">
								Konular
							</p>
							<h2
								id={`kategori-${category.id}`}
								className="mt-2 text-2xl font-semibold tracking-[-0.04em]"
							>
								{category.title}
							</h2>
						</div>
						<div
							className={cn(
								"grid gap-2",
								pageCategories.length === 1 && "sm:grid-cols-2 lg:grid-cols-3",
							)}
						>
							{category.pages.map((page) => (
								<Link
									key={page.id}
									href={`/blog/${page.slug}`}
									className="group hover:bg-secondary hover:border-border flex items-center justify-between gap-4 rounded-xl border border-transparent px-3 py-3 transition-colors"
								>
									<div>
										<h3 className="font-medium">{page.title}</h3>
										<p className="text-muted-foreground mt-1 font-mono text-[0.6rem] uppercase">
											{page.pageType === "Bloglar" ? `${page.postCount ?? 0} yazı` : page.pageType}
										</p>
									</div>
									<ArrowUpRight
										className="text-muted-foreground group-hover:text-electric size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
										aria-hidden="true"
									/>
								</Link>
							))}
						</div>
					</section>
				))}
			</div>
		</>
	);
}
