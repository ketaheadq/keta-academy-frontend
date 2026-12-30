import type { MetadataRoute } from "next";
import { blogPath, lastModified } from "@/lib/blog";
import { catalogPath, lessonPath } from "@/lib/catalog";
import { tutorPath } from "@/lib/cms";
import {
	getAllBlogs,
	getCoursePageLessons,
	getPageCategories,
	getPublishedCourses,
	getSubjects,
	getTutoringProfiles,
} from "@/lib/content";
import { getDenemeler } from "@/lib/deneme-server";
import { ARACLAR, aracPath, HESAPLAMA_BASE_PATH } from "@/lib/hesaplama/araclar";
import { courseGradeNumbers } from "@/lib/subject-style";
import { dersPath, sinifPath, YAZILI_BASE_PATH, yaziliPath } from "@/lib/yazili";
import { getYaziliCatalog } from "@/lib/yazili-server";

// The database is read directly, so without this the sitemap would only change on a deploy and
// posts published through the content API would stay out of it.
export const revalidate = 3600;

const baseUrl = (process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud").replace(
	/\/$/,
	"",
);

// `/derslerim`, `/giris`, `/kayit-ol`, `/auth/*` and `/rapor/*` are per-user or
// unlisted, so they stay out of the sitemap (and `/derslerim` out of robots.txt).
const STATIC_PAGES: {
	path: string;
	changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
	priority: number;
}[] = [
	{ path: "", changeFrequency: "daily", priority: 1 },
	{ path: "/dersler", changeFrequency: "daily", priority: 0.9 },
	{ path: "/deneme-sinavlari", changeFrequency: "weekly", priority: 0.9 },
	{ path: "/ozel-ders", changeFrequency: "weekly", priority: 0.8 },
	{ path: HESAPLAMA_BASE_PATH, changeFrequency: "monthly", priority: 0.8 },
	...ARACLAR.map((arac) => ({
		path: aracPath(arac.slug),
		changeFrequency: "monthly" as const,
		priority: 0.8,
	})),
	{ path: "/blog", changeFrequency: "weekly", priority: 0.7 },
	{ path: "/sikca-sorulan-sorular", changeFrequency: "monthly", priority: 0.5 },
	{ path: "/iletisim", changeFrequency: "monthly", priority: 0.5 },
	{ path: "/gizlilik-politikasi", changeFrequency: "yearly", priority: 0.3 },
	{ path: "/hizmet-sartlari", changeFrequency: "yearly", priority: 0.3 },
];

/** Percent-encodes non-ASCII characters; already-encoded URLs are left as they are. */
function encodeUrl(url: string) {
	try {
		return encodeURI(decodeURI(url));
	} catch {
		return encodeURI(url);
	}
}

/** Runs every source independently: one unreachable collection must not empty the sitemap. */
async function settled<T>(promise: Promise<T[]>): Promise<T[]> {
	try {
		return await promise;
	} catch (error) {
		console.warn(`Sitemap skipped a source: ${error instanceof Error ? error.message : error}`);
		return [];
	}
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const [courses, subjects, tutors, exams, pageCategories, blogs, yazililar] = await Promise.all([
		// A long revalidate keeps /sitemap.xml prerenderable; `revalidate: 0` would
		// force it dynamic and make the build-time render throw DYNAMIC_SERVER_USAGE.
		settled(getPublishedCourses(undefined, 3600)),
		settled(getSubjects()),
		settled(getTutoringProfiles()),
		settled(getDenemeler()),
		settled(getPageCategories()),
		settled(getAllBlogs()),
		settled(getYaziliCatalog()),
	]);

	const now = new Date();

	const staticEntries: MetadataRoute.Sitemap = STATIC_PAGES.map((page) => ({
		url: `${baseUrl}${page.path}`,
		lastModified: now,
		changeFrequency: page.changeFrequency,
		priority: page.priority,
	}));

	const courseEntries: MetadataRoute.Sitemap = courses.map((course) => ({
		url: `${baseUrl}/dersler/${course.slug}`,
		lastModified: new Date(course.updatedAt),
		changeFrequency: "weekly",
		priority: 0.8,
	}));

	// Each lesson has a page of its own under its course.
	const lessonEntries: MetadataRoute.Sitemap = (
		await Promise.all(
			courses.map(async (course) =>
				(
					await settled(getCoursePageLessons(course.id))
				).map((lesson) => ({
					url: `${baseUrl}${lessonPath(course.slug, lesson.slug)}`,
					lastModified: new Date(lesson.updatedAt),
					changeFrequency: "monthly" as const,
					priority: 0.6,
				})),
			),
		)
	).flat();

	// A grade's courses, and a grade and subject's when there is more than the one course
	// (a single course is listed by its own page).
	const catalogGroups = new Map<string, { count: number; updatedAt: number }>();
	for (const course of courses) {
		for (const sinif of courseGradeNumbers(course)) {
			const paths = [catalogPath({ sinif })];
			if (course.subject?.slug) paths.push(catalogPath({ sinif, ders: course.subject.slug }));
			for (const path of paths) {
				const group = catalogGroups.get(path) ?? { count: 0, updatedAt: 0 };
				group.count += 1;
				group.updatedAt = Math.max(group.updatedAt, new Date(course.updatedAt).getTime());
				catalogGroups.set(path, group);
			}
		}
	}
	const catalogEntries: MetadataRoute.Sitemap = [...catalogGroups]
		.filter(([path, group]) => path.split("/").length === 3 || group.count > 1)
		.map(([path, group]) => ({
			url: `${baseUrl}${path}`,
			lastModified: new Date(group.updatedAt),
			changeFrequency: "weekly",
			priority: 0.8,
		}));

	const subjectEntries: MetadataRoute.Sitemap = subjects.map((subject) => ({
		url: `${baseUrl}/konular/${subject.slug}`,
		lastModified: new Date(subject.updatedAt),
		changeFrequency: "weekly",
		priority: 0.7,
	}));

	const tutorEntries: MetadataRoute.Sitemap = tutors.map((tutor) => ({
		url: `${baseUrl}${tutorPath(tutor)}`,
		lastModified: new Date(tutor.updatedAt),
		changeFrequency: "monthly",
		priority: 0.6,
	}));

	const examEntries: MetadataRoute.Sitemap = exams.map((exam) => ({
		url: `${baseUrl}/deneme-sinavlari/${exam.slug}`,
		lastModified: new Date(exam.publishedAt),
		changeFrequency: "weekly",
		priority: 0.8,
	}));

	const pageEntries: MetadataRoute.Sitemap = pageCategories.flatMap((category) =>
		(category.pages ?? []).map((page) => ({
			url: `${baseUrl}/blog/${page.slug}`,
			lastModified: new Date(page.updatedAt),
			changeFrequency: "weekly" as const,
			priority: 0.7,
		})),
	);

	// Blog posts live under their page: /blog/[page]/[slug].
	const blogEntries: MetadataRoute.Sitemap = blogs.map((blog) => ({
		url: `${baseUrl}${blogPath(blog)}`,
		lastModified: new Date(lastModified(blog)),
		changeFrequency: "monthly",
		priority: 0.7,
		...(blog.image?.url?.startsWith("http") && { images: [blog.image.url] }),
	}));

	// Yazılı pages: every level, each dated by its newest exam.
	const newest = new Map<string, string>();
	const touch = (path: string, date: string) => {
		if (!newest.has(path) || date > (newest.get(path) as string)) newest.set(path, date);
	};
	for (const group of yazililar) {
		touch(YAZILI_BASE_PATH, group.lastModified);
		touch(sinifPath(group.sinif), group.lastModified);
		touch(dersPath(group), group.lastModified);
		touch(yaziliPath(group), group.lastModified);
	}
	const yaziliEntries: MetadataRoute.Sitemap = [...newest].map(([path, date]) => ({
		url: `${baseUrl}${path}`,
		lastModified: new Date(date),
		changeFrequency: "weekly",
		// The term-and-exam pages answer the searches; the overview pages lead to them.
		priority: path.split("/").length === 5 ? 0.9 : 0.8,
	}));

	// Slugs with Turkish letters ("ders-kitapları") are percent-encoded, as Google expects.
	return [
		...staticEntries,
		...courseEntries,
		...lessonEntries,
		...catalogEntries,
		...subjectEntries,
		...yaziliEntries,
		...examEntries,
		...tutorEntries,
		...pageEntries,
		...blogEntries,
	].map((entry) => ({ ...entry, url: encodeUrl(entry.url) }));
}
