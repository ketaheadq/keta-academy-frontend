import type { Metadata } from "next";
import { notFound, unstable_rethrow } from "next/navigation";
import type { ReactNode } from "react";
import BlogCollection from "@/components/features/blog/blog-collection";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import EmptyContent from "@/components/shared/feedback/empty-content";
import AdmissionGrid from "@/components/shared/grids/admission-grid";
import VideoGrid from "@/components/shared/grids/video-grid";
import { JsonLd } from "@/components/shared/json-ld";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { getAdmissionScoresByPage, getPageBySlug, getVideosByPage } from "@/lib/content";
import { canonicalUrl, generateSEOMetadata, generateStructuredData } from "@/lib/seo";
import { decodeSlug } from "@/lib/utils";
import AdmissionListing from "@/sections/admission-listing-wrapper";
import VideoListing from "@/sections/video-listing-wrapper";

interface PageProps {
	params: Promise<{ slug: string }>;
}

// Rendered on the first visit, then served from cache and refreshed at most every hour.
export const revalidate = 3600;

export function generateStaticParams() {
	return [];
}

// Generate metadata for SEO using the reusable utility
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
	const slug = decodeSlug((await params).slug);

	try {
		const page = await getPageBySlug(slug);

		if (!page) {
			return {
				title: "Sayfa Bulunamadı",
				description: "Aradığınız sayfa mevcut değil.",
			};
		}

		// A topic whose title is only its name ("Sınavlar") says what the page holds.
		const named = page.SEO?.metaTitle && page.SEO.metaTitle !== page.title;
		const title =
			!named && page.pageType === "Bloglar" ? `${page.title}: Yazılar ve Rehberler` : undefined;

		const topic = title && page.SEO ? { ...page, SEO: { ...page.SEO, metaTitle: title } } : page;

		return generateSEOMetadata(topic, {
			...(title && { title }),
			url: `${process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud"}/blog/${slug}`,
			type: "website",
			...(page.pageType === "Bloglar" && {
				alternateTypes: { "application/rss+xml": canonicalUrl("/feed.xml") },
			}),
		});
	} catch (error) {
		console.error("Error generating metadata:", error);
		return {
			title: "KetaLearn",
			description: "Eğitim platformu",
		};
	}
}

interface PageContent {
	content: ReactNode;
	popularContent: ReactNode;
	itemCount: number;
}

/** The listing a page shows, chosen by its page type, with its popular items and item count. */
async function loadPageContent(
	pageType: string,
	title: string,
	slug: string,
): Promise<PageContent> {
	let content: ReactNode = null;
	let popularContent: ReactNode = null;
	let itemCount = 0;

	switch (pageType) {
		case "Üniversite Taban Puanları":
		case "Bölüm Taban Puanları": {
			const admissionScores = await getAdmissionScoresByPage(slug);
			itemCount = admissionScores.length;

			if (admissionScores.length === 0) {
				content = <EmptyContent what="taban puanı" />;
			} else {
				// Popular admission scores
				const popularAdmissionScores = admissionScores.filter((item) => item.isPopular);
				if (popularAdmissionScores.length > 0) {
					popularContent = (
						<AdmissionListing
							admissionScores={popularAdmissionScores}
							title={`Popüler ${title} taban puanları`}
						/>
					);
				}

				content = (
					<AdmissionGrid
						items={admissionScores}
						title={`Tüm ${title} taban puanları`}
						showRelatedData={true}
					/>
				);
			}
			break;
		}

		case "Videolar": {
			const videos = await getVideosByPage(slug);
			itemCount = videos.length;

			if (videos.length === 0) {
				content = <EmptyContent what="video" />;
			} else {
				// Popular videos
				const popularVideos = videos.filter((item) => item.isPopular);
				if (popularVideos.length > 0) {
					popularContent = (
						<VideoListing videos={popularVideos} title={`Popüler ${title} videolar`} />
					);
				}

				content = (
					<VideoGrid items={videos} title={`Tüm ${title} Videolar`} showRelatedData={true} />
				);
			}
			break;
		}

		case "Hesaplama Araçları":
			content = (
				<section className="text-center">
					<h2 className="mb-4 text-2xl font-bold">Hesaplama Araçları</h2>
					<p className="text-muted-foreground">Calculation tools will be implemented here</p>
				</section>
			);
			break;

		default:
			content = (
				<section className="text-center">
					<div className="prose prose-lg mx-auto">
						<p className="text-muted-foreground mx-auto max-w-3xl text-xl">Sayfa yüklenemedi.</p>
					</div>
				</section>
			);
	}

	return { content, popularContent, itemCount };
}

export default async function Page({ params }: Readonly<PageProps>) {
	const slug = decodeSlug((await params).slug);

	try {
		const page = await getPageBySlug(slug);

		if (!page) {
			notFound();
		}

		// Blog collections have their own layout and structured data.
		if (page.pageType === "Bloglar") return <BlogCollection page={page} />;

		const { content, popularContent, itemCount } = await loadPageContent(
			page.pageType,
			page.title,
			slug,
		);

		// Generate structured data using the utility
		const structuredData = generateStructuredData(page, {
			url: `${process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud"}/blog/${slug}`,
		}) as Record<string, unknown>;

		// Add item count to structured data if available
		if (itemCount > 0) {
			structuredData.mainEntity = {
				"@type": "ItemList",
				numberOfItems: itemCount,
				name: page.title,
			};
		}

		return (
			<>
				{/* Structured Data */}
				<JsonLd data={structuredData} />

				<div>
					<BreadcrumbNav breadcrumbs={[{ label: page.title, href: `/blog/${slug}` }]} />
					<PageHeader
						eyebrow={page.pageType}
						title={page.title}
						description={
							page.SEO?.metaDescription ||
							"Güncel içerikleri keşfet, filtrele ve aradığın bilgiye hızlıca ulaş."
						}
						actions={
							itemCount > 0 ? <Badge variant="secondary">{itemCount} içerik</Badge> : undefined
						}
					/>

					{/* Popular Items Section */}
					{popularContent}

					{/* Main Content */}
					{content}
				</div>
			</>
		);
	} catch (error) {
		// notFound() is rethrown as is. Any other failure (the database unreachable) must not become a
		// cached 404: thrown, it keeps the last good copy and Google sees a retryable 5xx.
		unstable_rethrow(error);
		console.error("Error fetching page:", error);
		throw error;
	}
}
