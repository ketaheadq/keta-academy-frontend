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
import { BRAND } from "./brand";
import {
	type CmsBlog,
	type CmsCourse,
	type CmsImage,
	type CmsPage,
	type CmsTutoringProfile,
	type TutorRatingSummary,
	tutorPath,
} from "./cms";
import type { DenemeDetail } from "./deneme";
import { SITE_ORIGIN } from "./seo";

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

type Crumb = { name: string; url: string };

/** Who runs the site: the same facts on every page, all from lib/brand.ts. */
function organizationNode(name: string = BRAND.name) {
	return {
		"@type": "EducationalOrganization",
		"@id": ORGANIZATION_ID,
		name,
		alternateName: BRAND.alternateNames,
		url: SITE_ORIGIN,
		description: BRAND.description,
		slogan: BRAND.slogan,
		logo: {
			"@type": "ImageObject",
			url: `${SITE_ORIGIN}/favicon/android-chrome-512x512.png`,
			width: 512,
			height: 512,
		},
		areaServed: { "@type": "Country", name: BRAND.country },
		knowsLanguage: BRAND.language,
		audience: BRAND.audience.map((audienceType) => ({ "@type": "Audience", audienceType })),
		contactPoint: {
			"@type": "ContactPoint",
			contactType: "customer support",
			url: absoluteUrl("/iletisim"),
			availableLanguage: BRAND.language,
		},
		sameAs: BRAND.profiles,
	};
}

/** Site-wide graph, rendered once in the root layout. */
export function siteGraph(name: string, description: string) {
	return {
		"@context": "https://schema.org",
		"@graph": [
			organizationNode(name),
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
export function blogCollectionGraph(page: CmsPage, blogs: CmsBlog[], description: string) {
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

/**
 * One course page: the free online course, who teaches it and where it sits on the site.
 * `offers` and `hasCourseInstance` are what Google's course rich results ask for.
 */
export function courseGraph(course: CmsCourse) {
	const url = absoluteUrl(`/kurslar/${course.slug}`);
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
				{ name: "Dersler", url: absoluteUrl("/kurslar") },
				{ name: course.title, url },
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
							mainEntity: input.faq?.map((entry) => ({
								"@type": "Question",
								name: entry.question,
								acceptedAnswer: { "@type": "Answer", text: entry.answer },
							})),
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

/** A page of questions and answers. */
export function faqGraph(path: string, name: string, faq: { question: string; answer: string }[]) {
	const url = absoluteUrl(path);
	return {
		"@context": "https://schema.org",
		"@type": "FAQPage",
		"@id": `${url}#webpage`,
		url,
		name,
		isPartOf: { "@id": WEBSITE_ID },
		about: { "@id": ORGANIZATION_ID },
		inLanguage: LANGUAGE,
		mainEntity: faq.map(({ question, answer }) => ({
			"@type": "Question",
			name: question,
			acceptedAnswer: { "@type": "Answer", text: answer },
		})),
	};
}

/** One practice exam: free, timed, and what it covers. The answers are never included. */
export function examGraph(exam: DenemeDetail) {
	const url = absoluteUrl(`/deneme-sinavlari/${exam.slug}`);
	return {
		"@context": "https://schema.org",
		"@graph": [
			organizationNode(),
			{
				"@type": "Quiz",
				"@id": `${url}#quiz`,
				url,
				name: exam.baslik,
				...(exam.aciklama && { description: truncate(exam.aciklama, 300) }),
				inLanguage: LANGUAGE,
				isAccessibleForFree: true,
				learningResourceType: "Practice exam",
				timeRequired: `PT${exam.sureDakika}M`,
				...(exam.sinif && { educationalLevel: exam.sinif.title }),
				...((exam.ders || exam.konular.length > 0) && {
					about: [exam.ders?.title, ...exam.konular.map((konu) => konu.ad)]
						.filter(Boolean)
						.map((name) => ({ "@type": "Thing", name })),
				}),
				datePublished: exam.publishedAt,
				publisher: { "@id": ORGANIZATION_ID },
				isPartOf: { "@id": WEBSITE_ID },
			},
		],
	};
}

const tutorUrl = (tutor: CmsTutoringProfile) => absoluteUrl(tutorPath(tutor));

/**
 * A tutor as a person. Only what the profile can stand behind: the typed-in student count,
 * years and success rate are left out, because nothing on record proves them.
 */
function tutorNode(tutor: CmsTutoringProfile) {
	const url = tutorUrl(tutor);
	const image = tutor.profilePicture?.url;
	const expertise = (tutor.experties ?? "").split(",").map((item) => item.trim());
	const knowsAbout = [...(tutor.subjects ?? []).map((subject) => subject.title), ...expertise];
	return {
		"@type": "Person",
		"@id": `${url}#person`,
		url,
		name: tutor.name,
		...(tutor.title && { jobTitle: tutor.title }),
		...(image && { image: absoluteUrl(image) }),
		...(knowsAbout.some(Boolean) && { knowsAbout: [...new Set(knowsAbout.filter(Boolean))] }),
		affiliation: { "@id": ORGANIZATION_ID },
	};
}

/** The tutor list on /ozel-ders. */
export function tutorListGraph(tutors: CmsTutoringProfile[]) {
	const url = absoluteUrl("/ozel-ders");
	return {
		"@context": "https://schema.org",
		"@graph": [
			organizationNode(),
			{
				"@type": "ItemList",
				"@id": `${url}#list`,
				url,
				itemListElement: tutors.map((tutor, index) => ({
					"@type": "ListItem",
					position: index + 1,
					item: tutorNode(tutor),
				})),
			},
		],
	};
}

/**
 * One tutor's page: the person, the lessons they give and, when there are any, the rating.
 * `rating` counts only reviews with a paid lesson on record (server/tutor-reviews.ts). Prices
 * are left out on purpose: see "Never" in docs/pazarlama/marketing-brief.md.
 */
export function tutorGraph(tutor: CmsTutoringProfile, rating: TutorRatingSummary) {
	const url = tutorUrl(tutor);
	return {
		"@context": "https://schema.org",
		"@graph": [
			organizationNode(),
			{
				"@type": "ProfilePage",
				"@id": `${url}#webpage`,
				url,
				name: tutor.name,
				mainEntity: { "@id": `${url}#person` },
				isPartOf: { "@id": WEBSITE_ID },
				breadcrumb: { "@id": `${url}#breadcrumb` },
				inLanguage: LANGUAGE,
				dateModified: tutor.updatedAt,
			},
			tutorNode(tutor),
			{
				"@type": "Service",
				"@id": `${url}#lessons`,
				name: `${tutor.name} ile birebir özel ders`,
				serviceType: "Birebir özel ders",
				url,
				provider: { "@id": `${url}#person` },
				areaServed: { "@type": "Country", name: BRAND.country },
				...(rating.count > 0 && {
					aggregateRating: {
						"@type": "AggregateRating",
						ratingValue: rating.average,
						ratingCount: rating.count,
						bestRating: 5,
						worstRating: 1,
					},
				}),
			},
			breadcrumbNode(`${url}#breadcrumb`, [
				{ name: "Ana sayfa", url: SITE_ORIGIN },
				{ name: "Özel ders", url: absoluteUrl("/ozel-ders") },
				{ name: tutor.name, url },
			]),
		],
	};
}
