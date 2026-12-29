import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { BlogArchive } from "@/components/features/blog/blog-archive";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { PageHeader } from "@/components/shared/page-header";
import { type BlogSummary, toBlogSummary } from "@/lib/blog";
import { getAllBlogs, getPageCategories } from "@/lib/content";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = {
	title: "Tüm Sayfalar | KetaLearn",
	description:
		"Üniversite taban puanları, bölüm tanıtımları, videolar ve blog yazıları — tüm KetaLearn içerikleri.",
	alternates: { canonical: canonicalUrl("/sayfalar") },
};

/** The newest posts, in rows as tall as a category's so that both cards end level. */
function RecentPosts({ posts }: Readonly<{ posts: BlogSummary[] }>) {
	if (!posts.length) return null;
	return (
		<section className="bg-card min-w-0 rounded-2xl border p-6 sm:p-7">
			<div className="border-border mb-6 border-b pb-5">
				<p className="text-muted-foreground font-mono text-[0.6rem] tracking-[0.15em] uppercase">
					Yeni eklenenler
				</p>
				<h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em]">Son yazılar</h2>
			</div>
			<div className="grid gap-2">
				{posts.map((post) => (
					<Link
						key={post.id}
						href={post.href}
						className="group hover:bg-secondary hover:border-border flex min-w-0 items-center justify-between gap-4 rounded-xl border border-transparent px-3 py-3 transition-colors"
					>
						<div className="min-w-0">
							<h3 className="truncate font-medium" title={post.title}>
								{post.title}
							</h3>
							<p className="text-muted-foreground mt-1 font-mono text-[0.6rem] uppercase">
								<time dateTime={post.publishedAt}>{post.dateLabel}</time> · {post.minutes} dk okuma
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
	);
}

export default async function SayfalarPage() {
	const [pageCategories, blogs] = await Promise.all([getPageCategories(), getAllBlogs()]);
	const posts = blogs.map((blog) => toBlogSummary(blog));

	return (
		<>
			<BreadcrumbNav breadcrumbs={[{ label: "Sayfalar", href: "/sayfalar" }]} />
			<PageHeader
				eyebrow="İçerik haritası"
				title={
					<>
						Bilgiye açılan <span className="text-electric">tüm kapılar.</span>
					</>
				}
				description="Taban puanları, bölüm tanıtımları, videolar ve yazılar. Aradığın içeriğe doğrudan ulaş."
			/>
			<div className="grid gap-5 md:grid-cols-2">
				{pageCategories.map((category, categoryIndex) => (
					<Fragment key={category.id}>
						<section className="bg-card min-w-0 rounded-2xl border p-6 sm:p-7">
							<div className="border-border mb-6 flex items-start justify-between gap-4 border-b pb-5">
								<div>
									<p className="text-muted-foreground font-mono text-[0.6rem] tracking-[0.15em] uppercase">
										Arşiv / {String(categoryIndex + 1).padStart(2, "0")}
									</p>
									<h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em]">
										{category.title}
									</h2>
								</div>
								<span className="bg-accent text-ink flex size-9 items-center justify-center rounded-full">
									<ArrowUpRight className="size-4" aria-hidden="true" />
								</span>
							</div>
							<div className="grid gap-2">
								{category.pages.map((page) => (
									<Link
										key={page.id}
										href={`/sayfalar/${page.slug}`}
										className="group hover:bg-secondary hover:border-border flex items-center justify-between gap-4 rounded-xl border border-transparent px-3 py-3 transition-colors"
									>
										<div>
											<h3 className="font-medium">{page.title}</h3>
											{page.pageType && (
												<p className="text-muted-foreground mt-1 font-mono text-[0.6rem] uppercase">
													{page.pageType}
												</p>
											)}
										</div>
										<ArrowUpRight
											className="text-muted-foreground group-hover:text-electric size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
											aria-hidden="true"
										/>
									</Link>
								))}
							</div>
						</section>
						{/* One post per page of the category beside it: as many as fit its height. */}
						{categoryIndex === 0 && <RecentPosts posts={posts.slice(0, category.pages.length)} />}
					</Fragment>
				))}
			</div>
			<BlogArchive posts={posts} />
		</>
	);
}
