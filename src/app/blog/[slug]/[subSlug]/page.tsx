import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import AdmissionScoreTableLoading from "@/components/features/admission/admission-score-table-loading";
import AdmissionScoreTableServer from "@/components/features/admission/admission-score-table-server";
import BlogPage from "@/components/features/blog/blog";
import VideoPage from "@/components/features/course/video";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import ExpandableContentCard from "@/components/shared/cards/expandable-content-card";
import { JsonLd } from "@/components/shared/json-ld";
import { LessonLoadingSkeleton } from "@/components/shared/loading-skeletons";
import { PageHeader } from "@/components/shared/page-header";
import { blogPath, lastModified, pickMorePosts } from "@/lib/blog";
import { blogLinks } from "@/lib/blog-links";
import {
	getAdmissionScoreBySlug,
	getBlogBySlug,
	getBlogsByPage,
	getPageBySlug,
	getPublishedCourses,
	getVideoBySlug,
} from "@/lib/content";
import { getDenemeler } from "@/lib/deneme-server";
import { withNotFoundHandler } from "@/lib/errors";
import { canonicalUrl, generateSEOMetadata, type SEOConfig, type SEOContent } from "@/lib/seo";
import { blogPostingGraph } from "@/lib/structured-data";
import { decodeSlug } from "@/lib/utils";
import RelatedDataSection from "@/sections/related-data-section";

interface PageProps {
	params: Promise<{ slug: string; subSlug: string }>;
}

/**
 * Rendered once per address on its first visit, then served from cache and refreshed in the
 * background at most every hour. Every visitor, and every crawler that does not run
 * scripts, gets the finished HTML with its metadata in <head> instead of a streamed skeleton.
 * Nothing here may read the request (cookies, headers, the query string), or the route falls
 * back to rendering per request.
 */
export const revalidate = 3600;

const decodeParams = (params: { slug: string; subSlug: string }) => ({
	slug: decodeSlug(params.slug),
	subSlug: decodeSlug(params.subSlug),
});

export function generateStaticParams() {
	return [];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
	const { slug, subSlug } = decodeParams(await params);

	try {
		const page = await getPageBySlug(slug);
		if (!page) {
			return {
				title: "Sayfa Bulunamadı",
				description: "Aradığınız sayfa bulunamadı.",
			};
		}

		// Get the specific content based on page type
		let content: SEOContent | null = null;
		let blogConfig: Partial<SEOConfig> = {};

		try {
			switch (page.pageType) {
				case "Üniversite Taban Puanları":
				case "Bölüm Taban Puanları": {
					content = await getAdmissionScoreBySlug(subSlug);
					break;
				}
				case "Videolar": {
					content = await getVideoBySlug(subSlug);
					break;
				}
				case "Bloglar": {
					const blog = await getBlogBySlug(subSlug);
					content = blog;
					if (blog) {
						// A post has one address, under its own page, whichever page it was opened from.
						const path = blogPath(blog, blog.page?.slug ?? slug);
						blogConfig = {
							url: canonicalUrl(path),
							image: blog.image
								? {
										url: blog.image.url,
										width: blog.image.width,
										height: blog.image.height,
										alt: blog.image.alternativeText,
									}
								: null,
							publishedTime: blog.publishedAt,
							modifiedTime: lastModified(blog),
							section: page.title,
							alternateTypes: {
								"text/markdown": canonicalUrl(`${path}.md`),
								"application/rss+xml": canonicalUrl("/feed.xml"),
							},
						};
					}
					break;
				}
			}
		} catch (contentError) {
			console.warn(`Warning: Could not fetch content for ${page.pageType}:`, contentError);
			// Continue with page-level SEO if content fetch fails
		}

		// Use content-specific SEO if available, otherwise fall back to page SEO
		const seoContent = content || page;

		return generateSEOMetadata(seoContent, {
			url: `${process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud"}/blog/${slug}/${subSlug}`,
			type: "article",
			...blogConfig,
		});
	} catch (error) {
		console.error("Error generating metadata:", error);
		return {
			title: "Sayfa Yükleniyor",
			description: "Sayfa yüklenirken bir hata oluştu.",
		};
	}
}

export default async function SayfaDetayi({ params }: Readonly<PageProps>) {
	const { slug, subSlug } = decodeParams(await params);

	const page = await getPageBySlug(slug);
	if (!page) {
		notFound();
	}

	// --- Define shared breadcrumb ---
	const breadcrumbs = [
		{ label: page.title, href: `/blog/${slug}` },
		{ label: "Yükleniyor...", href: `/blog/${slug}/${subSlug}` },
	];

	// --- Map pageType to data fetching and rendering ---
	switch (page.pageType) {
		case "Üniversite Taban Puanları":
		case "Bölüm Taban Puanları": {
			return await withNotFoundHandler(
				async () => {
					const admissionScore = await getAdmissionScoreBySlug(subSlug);
					if (!admissionScore) notFound();

					const relatedData = admissionScore.related_datas?.map((data) => ({
						title: data.title,
						href: `/blog/${slug}/${data.slug}`,
					}));

					const getTitle = () => {
						if (admissionScore.university) {
							return "Okul Detayları";
						}
						if (admissionScore.department) {
							return "Bölüm Detayları";
						}
						return "Genel Detaylar";
					};

					const getContent = () => {
						if (admissionScore.university) {
							return admissionScore.university.content;
						}
						if (admissionScore.department) {
							return admissionScore.department.content;
						}
						if (admissionScore.content) {
							return admissionScore.content;
						}
						return [];
					};

					return (
						<div className="">
							<BreadcrumbNav
								breadcrumbs={[
									...breadcrumbs.slice(0, 1),
									{
										label: admissionScore.title,
										href: `/blog/${slug}/${subSlug}`,
									},
								]}
							/>
							<div className="space-y-6">
								<PageHeader
									eyebrow={page.pageType}
									title={admissionScore.title}
									description="Taban puanlarını karşılaştır, filtrele ve bölüm detaylarını incele."
								/>
								{admissionScore.university ||
								admissionScore.department ||
								admissionScore.content ? (
									<ExpandableContentCard title={getTitle()} content={getContent()} />
								) : null}
								<Suspense fallback={<AdmissionScoreTableLoading />}>
									<AdmissionScoreTableServer
										slug={admissionScore.slug}
										title={admissionScore.title}
									/>
								</Suspense>
							</div>
							{relatedData && <RelatedDataSection title="İlgili Sayfalar" items={relatedData} />}
						</div>
					);
				},
				<div className="">
					<BreadcrumbNav breadcrumbs={breadcrumbs} />
					<div className="space-y-6">
						<div className="text-center">
							<h1 className="text-destructive mb-4 text-2xl font-bold">
								Veri Yüklenirken Hata Oluştu
							</h1>
							<p className="text-muted-foreground">
								{page.pageType} verisi yüklenirken bir hata oluştu. Lütfen daha sonra tekrar
								deneyin.
							</p>
						</div>
					</div>
				</div>,
				{
					contentType: page.pageType,
					requestedSlug: subSlug,
					parentSlug: slug,
				},
			);
		}

		case "Videolar": {
			return await withNotFoundHandler(
				async () => {
					const video = await getVideoBySlug(subSlug);
					if (!video) notFound();

					const relatedData = video.related_datas?.map((data) => ({
						title: data.title,
						href: `/blog/${slug}/${data.slug}`,
					}));

					return (
						<div className="">
							<BreadcrumbNav
								breadcrumbs={[
									...breadcrumbs.slice(0, 1),
									{ label: video.title, href: `/blog/${slug}/${subSlug}` },
								]}
							/>
							{/* The player picks its video from `?video=`, which only the browser knows. */}
							<Suspense fallback={<LessonLoadingSkeleton />}>
								<VideoPage video={video} />
							</Suspense>
							{relatedData && (
								<div className="space-y-6">
									<RelatedDataSection title="İlgili Videolar" items={relatedData} />
								</div>
							)}
						</div>
					);
				},
				<div className="">
					<BreadcrumbNav breadcrumbs={breadcrumbs} />
					<div className="space-y-6">
						<div className="text-center">
							<h1 className="text-destructive mb-4 text-2xl font-bold">
								Veri Yüklenirken Hata Oluştu
							</h1>
							<p className="text-muted-foreground">
								Video verisi yüklenirken bir hata oluştu. Lütfen daha sonra tekrar deneyin.
							</p>
						</div>
					</div>
				</div>,
				{
					contentType: "Videolar",
					requestedSlug: subSlug,
					parentSlug: slug,
				},
			);
		}

		case "Bloglar": {
			return await withNotFoundHandler(
				async () => {
					const [blog, siblings, denemeler, courses] = await Promise.all([
						getBlogBySlug(subSlug),
						getBlogsByPage(slug),
						getDenemeler(),
						getPublishedCourses(undefined, 3600).catch(() => []),
					]);
					if (!blog) notFound();
					// A post has one address, under its own page. Old addresses (the post moved to
					// another page) and links through another page send readers and crawlers there.
					if (blog.page?.slug && blog.page.slug !== slug) {
						permanentRedirect(encodeURI(blogPath(blog)));
					}

					return (
						<>
							<JsonLd data={blogPostingGraph(blog, page)} />
							<BreadcrumbNav
								breadcrumbs={[
									...breadcrumbs.slice(0, 1),
									{ label: blog.title, href: `/blog/${slug}/${subSlug}` },
								]}
							/>
							<BlogPage
								blog={blog}
								page={page}
								more={pickMorePosts(blog, siblings, slug)}
								links={blogLinks(blog, slug, denemeler, courses)}
							/>
						</>
					);
				},
				<div className="">
					<BreadcrumbNav breadcrumbs={breadcrumbs} />
					<div className="space-y-6">
						<div className="text-center">
							<h1 className="text-destructive mb-4 text-2xl font-bold">
								Veri Yüklenirken Hata Oluştu
							</h1>
							<p className="text-muted-foreground">
								Blog verisi yüklenirken bir hata oluştu. Lütfen daha sonra tekrar deneyin.
							</p>
						</div>
					</div>
				</div>,
				{
					contentType: "Bloglar",
					requestedSlug: subSlug,
					parentSlug: slug,
				},
			);
		}

		default:
			return (
				<div className="container mx-auto px-4 py-8 text-center">
					<h1 className="text-2xl font-bold">Desteklenmeyen sayfa türü</h1>
				</div>
			);
	}
}
