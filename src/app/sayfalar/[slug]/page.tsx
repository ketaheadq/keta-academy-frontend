import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import PermissionWarning from "@/components/shared/feedback/permission-warning";
import AdmissionGrid from "@/components/shared/grids/admission-grid";
import BlogGrid from "@/components/shared/grids/blog-grid";
import VideoGrid from "@/components/shared/grids/video-grid";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { generateSEOMetadata, generateStructuredData } from "@/lib/seo";
import {
	getAdmissionScoresByPage,
	getBlogsByPage,
	getPageBySlug,
	getVideosByPage,
} from "@/lib/strapi";
import AdmissionListing from "@/sections/admission-listing-wrapper";
import BlogListing from "@/sections/blog-listing-wrapper";
import VideoListing from "@/sections/video-listing-wrapper";

interface PageProps {
	params: Promise<{ slug: string }>;
}

// Generate metadata for SEO using the reusable utility
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
	const { slug } = await params;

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
		});
	} catch (error) {
		console.error("Error generating metadata:", error);
		return {
			title: "KetaLearn",
			description: "Eğitim platformu",
		};
	}
}

export default async function Page({ params }: Readonly<PageProps>) {
	const { slug } = await params;

	try {
		const page = await getPageBySlug(slug);

		if (!page) {
			notFound();
		}

		// Fetch content based on page type
		let content = null;
		let popularContent = null;
		let itemCount = 0;

		switch (page.pageType) {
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
								title={`Popüler ${page.title} taban puanları`}
							/>
						);
					}

					content = (
						<AdmissionGrid
							items={admissionScores}
							title={`Tüm ${page.title} taban puanları`}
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
							<VideoListing videos={popularVideos} title={`Popüler ${page.title} videolar`} />
						);
					}

					content = (
						<VideoGrid items={videos} title={`Tüm ${page.title} Videolar`} showRelatedData={true} />
					);
				}
				break;
			}

			case "Bloglar": {
				const blogs = await getBlogsByPage(slug);
				itemCount = blogs.length;

				if (blogs.length === 0) {
					content = (
						<PermissionWarning
							contentType="Blog Yazıları"
							endpoint={`blogs?filters[page][slug][$eq]=${slug}`}
						/>
					);
				} else {
					// Popular blogs
					const popularBlogs = blogs.filter((item) => item.isPopular);
					if (popularBlogs.length > 0) {
						popularContent = (
							<BlogListing blogs={popularBlogs} title={`Popüler ${page.title} yazıları`} />
						);
					}

					content = (
						<BlogGrid
							items={blogs}
							title={`Tüm ${page.title} Blog Yazıları`}
							showRelatedData={true}
						/>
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
		console.error("Error fetching page:", error);
		notFound();
	}
}
