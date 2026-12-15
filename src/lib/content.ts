import "server-only";
import type {
	CmsAdmissionScore,
	CmsBlock,
	CmsBlog,
	CmsContactPage,
	CmsCourse,
	CmsCourseLesson,
	CmsGrade,
	CmsPage,
	CmsPageCategory,
	CmsSubject,
	CmsTutoringProfile,
	CmsVideo,
	TutorRatingSummary,
} from "@/lib/cms";
import { type Doc, findMany, findOne } from "@/server/content/repo";
import { db } from "@/server/db";
import { provenReviews } from "@/server/tutor-reviews";

export { idOf } from "@/server/content/repo";

/**
 * Site content, read straight from Postgres (server components and route handlers only).
 * The content types are in `lib/cms.ts`.
 */

const as = <T>(value: unknown) => value as T;

export async function getSettings() {
	const settings = await findOne("api::setting.setting");
	if (!settings?.siteName)
		throw new Error("Site settings have not been published or are unavailable");
	return settings as Doc & {
		siteName: string;
		logo: { url: string } | null;
		favicon: { url: string } | null;
		defaultSEODescription: string | null;
		analyticsID: string | null;
	};
}

export async function getPageCategories(): Promise<CmsPageCategory[]> {
	return as(await findMany("api::page-category.page-category", { populate: "*" }));
}

/** The page, or null when there is no such page. A failed query throws (see sayfalar/[slug]). */
export async function getPageBySlug(slug: string): Promise<CmsPage | null> {
	return as(await findOne("api::page.page", { where: { slug }, populate: "*" }));
}

export async function getCourse(slug: string): Promise<CmsCourse | undefined> {
	const course = await findOne("api::course.course", {
		where: { slug },
		populate: { subject: true, grades: true, course_lessons: true },
	});
	return as(course ?? undefined);
}

export async function getLessonsByCourseId(courseId: number): Promise<CmsCourseLesson[]> {
	const links = await findMany("api::course-lesson.course-lesson", {
		where: { course: courseId },
		populate: { lesson: { quiz: true } },
		orderBy: "order",
	});
	return as(links.filter((link) => link.lesson));
}

export async function getSubjects(): Promise<CmsSubject[]> {
	return as(await findMany("api::subject.subject", { orderBy: "id" }));
}

export async function getGrades(): Promise<CmsGrade[]> {
	return as(await findMany("api::grade.grade", { orderBy: "id" }));
}

/** Published courses with the given documentIds, in the same order as `documentIds`. */
/**
 * Courses for cards and lists: subject and grades, plus `course_lessons` as bare { id, order }
 * links (cards only count them). The full links would be hundreds of rows per page.
 */
async function courseCards(options: Parameters<typeof findMany>[1]) {
	const courses = await findMany("api::course.course", {
		...options,
		populate: { subject: true, grades: true },
	});
	if (!courses.length) return courses;
	const sql = db();
	const links = await sql`select cl.id, cl."order", cl.course_id from course_lessons cl
		join lessons l on l.id = cl.lesson_id and l.published_at is not null
		where cl.course_id in ${sql(courses.map((c) => c.id as number))} order by cl."order"`;
	for (const course of courses) {
		course.course_lessons = links
			.filter((l) => l.course_id === course.id)
			.map((l) => ({ id: l.id, order: l.order }));
	}
	return courses;
}

export async function getCoursesByDocumentIds(documentIds: string[]): Promise<CmsCourse[]> {
	if (!documentIds.length) return [];
	const courses = await courseCards({ where: { documentId: documentIds } });
	const position = new Map(documentIds.map((id, index) => [id, index]));
	courses.sort((a, b) => (position.get(a.documentId) ?? 0) - (position.get(b.documentId) ?? 0));
	return as(courses);
}

export async function getPublishedCourses(
	limit?: number,
	_revalidate?: number,
): Promise<CmsCourse[]> {
	return as(await courseCards({ orderBy: "title", limit }));
}

export async function getCoursesBySubject(subjectSlug: string): Promise<CmsCourse[]> {
	const subject = await findOne("api::subject.subject", { where: { slug: subjectSlug } });
	if (!subject) return [];
	return as(await courseCards({ where: { subject: subject.id } }));
}

export async function getSubjectBySlug(slug: string): Promise<CmsSubject | undefined> {
	return as((await findOne("api::subject.subject", { where: { slug } })) ?? undefined);
}

type LegalText = { text: CmsBlock[] | null; updatedAt: string };

export async function getPrivacyPolicy(): Promise<LegalText | null> {
	return as(await findOne("api::privacy-policy.privacy-policy"));
}

export async function getTermsAndCondition(): Promise<LegalText | null> {
	return as(await findOne("api::term-and-condition.term-and-condition"));
}

const withoutTable = (doc: Doc) => {
	const { tableData: _tableData, ...rest } = doc;
	return rest;
};

export async function getAdmissionScoreBySlug(slug: string): Promise<CmsAdmissionScore | null> {
	const score = await findOne("api::admission-score.admission-score", {
		where: { slug },
		populate: { university: true, department: true, page: true, related_datas: true },
	});
	return as(score ? withoutTable(score) : null);
}

export async function getAdmissionScoresByPage(pageSlug: string): Promise<CmsAdmissionScore[]> {
	const page = await findOne("api::page.page", { where: { slug: pageSlug } });
	if (!page) return [];
	const scores = await findMany("api::admission-score.admission-score", {
		where: { page: page.id },
		populate: { university: true, department: true },
		limit: 500,
	});
	return as(scores.map(withoutTable));
}

export async function getAdmissionScoreTableDataBySlug(slug: string): Promise<string | null> {
	const sql = db();
	const [row] =
		await sql`select table_data from admission_scores where slug = ${slug} and published_at is not null limit 1`;
	return (row?.table_data as string) ?? null;
}

export async function getVideoBySlug(slug: string): Promise<CmsVideo | null> {
	return as(await findOne("api::video.video", { where: { slug }, populate: "*" }));
}

export async function getVideosByPage(pageSlug: string): Promise<CmsVideo[]> {
	const page = await findOne("api::page.page", { where: { slug: pageSlug } });
	if (!page) return [];
	return as(
		await findMany("api::video.video", { where: { page: page.id }, populate: "*", limit: 500 }),
	);
}

/** Every published post that belongs to a blog page, newest first (sitemap, feed, llms.txt). */
export async function getAllBlogs(): Promise<CmsBlog[]> {
	const blogs = await findMany("api::blog.blog", {
		populate: { page: true },
		orderBy: "publishedAt:desc",
	});
	return as(blogs.filter((blog) => blog.page?.slug && blog.page.pageType === "Bloglar"));
}

export async function getBlogBySlug(slug: string): Promise<CmsBlog | null> {
	return as(
		await findOne("api::blog.blog", {
			where: { slug },
			populate: { page: true, related_datas: true },
		}),
	);
}

export async function getBlogsByPage(pageSlug: string): Promise<CmsBlog[]> {
	const page = await findOne("api::page.page", { where: { slug: pageSlug } });
	if (!page) return [];
	return as(
		await findMany("api::blog.blog", { where: { page: page.id }, populate: "*", limit: 500 }),
	);
}

/**
 * Guides to link from the home page: the ones marked popular first, then the newest, so the
 * section is full even before anything is marked. Posts without a page have no URL and are left out.
 */
export async function getFeaturedBlogs(count = 8): Promise<CmsBlog[]> {
	const blogs: CmsBlog[] = as(
		await findMany("api::blog.blog", {
			populate: { page: true, image: true },
			orderBy: "publishedAt:desc",
			limit: 500,
		}),
	);
	const linkable = blogs.filter((blog) => blog.page?.slug);
	return [
		...linkable.filter((blog) => blog.isPopular),
		...linkable.filter((blog) => !blog.isPopular),
	].slice(0, count);
}

export async function getTutoringProfiles(): Promise<CmsTutoringProfile[]> {
	return as(
		await findMany("api::tutoring-profile.tutoring-profile", { populate: { subjects: true } }),
	);
}

/** Finds a tutor by slug, falling back to documentId (for tutors without a slug). */
export async function getTutoringProfile(slugOrId: string): Promise<CmsTutoringProfile | null> {
	const populate = { subjects: true } as const;
	const bySlug = await findOne("api::tutoring-profile.tutoring-profile", {
		where: { slug: slugOrId },
		populate,
	});
	if (bySlug) return as(bySlug);
	return as(
		await findOne("api::tutoring-profile.tutoring-profile", {
			where: { documentId: slugOrId },
			populate,
		}),
	);
}

/** Rating summary of every tutor, keyed by tutor documentId. Counts proven reviews only. */
export async function getTutorRatingSummaries(): Promise<Record<string, TutorRatingSummary>> {
	const sql = db();
	const rows =
		await sql`select r.tutor_document_id, count(*)::int as count, avg(r.rating)::float as average
		from ${provenReviews()} group by r.tutor_document_id`;
	return Object.fromEntries(
		rows.map((r) => [
			r.tutor_document_id as string,
			ratingSummary(r.count as number, r.average as number),
		]),
	);
}

/** A satisfaction percentage from one or two reviews ("%100") would mislead parents. */
const MIN_REVIEWS_FOR_SATISFACTION = 5;

export function ratingSummary(count: number, average: number): TutorRatingSummary {
	if (!count) return { count: 0, average: 0, satisfaction: null };
	const rounded = Math.round(average * 10) / 10;
	return {
		count,
		average: rounded,
		satisfaction: count < MIN_REVIEWS_FOR_SATISFACTION ? null : Math.round((average / 5) * 100),
	};
}

export async function getContactPage(): Promise<CmsContactPage | null> {
	return as(await findOne("api::contact-page.contact-page"));
}

export async function lessonDocumentId(id: number) {
	const sql = db();
	const [row] = await sql`select document_id from lessons where id = ${id}`;
	return (row?.document_id as string) ?? null;
}
