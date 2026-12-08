import type { Metadata } from "next";
import { notFound, unstable_rethrow } from "next/navigation";
import type { ReactNode } from "react";
import BlogCollection from "@/components/features/blog/blog-collection";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import PermissionWarning from "@/components/shared/feedback/permission-warning";
import AdmissionGrid from "@/components/shared/grids/admission-grid";
import VideoGrid from "@/components/shared/grids/video-grid";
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

// Rendered on the first visit, then served from cache and refreshed at most every five minutes.
export const revalidate = 300;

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

		return generateSEOMetadata(page, {
			url: `${process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud"}/sayfalar/${slug}`,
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
				content = (
					<PermissionWarning
						contentType="Taban Puanları"
						endpoint={`admission-scores?filters[page][slug][$eq]=${slug}`}
					/>
				);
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
				content = (
					<PermissionWarning
						contentType="Videolar"
						endpoint={`videos?filters[page][slug][$eq]=${slug}`}
					/>
				);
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
			url: `${process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud"}/sayfalar/${slug}`,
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
				<script
					type="application/ld+json"
					dangerouslySetInnerHTML={{
						__html: JSON.stringify(structuredData),
					}}
				/>

				<div>
					<BreadcrumbNav breadcrumbs={[{ label: page.title, href: `/sayfalar/${slug}` }]} />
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
		// notFound() is rethrown as is. Any other failure (Strapi unreachable) must not become a
		// cached 404: thrown, it keeps the last good copy and Google sees a retryable 5xx.
		unstable_rethrow(error);
		console.error("Error fetching page:", error);
		throw error;
	}
}
