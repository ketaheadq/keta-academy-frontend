import type { Metadata } from "next";
import type {
	CmsAdmissionScore,
	CmsBlog,
	CmsCourse,
	CmsLesson,
	CmsPage,
	CmsPageSEO,
	CmsSEO,
	CmsSubject,
	CmsTutoringProfile,
	CmsVideo,
} from "./cms";
import { tutorPath } from "./cms";
import { SHARE_CARD } from "./share-card";

// Types for different content that can have SEO
export type SEOContent =
	CmsPage | CmsCourse | CmsBlog | CmsVideo | CmsAdmissionScore | CmsSubject | CmsLesson;

interface SEOImage {
	url: string;
	width?: number;
	height?: number;
	alt?: string | null;
}

export interface SEOConfig {
	title?: string;
	description?: string;
	keywords?: string[];
	type?: "website" | "article";
	/** Share image used when the content has no SEO image of its own. */
	image?: SEOImage | null;
	url?: string;
	siteName?: string;
	twitterHandle?: string;
	locale?: string;
	/** Articles only: when it was published and last changed (ISO), and its section. */
	publishedTime?: string;
	modifiedTime?: string;
	section?: string;
	/** Other formats of the same page, by MIME type: `{ "text/markdown": url }`. */
	alternateTypes?: Record<string, string>;
}

// Default SEO configuration
const DEFAULT_SEO: Required<Pick<SEOConfig, "siteName" | "twitterHandle" | "locale" | "type">> = {
	siteName: "KetaLearn",
	twitterHandle: "@ketalearn",
	locale: "tr_TR",
	type: "website",
};

/** Absolute origin for canonical URLs; trailing slash stripped as in sitemap.ts. */
export const SITE_ORIGIN = (
	process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud"
).replace(/\/$/, "");

/** Canonical URL for an App Router path, e.g. `canonicalUrl("/dersler")`. */
export function canonicalUrl(path: string): string {
	const normalizedPath = path.startsWith("/") ? path : `/${path}`;
	return `${SITE_ORIGIN}${normalizedPath}`;
}

/** Texts typed in the panel spell the name "Keta Learn" here and there. */
function oneBrandSpelling(text: string, siteName: string): string {
	return text.replace(/Keta\s+Learn/gi, siteName);
}

/** A title typed in the panel: the name spelled one way, and added when it is missing. */
export function brandedTitle(title: string, siteName = DEFAULT_SEO.siteName): string {
	const fixed = oneBrandSpelling(title, siteName).trim();
	return fixed.includes(siteName) ? fixed : `${fixed} | ${siteName}`;
}

/**
 * Generate metadata for any content type with SEO support
 */
export function generateSEOMetadata(
	content: SEOContent,
	config: Partial<SEOConfig> = {},
): Metadata {
	const seoConfig = { ...DEFAULT_SEO, ...config };

	// Extract SEO data if available (for pages)
	const seoData: (CmsSEO & Partial<CmsPageSEO>) | undefined =
		"SEO" in content && content.SEO ? content.SEO : undefined;

	// Generate title
	const title = brandedTitle(
		seoData?.metaTitle || config.title || generateDefaultTitle(content, seoConfig.siteName),
		seoConfig.siteName,
	);

	// Generate description
	const description = oneBrandSpelling(
		seoData?.metaDescription || config.description || generateDefaultDescription(content),
		seoConfig.siteName,
	);

	// Generate keywords
	const keywords =
		seoData?.keywords ||
		(config.keywords ? config.keywords.join(", ") : undefined) ||
		generateDefaultKeywords(content);

	// Generate canonical URL
	const canonicalUrl = seoData?.canonicalURL || config.url || generateDefaultURL(content);

	// Check if indexing is prevented
	const preventIndexing = seoData?.preventIndexing || false;

	const shortDescription = description?.substring(0, 160) || "";
	const image: SEOImage | null = seoData?.metaImage
		? {
				url: seoData.metaImage.url,
				width: seoData.metaImage.width,
				height: seoData.metaImage.height,
				alt: seoData.metaImage.alternativeText,
			}
		: (config.image ?? null);
	// How much of the page a crawler may quote or preview.
	const previewLimits = {
		"max-video-preview": -1,
		"max-image-preview": "large",
		"max-snippet": -1,
	} as const;

	return {
		title,
		description: shortDescription,
		keywords,
		authors: [{ name: seoConfig.siteName }],
		publisher: seoConfig.siteName,
		robots: {
			index: !preventIndexing,
			follow: !preventIndexing,
			// Googlebot reads its own tag; everyone else (Bing, and the answer engines built on
			// it) reads this one, so the limits are lifted here too.
			...(!preventIndexing && previewLimits),
			googleBot: {
				index: !preventIndexing,
				follow: !preventIndexing,
				...previewLimits,
			},
		},
		openGraph: {
			title,
			description: shortDescription,
			type: seoConfig.type,
			locale: seoConfig.locale,
			siteName: seoConfig.siteName,
			...(canonicalUrl && { url: canonicalUrl }),
			images: [
				image
					? {
							url: image.url,
							width: image.width,
							height: image.height,
							alt: image.alt || title || "",
						}
					: SHARE_CARD,
			],
			...(seoConfig.type === "article" &&
				config.publishedTime && {
					publishedTime: config.publishedTime,
					modifiedTime: config.modifiedTime ?? config.publishedTime,
					authors: [seoConfig.siteName],
					...(config.section && { section: config.section }),
				}),
		},
		twitter: {
			// Without images here, Next.js copies the ones from openGraph.
			card: "summary_large_image",
			title,
			description: shortDescription,
			...(image && { images: [image.url] }),
		},
		...((canonicalUrl || config.alternateTypes) && {
			alternates: {
				...(canonicalUrl && { canonical: canonicalUrl }),
				...(config.alternateTypes && { types: config.alternateTypes }),
			},
		}),
	};
}

/**
 * Generate structured data for any content type
 */
export function generateStructuredData(
	content: SEOContent,
	config: Partial<SEOConfig> = {},
): object {
	const seoConfig = { ...DEFAULT_SEO, ...config };

	// Safely resolve required fields with fallbacks
	const siteName = seoConfig.siteName || "KetaLearn";
	const baseUrl = (process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud").trim();
	const contentUrl = config.url || generateDefaultURL(content);

	const baseSchema = {
		"@context": "https://schema.org",
		"@type": "WebPage",
		name: content.title,
		description: generateDefaultDescription(content),
		...(contentUrl && { url: contentUrl }),
		inLanguage: "tr-TR",
		isPartOf: {
			"@type": "WebSite",
			name: siteName,
			url: baseUrl,
		},
	};

	if ("pageType" in content) {
		return {
			...baseSchema,
			"@type": "WebPage",
			breadcrumb: {
				"@type": "BreadcrumbList",
				itemListElement: [
					{
						"@type": "ListItem",
						position: 1,
						name: "Ana Sayfa",
						item: baseUrl,
					},
					...(contentUrl
						? [
								{
									"@type": "ListItem",
									position: 2,
									name: content.title,
									item: contentUrl,
								},
							]
						: []),
				],
			},
		};
	}

	if ("videoURL" in content || "href" in content) {
		return {
			...baseSchema,
			"@type": "VideoObject",
			name: content.title,
			description: generateDefaultDescription(content),
			uploadDate: content.publishedAt || new Date().toISOString(),
		};
	}

	if ("content" in content && Array.isArray(content.content)) {
		return {
			...baseSchema,
			"@type": "Article",
			headline: content.title,
			datePublished: content.publishedAt,
			dateModified: content.updatedAt,
			author: {
				"@type": "Organization",
				name: siteName,
			},
		};
	}

	return baseSchema;
}

// Helper functions
function generateDefaultTitle(content: SEOContent, siteName: string): string {
	return `${content.title} | ${siteName}`;
}

const PAGE_TYPE_DESCRIPTIONS: Record<CmsPage["pageType"], string> = {
	"Üniversite Taban Puanları":
		"Güncel üniversite taban puanları, sıralama bilgileri ve detaylı analiz. 2024 YKS taban puanları ve başarı sıralamaları.",
	"Bölüm Taban Puanları":
		"Bölüm bazında taban puanları, kontenjanlar ve yerleştirme bilgileri. YKS tercih rehberi.",
	Videolar:
		"Eğitim videoları, ders anlatımları ve motivasyon içerikleri. Ücretsiz online eğitim videoları.",
	Bloglar: "Eğitim blog yazıları, sınav hazırlık ipuçları ve akademik rehberlik içerikleri.",
	"Hesaplama Araçları": "KetaLearn",
};

function generateDefaultDescription(content: SEOContent): string {
	if ("pageType" in content) {
		return `${content.title} - ${PAGE_TYPE_DESCRIPTIONS[content.pageType]}`;
	}
	if ("description" in content && content.description) {
		return content.description;
	}
	if ("content" in content && Array.isArray(content.content)) {
		const text = content.content
			.map((block) => {
				const firstChild = block.children[0];
				return firstChild && "text" in firstChild ? firstChild.text : undefined;
			})
			.find((text) => Boolean(text?.trim()));
		return text?.substring(0, 160) || `${content.title} - KetaLearn blog yazısı`;
	}

	return `${content.title} - KetaLearn`;
}

function generateDefaultKeywords(content: SEOContent): string {
	const baseKeywords = ["KetaLearn", "eğitim", "online eğitim"];

	if ("pageType" in content) {
		switch (content.pageType) {
			case "Üniversite Taban Puanları":
			case "Bölüm Taban Puanları":
				baseKeywords.push(
					"taban puanları",
					"üniversite",
					"YKS",
					"sınav hazırlık",
					"tercih rehberi",
				);
				break;
			case "Videolar":
				baseKeywords.push("eğitim videoları", "ders anlatımı", "online ders", "video dersler");
				break;
			case "Bloglar":
				baseKeywords.push("blog", "eğitim makaleleri", "sınav ipuçları", "akademik rehberlik");
				break;
		}
	} else if ("subject" in content && content.subject) {
		// Course content
		baseKeywords.push("ders", content.subject.title);
	} else if ("href" in content) {
		// Video content
		baseKeywords.push("video", "eğitim videosu", "ders anlatımı");
	} else if ("content" in content && Array.isArray(content.content)) {
		// Blog content
		baseKeywords.push("blog", "makale", "eğitim yazısı");
	}

	baseKeywords.push(content.title);
	return baseKeywords.join(", ");
}

function generateDefaultURL(content: SEOContent): string | undefined {
	const baseUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud";

	// Videos, blogs and admission scores have no route of their own: they render
	// under their parent page at /blog/[page]/[slug]. Without that parent slug
	// there is no valid URL to point at, and a canonical to a 404 is worse than
	// none, so return undefined and let the caller omit it.
	const parentPageSlug =
		"page" in content ? (content.page as CmsPage | undefined)?.slug : undefined;
	const underParentPage = parentPageSlug
		? `${baseUrl}/blog/${parentPageSlug}/${content.slug}`
		: undefined;

	if ("pageType" in content) {
		return `${baseUrl}/blog/${content.slug}`;
	}
	if ("course_lessons" in content) {
		return `${baseUrl}/dersler/${content.slug}`;
	}
	// CmsSubject: title/description/slug only, and it is the /konular listing route.
	if (!("content" in content) && !("href" in content) && !("videoURL" in content)) {
		return `${baseUrl}/konular/${content.slug}`;
	}
	if ("href" in content || "tableData" in content || Array.isArray(content.content)) {
		return underParentPage;
	}
	// CmsLesson: shown inside its course, addressed as /dersler/<course>/<lesson slug>.
	return undefined;
}

/**
 * Structured data (schema.org ItemList of Person) for the tutoring listing.
 * Uses each profile's SEO component when filled in, falling back to its own fields.
 */
export function generateTutoringStructuredData(
	profiles: CmsTutoringProfile[],
	url: string,
): object {
	return {
		"@context": "https://schema.org",
		"@type": "ItemList",
		url,
		itemListElement: profiles.map((profile, index) => {
			const image = profile.SEO?.metaImage?.url || profile.profilePicture?.url;
			return {
				"@type": "ListItem",
				position: index + 1,
				item: {
					"@type": "Person",
					url: `${new URL(url).origin}${tutorPath(profile)}`,
					name: profile.SEO?.metaTitle || profile.name,
					jobTitle: profile.title,
					description: profile.SEO?.metaDescription || profile.experties || undefined,
					...(image && { image }),
					...(profile.subjects?.length && {
						knowsAbout: profile.subjects.map((subject) => subject.title),
					}),
					worksFor: { "@type": "Organization", name: DEFAULT_SEO.siteName },
				},
			};
		}),
	};
}
