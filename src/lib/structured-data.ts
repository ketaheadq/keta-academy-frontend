import {
	absoluteUrl,
	blogExcerpt,
	blogPath,
	buildArticle,
	extractFaq,
	sortByNewest,
	truncate,
} from "./blog";
import { SITE_ORIGIN } from "./seo";
import type { StrapiBlog, StrapiImage, StrapiPage } from "./strapi";

/**
 * schema.org descriptions of the site and its blog, as JSON-LD graphs.
 *
 * Every node has an `@id`, and nodes point at each other by id (post -> blog -> site ->
 * organization). A search engine or an answer engine that reads any one page can then tell who
 * published it, what it belongs to and when it changed, without guessing from the layout.
 */

const LANGUAGE = "tr-TR";
export const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`;
export const WEBSITE_ID = `${SITE_ORIGIN}/#website`;

/** Official profiles, as linked in the footer. */
const SOCIAL_PROFILES = [
	"https://www.instagram.com/keta.akademi/",
	"https://www.youtube.com/@ketalearn",
];

type Crumb = { name: string; url: string };

export function organizationNode(name = "KetaLearn", description?: string | null) {
	return {
		"@type": "EducationalOrganization",
		"@id": ORGANIZATION_ID,
		name,
		url: SITE_ORIGIN,
		logo: {
			"@type": "ImageObject",
			url: `${SITE_ORIGIN}/favicon/android-chrome-512x512.png`,
			width: 512,
			height: 512,
		},
		...(description && { description }),
		sameAs: SOCIAL_PROFILES,
	};
}

/** Site-wide graph, rendered once in the root layout. */
export function siteGraph(name: string, description: string) {
	return {
		"@context": "https://schema.org",
		"@graph": [
			organizationNode(name, description),
			{
				"@type": "WebSite",
				"@id": WEBSITE_ID,
				url: SITE_ORIGIN,
				name,
				description,
				inLanguage: LANGUAGE,
				publisher: { "@id": ORGANIZATION_ID },
			},
		],
	};
}

function breadcrumbNode(id: string, crumbs: Crumb[]) {
	return {
		"@type": "BreadcrumbList",
		"@id": id,
		itemListElement: crumbs.map((crumb, index) => ({
			"@type": "ListItem",
			position: index + 1,
			name: crumb.name,
			item: crumb.url,
		})),
	};
}

function imageNode(image: StrapiImage, id?: string) {
	return {
		"@type": "ImageObject",
		...(id && { "@id": id }),
		url: absoluteUrl(image.url),
		...(image.width && { width: image.width }),
		...(image.height && { height: image.height }),
		...(image.caption && { caption: image.caption }),
	};
}

/** A post can be edited after it is published, or published after its last edit. */
function lastModified(blog: Pick<StrapiBlog, "updatedAt" | "publishedAt">): string {
	return blog.updatedAt > blog.publishedAt ? blog.updatedAt : blog.publishedAt;
}

type BlogCollection = Pick<StrapiPage, "slug" | "title">;

/** One blog post: the article, the page it is on, its breadcrumb and any questions it answers. */
export function blogPostingGraph(blog: StrapiBlog, page: BlogCollection) {
	const url = absoluteUrl(blogPath(blog, page.slug));
	const collectionUrl = absoluteUrl(`/sayfalar/${page.slug}`);
	const article = buildArticle(blog);
	const description = blogExcerpt(blog, 300);
	const image = blog.SEO?.metaImage ?? blog.image;
	const faq = extractFaq(blog);
	const hasFaq = faq.length >= 2;
	const dates = { datePublished: blog.publishedAt, dateModified: lastModified(blog) };

	return {
		"@context": "https://schema.org",
		"@graph": [
			organizationNode(),
			{
				"@type": "BlogPosting",
				"@id": `${url}#article`,
				url,
				mainEntityOfPage: { "@id": `${url}#webpage` },
				headline: truncate(blog.title, 110),
				name: blog.title,
				description,
				...(image && { image: { "@id": `${url}#primaryimage` } }),
				...dates,
				author: { "@id": ORGANIZATION_ID },
				publisher: { "@id": ORGANIZATION_ID },
				isPartOf: {
					"@type": "Blog",
					"@id": `${collectionUrl}#blog`,
					name: page.title,
					url: collectionUrl,
				},
				inLanguage: LANGUAGE,
				articleSection: page.title,
				...(blog.category && { educationalLevel: blog.category }),
				...(blog.SEO?.keywords && { keywords: blog.SEO.keywords }),
				wordCount: article.wordCount,
				timeRequired: `PT${article.minutes}M`,
				isAccessibleForFree: true,
				// The parts worth reading aloud or quoting: the title and the one-paragraph summary.
				speakable: {
					"@type": "SpeakableSpecification",
					cssSelector: blog.SEO?.metaDescription
						? ["#article-title", "#article-summary"]
						: ["#article-title"],
				},
			},
			{
				"@type": hasFaq ? ["WebPage", "FAQPage"] : "WebPage",
				"@id": `${url}#webpage`,
				url,
				name: blog.title,
				description,
				isPartOf: { "@id": WEBSITE_ID },
				breadcrumb: { "@id": `${url}#breadcrumb` },
				...(image && { primaryImageOfPage: { "@id": `${url}#primaryimage` } }),
				inLanguage: LANGUAGE,
				...dates,
				...(hasFaq && {
					mainEntity: faq.map(({ question, answer }) => ({
						"@type": "Question",
						name: question,
						acceptedAnswer: { "@type": "Answer", text: answer },
					})),
				}),
			},
			...(image ? [imageNode(image, `${url}#primaryimage`)] : []),
			breadcrumbNode(`${url}#breadcrumb`, [
				{ name: "Ana Sayfa", url: SITE_ORIGIN },
				{ name: page.title, url: collectionUrl },
				{ name: blog.title, url },
			]),
		],
	};
}

/** A blog collection page: the blog itself and every post in it, newest first. */
export function blogCollectionGraph(page: StrapiPage, blogs: StrapiBlog[], description: string) {
	const url = absoluteUrl(`/sayfalar/${page.slug}`);

	return {
		"@context": "https://schema.org",
		"@graph": [
			organizationNode(),
			{
				"@type": "CollectionPage",
				"@id": `${url}#webpage`,
				url,
				name: page.title,
				description,
				isPartOf: { "@id": WEBSITE_ID },
				breadcrumb: { "@id": `${url}#breadcrumb` },
				mainEntity: { "@id": `${url}#blog` },
				inLanguage: LANGUAGE,
			},
			{
				"@type": "Blog",
				"@id": `${url}#blog`,
				url,
				name: page.title,
				description,
				inLanguage: LANGUAGE,
				publisher: { "@id": ORGANIZATION_ID },
				blogPost: sortByNewest(blogs).map((blog) => {
					const postUrl = absoluteUrl(blogPath(blog, page.slug));
					return {
						"@type": "BlogPosting",
						"@id": `${postUrl}#article`,
						url: postUrl,
						headline: truncate(blog.title, 110),
						description: blogExcerpt(blog, 200),
						datePublished: blog.publishedAt,
						dateModified: lastModified(blog),
						...(blog.image?.url && { image: absoluteUrl(blog.image.url) }),
						author: { "@id": ORGANIZATION_ID },
					};
				}),
			},
			breadcrumbNode(`${url}#breadcrumb`, [
				{ name: "Ana Sayfa", url: SITE_ORIGIN },
				{ name: page.title, url },
			]),
		],
	};
}
