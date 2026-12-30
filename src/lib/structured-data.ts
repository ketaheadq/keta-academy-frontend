import {
	absoluteUrl,
	blogExcerpt,
	blogPath,
	buildArticle,
	extractFaq,
	lastModified,
	sortByNewest,
	truncate,
} from "./blog";
import {
	type CmsBlog,
	type CmsCourse,
	type CmsImage,
	type CmsPage,
	type CmsTutoringProfile,
	tutorPath,
} from "./cms";
import { SITE_ORIGIN } from "./seo";
import { SOCIAL_LINKS } from "./social-links";

/**
 * schema.org descriptions of the site and its blog, as JSON-LD graphs.
 *
 * Every node has an `@id`, and nodes point at each other by id (post -> blog -> site ->
 * organization). A search engine or an answer engine that reads any one page can then tell who
 * published it, what it belongs to and when it changed, without guessing from the layout.
 */

const LANGUAGE = "tr-TR";
const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`;
const WEBSITE_ID = `${SITE_ORIGIN}/#website`;

/** Official profiles, as linked in the footer. */
const SOCIAL_PROFILES = Object.values(SOCIAL_LINKS);

type Crumb = { name: string; url: string };

function organizationNode(name = "KetaLearn", description?: string | null) {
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

/** One question and its answer, as search engines read them from an FAQPage's mainEntity. */
const questionNode = ({ question, answer }: { question: string; answer: string }) => ({
	"@type": "Question",
	name: question,
	acceptedAnswer: { "@type": "Answer", text: answer },
});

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

function imageNode(image: CmsImage, id?: string) {
	return {
		"@type": "ImageObject",
		...(id && { "@id": id }),
		url: absoluteUrl(image.url),
		...(image.width && { width: image.width }),
		...(image.height && { height: image.height }),
		...(image.caption && { caption: image.caption }),
	};
}

type BlogCollection = Pick<CmsPage, "slug" | "title">;

/** One blog post: the article, the page it is on, its breadcrumb and any questions it answers. */
export function blogPostingGraph(blog: CmsBlog, page: BlogCollection) {
	const url = absoluteUrl(blogPath(blog, page.slug));
	const collectionUrl = absoluteUrl(`/blog/${page.slug}`);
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
					mainEntity: faq.map(questionNode),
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
export function blogCollectionGraph(page: CmsPage, blogs: CmsBlog[], description: string) {
	const url = absoluteUrl(`/blog/${page.slug}`);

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

/**
 * One course page: the free online course, whose videos it lists and where it sits on the site.
 * The site is the provider (it puts the list together); the videos' author is their channel.
 * `offers` and `hasCourseInstance` are what Google's course rich results ask for.
 */
export function courseGraph(course: CmsCourse, channel?: { name: string; url: string } | null) {
	const url = absoluteUrl(`/dersler/${course.slug}`);
	const description = truncate(
		course.SEO?.metaDescription || course.description || `${course.title} ücretsiz konu anlatımı`,
		300,
	);
	const image = course.SEO?.metaImage ?? course.image ?? course.thumbnail;
	const grades = (course.grades ?? []).map((grade) => grade.title).filter(Boolean);

	return {
		"@context": "https://schema.org",
		"@graph": [
			organizationNode(),
			{
				"@type": "Course",
				"@id": `${url}#course`,
				url,
				name: course.title,
				description,
				...(image?.url && { image: absoluteUrl(image.url) }),
				provider: { "@id": ORGANIZATION_ID },
				...(channel && {
					author: { "@type": "Organization", name: channel.name, url: channel.url },
				}),
				inLanguage: LANGUAGE,
				isAccessibleForFree: true,
				...(grades.length > 0 && { educationalLevel: grades.join(", ") }),
				...(course.subject?.title && { about: course.subject.title }),
				offers: {
					"@type": "Offer",
					category: "Free",
					price: 0,
					priceCurrency: "TRY",
				},
				hasCourseInstance: {
					"@type": "CourseInstance",
					courseMode: "Online",
					// Self-paced videos: the workload is the total running time, in minutes.
					...(course.duration > 0 && { courseWorkload: `PT${Math.round(course.duration)}M` }),
				},
			},
			breadcrumbNode(`${url}#breadcrumb`, [
				{ name: "Ana sayfa", url: SITE_ORIGIN },
				{ name: "Dersler", url: absoluteUrl("/dersler") },
				{ name: course.title, url },
			]),
		],
	};
}

/**
 * One exam page: a free quiz of a grade and subject, and where it sits on the site. The questions
 * themselves are left out: listing them here would hand out the answers.
 */
export function denemeGraph(
	deneme: {
		slug: string;
		baslik: string;
		aciklama: string;
		sinif: { title: string } | null;
		ders: { title: string } | null;
		konular: { ad: string }[];
		sureDakika: number;
		soruSayisi: number;
		publishedAt: string;
	},
	crumbs: Crumb[],
) {
	const url = absoluteUrl(`/deneme-sinavlari/${deneme.slug}`);
	const topics = deneme.konular.map((konu) => konu.ad);
	return {
		"@context": "https://schema.org",
		"@graph": [
			organizationNode(),
			{
				"@type": "Quiz",
				"@id": `${url}#quiz`,
				url,
				name: deneme.baslik,
				description: truncate(
					deneme.aciklama ||
						`${deneme.baslik}: ${deneme.soruSayisi} soru, ${deneme.sureDakika} dakika.`,
					300,
				),
				learningResourceType: "Deneme sınavı",
				provider: { "@id": ORGANIZATION_ID },
				isPartOf: { "@id": WEBSITE_ID },
				inLanguage: LANGUAGE,
				isAccessibleForFree: true,
				timeRequired: `PT${deneme.sureDakika}M`,
				...(deneme.sinif && { educationalLevel: deneme.sinif.title }),
				...((deneme.ders || topics.length > 0) && {
					about: [deneme.ders?.title, ...topics].filter(Boolean),
				}),
				datePublished: deneme.publishedAt,
			},
			breadcrumbNode(`${url}#breadcrumb`, [{ name: "Ana sayfa", url: SITE_ORIGIN }, ...crumbs]),
		],
	};
}

/** A page of questions and answers (/sikca-sorulan-sorular). */
export function faqGraph(input: {
	path: string;
	name: string;
	description: string;
	faq: { question: string; answer: string }[];
}) {
	const url = absoluteUrl(input.path);
	return {
		"@context": "https://schema.org",
		"@graph": [
			organizationNode(),
			{
				"@type": "FAQPage",
				"@id": `${url}#webpage`,
				url,
				name: input.name,
				description: input.description,
				isPartOf: { "@id": WEBSITE_ID },
				breadcrumb: { "@id": `${url}#breadcrumb` },
				inLanguage: LANGUAGE,
				mainEntity: input.faq.map(questionNode),
			},
			breadcrumbNode(`${url}#breadcrumb`, [
				{ name: "Ana Sayfa", url: SITE_ORIGIN },
				{ name: input.name, url },
			]),
		],
	};
}

/**
 * A yazılı landing page (/yazili-sorulari/…): a collection of exams, with its breadcrumb and,
 * when the page shows questions and answers, an FAQPage for them.
 */
export function yaziliGraph(input: {
	path: string;
	name: string;
	description: string;
	crumbs: Crumb[];
	items: { name: string; path: string }[];
	faq?: { question: string; answer: string }[];
	dateModified?: string;
}) {
	const url = absoluteUrl(input.path);
	const hasFaq = Boolean(input.faq?.length);

	return {
		"@context": "https://schema.org",
		"@graph": [
			organizationNode(),
			{
				"@type": hasFaq ? ["CollectionPage", "FAQPage"] : "CollectionPage",
				"@id": `${url}#webpage`,
				url,
				name: input.name,
				description: input.description,
				isPartOf: { "@id": WEBSITE_ID },
				breadcrumb: { "@id": `${url}#breadcrumb` },
				inLanguage: LANGUAGE,
				...(input.dateModified && { dateModified: input.dateModified }),
				// Google reads an FAQPage's questions from mainEntity; the exam list is its own node then.
				...(hasFaq
					? {
							mainEntity: input.faq?.map(questionNode),
							...(input.items.length > 0 && { hasPart: { "@id": `${url}#list` } }),
						}
					: input.items.length > 0 && { mainEntity: { "@id": `${url}#list` } }),
			},
			...(input.items.length > 0
				? [
						{
							"@type": "ItemList",
							"@id": `${url}#list`,
							itemListElement: input.items.map((item, index) => ({
								"@type": "ListItem",
								position: index + 1,
								name: item.name,
								url: absoluteUrl(item.path),
							})),
						},
					]
				: []),
			breadcrumbNode(`${url}#breadcrumb`, [
				{ name: "Ana Sayfa", url: SITE_ORIGIN },
				...input.crumbs,
			]),
		],
	};
}

/** Any page that is a list of other pages (courses of a grade, the blog's topics, a subject). */
export const collectionGraph = yaziliGraph;

/** One tutor's page: the person, what they teach, and where the page sits on the site. */
export function tutorGraph(tutor: CmsTutoringProfile, description: string) {
	const url = absoluteUrl(tutorPath(tutor));
	const image = tutor.SEO?.metaImage?.url || tutor.profilePicture?.url;
	return {
		"@context": "https://schema.org",
		"@graph": [
			organizationNode(),
			{
				"@type": "ProfilePage",
				"@id": `${url}#webpage`,
				url,
				name: tutor.name,
				description,
				isPartOf: { "@id": WEBSITE_ID },
				breadcrumb: { "@id": `${url}#breadcrumb` },
				mainEntity: { "@id": `${url}#person` },
				inLanguage: LANGUAGE,
				dateModified: tutor.updatedAt,
			},
			{
				"@type": "Person",
				"@id": `${url}#person`,
				url,
				name: tutor.name,
				jobTitle: tutor.title,
				description,
				...(image && { image: absoluteUrl(image) }),
				...(tutor.subjects?.length && {
					knowsAbout: tutor.subjects.map((subject) => subject.title),
				}),
				worksFor: { "@id": ORGANIZATION_ID },
			},
			breadcrumbNode(`${url}#breadcrumb`, [
				{ name: "Ana sayfa", url: SITE_ORIGIN },
				{ name: "Özel Ders", url: absoluteUrl("/ozel-ders") },
				{ name: tutor.name, url },
			]),
		],
	};
}

/**
 * A calculator page: the page itself (with its questions, when it has some), the tool as a free
 * web application, and the breadcrumb. No ratings: there are none to show.
 */
export function hesaplamaGraph(input: {
	path: string;
	name: string;
	description: string;
	crumbs: Crumb[];
	faq: { question: string; answer: string }[];
}) {
	const url = absoluteUrl(input.path);
	const hasFaq = input.faq.length > 0;

	return {
		"@context": "https://schema.org",
		"@graph": [
			organizationNode(),
			{
				"@type": hasFaq ? ["WebPage", "FAQPage"] : "WebPage",
				"@id": `${url}#webpage`,
				url,
				name: input.name,
				description: input.description,
				isPartOf: { "@id": WEBSITE_ID },
				breadcrumb: { "@id": `${url}#breadcrumb` },
				inLanguage: LANGUAGE,
				...(hasFaq
					? {
							mainEntity: input.faq.map((entry) => ({
								"@type": "Question",
								name: entry.question,
								acceptedAnswer: { "@type": "Answer", text: entry.answer },
							})),
							hasPart: { "@id": `${url}#app` },
						}
					: { mainEntity: { "@id": `${url}#app` } }),
			},
			{
				"@type": "WebApplication",
				"@id": `${url}#app`,
				name: input.name,
				url,
				description: input.description,
				applicationCategory: "EducationalApplication",
				operatingSystem: "Web",
				inLanguage: LANGUAGE,
				isAccessibleForFree: true,
				offers: { "@type": "Offer", price: "0", priceCurrency: "TRY" },
				publisher: { "@id": ORGANIZATION_ID },
			},
			breadcrumbNode(`${url}#breadcrumb`, [
				{ name: "Ana Sayfa", url: SITE_ORIGIN },
				...input.crumbs,
			]),
		],
	};
}
