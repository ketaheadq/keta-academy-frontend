import { ArrowRight, CalendarDays, Clock, RefreshCw } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { BlogLinks } from "@/components/features/blog/blog-links";
import BlogRichTextRenderer, { Caption } from "@/components/features/blog/blog-rich-text-renderer";
import { BlogShare } from "@/components/features/blog/blog-share";
import { BlogToc } from "@/components/features/blog/blog-toc";
import { CardReveal } from "@/components/motion/card-reveal";
import { Reveal } from "@/components/motion/reveal";
import BlogCard from "@/components/shared/cards/blog-card";
import { BrandMark } from "@/components/ui/brand-mark";
import { absoluteUrl, type BlogSummary, blogPath, buildArticle, formatBlogDate } from "@/lib/blog";
import type { BlogLink } from "@/lib/blog-links";
import type { CmsBlog, CmsPage } from "@/lib/cms";
import { cn } from "@/lib/utils";

interface BlogPageProps {
	blog: CmsBlog;
	/** The collection the post belongs to. */
	page: Pick<CmsPage, "slug" | "title">;
	/** Other posts to read next, most relevant first. */
	more: BlogSummary[];
	/** The calculator, exam and written-exam page on the post's subject. */
	links: BlogLink[];
}

const metaItemClass = "inline-flex items-center gap-1.5";

/**
 * A blog post: title and summary, cover, the text with its table of contents beside it, then
 * where to go next. Rendered on the server; only the contents rail and share row hydrate.
 */
export default function BlogPage({ blog, page, more, links }: Readonly<BlogPageProps>) {
	const article = buildArticle(blog);
	const path = blogPath(blog, page.slug);
	const url = absoluteUrl(path);
	const summary = blog.SEO?.metaDescription?.trim();
	const published = formatBlogDate(blog.publishedAt);
	const updated = formatBlogDate(blog.updatedAt);
	const share = <BlogShare url={url} title={blog.title} markdownUrl={`${path}.md`} />;

	return (
		<>
			<article className="blog-article mx-auto max-w-6xl">
				<div className="reading-progress" aria-hidden="true" />

				<header className="pt-2 sm:pt-6">
					<p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold">
						<Link href={`/sayfalar/${page.slug}`} className="accent-link text-electric">
							{page.title}
						</Link>
						{blog.category && (
							<>
								<span aria-hidden="true" className="bg-accent size-1.5 rounded-full" />
								<span className="text-muted-foreground">{blog.category}</span>
							</>
						)}
					</p>
					<h1
						id="article-title"
						className="font-display mt-5 max-w-4xl text-[clamp(2.1rem,5.4vw,4rem)] leading-[1.05] font-extrabold tracking-[-0.045em] text-balance"
					>
						{blog.title}
					</h1>
					{summary && (
						<p
							id="article-summary"
							className="text-muted-foreground mt-6 max-w-3xl text-lg leading-relaxed text-pretty sm:text-xl"
						>
							{summary}
						</p>
					)}

					<div className="mt-8 flex flex-col gap-4 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
						<div className="text-muted-foreground flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
							<span className={metaItemClass}>
								<CalendarDays className="size-4" aria-hidden="true" />
								<time dateTime={blog.publishedAt}>{published}</time>
							</span>
							<span className={metaItemClass}>
								<Clock className="size-4" aria-hidden="true" />
								{article.minutes} dk okuma
							</span>
							{updated && updated !== published && (
								<span className={metaItemClass}>
									<RefreshCw className="size-4" aria-hidden="true" />
									Güncellendi: <time dateTime={blog.updatedAt}>{updated}</time>
								</span>
							)}
						</div>
						{share}
					</div>
				</header>

				{blog.image && (
					<figure className="mt-8 sm:mt-10">
						<div className="relative">
							{/* A blurred copy behind the cover gives it a glow in the photo's own colours. */}
							<Image
								src={blog.image.url}
								alt=""
								aria-hidden="true"
								fill
								sizes="160px"
								className="hidden translate-y-8 scale-[0.92] object-cover opacity-45 blur-3xl saturate-150 md:block"
							/>
							<div className="bg-secondary relative aspect-[16/10] overflow-hidden rounded-3xl border sm:aspect-[2/1] sm:rounded-[2rem]">
								<Image
									src={blog.image.url}
									alt={blog.image.alternativeText || blog.title}
									fill
									preload
									sizes="(min-width: 1280px) 1152px, 100vw"
									className="blog-hero-image object-cover"
								/>
							</div>
						</div>
						{article.coverCaption && (
							<figcaption className="text-muted-foreground relative mt-3 text-center text-xs leading-relaxed [&_a]:underline [&_a]:underline-offset-2">
								<Caption text={article.coverCaption} />
							</figcaption>
						)}
					</figure>
				)}

				<div className="mt-10 grid gap-8 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-14 xl:grid-cols-[minmax(0,1fr)_19rem]">
					{/* Without a contents list the rail only holds the desktop call to action. */}
					<aside className={cn("lg:order-2", article.outline.length < 2 && "hidden lg:block")}>
						<div className="space-y-4 lg:sticky lg:top-24">
							<BlogToc headings={article.outline} />
							<Link
								href="/deneme-sinavlari"
								className="console holo-edge group relative hidden rounded-3xl p-6 lg:block"
							>
								<p className="text-xs font-semibold tracking-[0.08em] text-[#8FA8FF] uppercase">
									Sıra sende
								</p>
								<p className="font-display mt-2 text-xl leading-tight font-bold tracking-[-0.03em]">
									Bir deneme çöz, eksiğini gör.
								</p>
								<p className="mt-2 text-sm text-white/65">Ücretsiz, kayıt gerekmez.</p>
								<span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#FBBF24]">
									Denemeye başla
									<ArrowRight
										className="size-4 transition-transform duration-300 group-hover:translate-x-1"
										aria-hidden="true"
									/>
								</span>
							</Link>
						</div>
					</aside>

					<div className="min-w-0 lg:order-1">
						<BlogRichTextRenderer blocks={article.blocks} className="max-w-[46rem]" />

						<footer className="mt-14 max-w-[46rem]">
							<BlogLinks links={links} />
							<div className="flex flex-wrap items-center justify-between gap-4 border-y py-5">
								<p className="font-display text-lg font-bold tracking-[-0.02em]">
									Yazıyı faydalı bulduysan paylaş
								</p>
								{share}
							</div>
							<div className="bg-card mt-8 flex gap-4 rounded-3xl border p-5 sm:gap-5 sm:p-6">
								<BrandMark className="size-11 sm:size-12" />
								<div>
									<p className="text-muted-foreground text-xs font-semibold tracking-[0.08em] uppercase">
										Yayıncı
									</p>
									<p className="font-display mt-1 text-lg font-bold tracking-[-0.02em]">
										KetaLearn
									</p>
									<p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
										5–12. sınıf öğrencileri için ücretsiz dersler, deneme sınavları ve rehber
										yazılar hazırlayan eğitim platformu.
									</p>
									<p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
										<Link href="/kurslar" className="accent-link text-electric">
											Dersler
										</Link>
										<Link href="/deneme-sinavlari" className="accent-link text-electric">
											Deneme sınavları
										</Link>
									</p>
								</div>
							</div>
						</footer>
					</div>
				</div>
			</article>

			{more.length > 0 && (
				<section aria-labelledby="more-posts" className="mx-auto mt-16 max-w-6xl border-t pt-12">
					<Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
						<div>
							<p className="eyebrow mb-3">Okumaya devam et</p>
							<h2 id="more-posts" className="section-title">
								Sıradaki yazılar
							</h2>
						</div>
						<Link
							href={`/sayfalar/${page.slug}`}
							className="accent-link text-electric inline-flex items-center gap-1.5 text-sm font-semibold"
						>
							Tüm yazılar
							<ArrowRight className="size-4" aria-hidden="true" />
						</Link>
					</Reveal>
					<div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
						{more.map((post, index) => (
							<CardReveal key={post.id} kind="curtain" index={index}>
								<BlogCard post={post} />
							</CardReveal>
						))}
					</div>
				</section>
			)}
		</>
	);
}
