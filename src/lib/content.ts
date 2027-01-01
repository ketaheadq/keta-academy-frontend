import "server-only";
import { cache } from "react";
import type {
	CmsAdmissionScore,
	CmsBlock,
	CmsBlog,
	CmsContactPage,
	CmsCourse,
	CmsCourseLesson,
	CmsGrade,
	CmsLesson,
	CmsPage,
	CmsPageCategory,
	CmsQuiz,
	CmsSubject,
	CmsTutoringProfile,
	CmsVideo,
	TutorRatingSummary,
} from "@/lib/cms";
import { type Doc, findMany, findOne } from "@/server/content/repo";
import { db } from "@/server/db";
import { COURSES_TAG, cachedRead, courseTag } from "./content-cache";

export { idOf } from "@/server/content/repo";

/**
 * Site content, read straight from Postgres (server components and route handlers only).
 * The content types are in `lib/cms.ts`.
 */

const as = <T>(value: unknown) => value as T;

// The menu and the footer read these two on every page.
const readSettings = cachedRead("settings-v1", () => findOne("api::setting.setting"));
// The topic with the most posts comes first; topics with equally many keep their order.
const readPageCategories = cachedRead("page-categories-v3", async () => {
	const sql = db();
	const [categories, counts] = await Promise.all([
		findMany("api::page-category.page-category", { populate: "*" }),
		sql`select page_id, count(*)::int as n from blogs
			where published_at is not null and page_id is not null group by page_id`,
	]);
	const postsOf = new Map(counts.map((row) => [row.page_id as number, row.n as number]));
	for (const category of categories) {
		category.pages = (category.pages as Doc[])
			.map((page) => ({ ...page, postCount: postsOf.get(page.id as number) ?? 0 }))
			.toSorted((a, b) => b.postCount - a.postCount);
	}
	return categories;
});

type Settings = Doc & {
	siteName: string;
	logo: { url: string } | null;
	favicon: { url: string } | null;
	defaultSEODescription: string | null;
	analyticsID: string | null;
};

/** Null until the site settings are filled in and published. */
export async function getSettings(): Promise<Settings | null> {
	const settings = await readSettings();
	return settings?.siteName ? (settings as Settings) : null;
}

export async function getPageCategories(): Promise<CmsPageCategory[]> {
	return as(await readPageCategories());
}

/**
 * The page, or null when there is no such page. A failed query throws (see blog/[slug]).
 * Only its category comes with it: what a page lists is read by the functions below, and
 * `populate: "*"` used to load every admission score (with its whole table), video and post
 * of the page each time one of its sub-pages was rendered. Cached per request, because a
 * page's metadata and its body both ask for it.
 */
export const getPageBySlug = cache(
	async (slug: string): Promise<CmsPage | null> =>
		as(await findOne("api::page.page", { where: { slug }, populate: { page_category: true } })),
);

const readCourse = cachedRead(
	"course-v2",
	(id: number) =>
		findOne("api::course.course", {
			where: { id },
			populate: { subject: true, grades: true, course_lessons: true },
		}),
	{ tags: (id) => [courseTag(id)] },
);

/** The course at an address, looked up in the list of all: a made-up address costs no query. */
export async function getCourse(slug: string): Promise<CmsCourse | undefined> {
	const link = (await getCourseLinks()).find((course) => course.slug === slug);
	return as((link && (await readCourse(link.id))) ?? undefined);
}

/**
 * A course's lessons for its page. Each quiz comes without its questions, only their number
 * (`questionCount`): they are most of a course's data, and few visitors open a quiz. The page
 * asks for them when one does (`getQuiz`).
 */
export const getCoursePageLessons = cachedRead(
	"course-page-lessons-v1",
	async (courseId: number): Promise<CmsLesson[]> => {
		const links = await findMany("api::course-lesson.course-lesson", {
			where: { course: courseId },
			populate: { lesson: { quiz: true } },
			orderBy: "order",
			omit: { "api::quiz.quiz": ["questions"] },
		});
		const lessons = links.filter((link) => link.lesson).map((link) => link.lesson as Doc);
		const quizIds = lessons.flatMap((lesson) => (lesson.quiz ? [lesson.quiz.id as number] : []));
		if (quizIds.length) {
			const sql = db();
			const counts = await sql`select id, case jsonb_typeof(questions) when 'array'
					then jsonb_array_length(questions) else 0 end as n
				from quizzes where id in ${sql([...new Set(quizIds)])}`;
			const countOf = new Map(counts.map((row) => [row.id as number, row.n as number]));
			for (const { quiz } of lessons) {
				if (!quiz) continue;
				delete quiz.questions;
				quiz.questionCount = countOf.get(quiz.id) ?? 0;
			}
		}
		return as(lessons);
	},
	{ tags: (courseId) => [courseTag(courseId)] },
);

/** The address and last edit of every published lesson in a course, in one query (sitemap). */
export async function getLessonDates(): Promise<
	{ courseId: number; slug: string; updatedAt: Date }[]
> {
	const sql = db();
	return await sql`select cl.course_id as "courseId", l.slug, l.updated_at as "updatedAt"
		from course_lessons cl
		join lessons l on l.id = cl.lesson_id and l.published_at is not null
		order by cl."order"`;
}

/** A published quiz with its questions, without the answer key and explanations. */
export async function getQuiz(documentId: string): Promise<CmsQuiz | null> {
	return as(await findOne("api::quiz.quiz", { where: { documentId } }));
}

/** Lessons with their quizzes' questions, as the mobile app reads them. */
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

const readPublishedCourses = cachedRead(
	"published-courses-v1",
	(limit: number | null) => courseCards({ orderBy: "title", limit: limit ?? undefined }),
	{ tags: () => [COURSES_TAG] },
);

export async function getPublishedCourses(limit?: number): Promise<CmsCourse[]> {
	return as(await readPublishedCourses(limit ?? null));
}

/** A subject's published courses, oldest first. */
export async function getCoursesBySubject(subjectSlug: string): Promise<CmsCourse[]> {
	return (await getPublishedCourses())
		.filter((course) => course.subject?.slug === subjectSlug)
		.sort((a, b) => a.id - b.id);
}

/**
 * What a link to a course needs, for every published course. The pages of a course link the others
 * with this and not with `getPublishedCourses`: a lesson added to one course changes that list,
 * and would have the lesson pages of all the others built again.
 */
export const getCourseLinks = cachedRead("course-links-v1", async () => {
	const courses = await findMany("api::course.course", {
		orderBy: "title",
		populate: { grades: true },
	});
	return (courses as unknown as CmsCourse[]).map(({ id, documentId, title, slug, grades }) => ({
		id,
		documentId,
		title,
		slug,
		grades: grades.map((grade) => ({ title: grade.title })),
	}));
});

export const getSubjectBySlug = cache(
	async (slug: string): Promise<CmsSubject | undefined> =>
		as((await findOne("api::subject.subject", { where: { slug } })) ?? undefined),
);

type LegalText = { text: CmsBlock[] | null; updatedAt: string };

export async function getPrivacyPolicy(): Promise<LegalText | null> {
	return as(await findOne("api::privacy-policy.privacy-policy"));
}

export async function getTermsAndCondition(): Promise<LegalText | null> {
	return as(await findOne("api::term-and-condition.term-and-condition"));
}

/**
 * An admission score's table can be large, and pages read it on its own
 * (`getAdmissionScoreTableDataBySlug`), so other reads leave it in the database.
 */
const WITHOUT_TABLE = { "api::admission-score.admission-score": ["tableData"] };

const withoutTable = (doc: Doc) => {
	const rest = { ...doc };
	delete rest.tableData;
	return rest;
};

export const getAdmissionScoreBySlug = cache(
	async (slug: string): Promise<CmsAdmissionScore | null> => {
		const score = await findOne("api::admission-score.admission-score", {
			where: { slug },
			populate: { university: true, department: true, page: true, related_datas: true },
			omit: WITHOUT_TABLE,
		});
		return as(score ? withoutTable(score) : null);
	},
);

export async function getAdmissionScoresByPage(pageSlug: string): Promise<CmsAdmissionScore[]> {
	const page = await findOne("api::page.page", { where: { slug: pageSlug } });
	if (!page) return [];
	const scores = await findMany("api::admission-score.admission-score", {
		where: { page: page.id },
		populate: { university: true, department: true },
		limit: 500,
		omit: WITHOUT_TABLE,
	});
	return as(scores.map(withoutTable));
}

export async function getAdmissionScoreTableDataBySlug(slug: string): Promise<string | null> {
	const sql = db();
	const [row] =
		await sql`select table_data from admission_scores where slug = ${slug} and published_at is not null limit 1`;
	return (row?.table_data as string) ?? null;
}

export const getVideoBySlug = cache(
	async (slug: string): Promise<CmsVideo | null> =>
		as(await findOne("api::video.video", { where: { slug }, populate: "*" })),
);

export async function getVideosByPage(pageSlug: string): Promise<CmsVideo[]> {
	const page = await findOne("api::page.page", { where: { slug: pageSlug } });
	if (!page) return [];
	return as(
		await findMany("api::video.video", { where: { page: page.id }, populate: "*", limit: 500 }),
	);
}

/** How much of a post a list reads: enough for a card's excerpt and the app's preview. */
const PREVIEW_BLOCKS = 4;

/**
 * Posts for cards and lists: each with its page, its first blocks as `content` (images left
 * out) and `wordCount` for the reading time, counted by the database. Reading whole articles
 * to list them was a large share of Supabase's egress quota.
 */
async function blogCards(options: Parameters<typeof findMany>[1]) {
	const blogs = await findMany("api::blog.blog", {
		...options,
		populate: { page: true },
		omit: { "api::blog.blog": ["content"] },
	});
	if (!blogs.length) return blogs;
	const sql = db();
	const previews = await sql`
		select b.id,
			(select coalesce(jsonb_agg(first.block order by first.position), '[]')
				from (select e.block, e.position
					from jsonb_array_elements(case jsonb_typeof(b.content) when 'array' then b.content else '[]' end)
						with ordinality as e(block, position)
					where e.block->>'type' is distinct from 'image'
					order by e.position limit ${PREVIEW_BLOCKS}) as first) as content,
			(select count(*)::int
				from jsonb_path_query(b.content, 'strict $.**.text') as t(node),
					regexp_matches(t.node #>> '{}', '[^[:space:]]+', 'g')) as word_count
		from blogs b where b.id in ${sql(blogs.map((blog) => blog.id as number))}`;
	const byId = new Map(previews.map((row) => [row.id, row]));
	for (const blog of blogs) {
		blog.content = byId.get(blog.id)?.content ?? [];
		blog.wordCount = byId.get(blog.id)?.word_count ?? 0;
	}
	return blogs;
}

const inBlogPage = (blog: { page?: { slug?: string; pageType?: string } | null }) =>
	Boolean(blog.page?.slug) && blog.page?.pageType === "Bloglar";

/** Every published post that belongs to a blog page, newest first (sitemap, feed, llms.txt). */
export async function getAllBlogs(): Promise<CmsBlog[]> {
	const blogs = await blogCards({ orderBy: "publishedAt:desc" });
	return as(blogs.filter(inBlogPage));
}

// The menu shows the newest posts on every page. A few more than it shows are read, because a
// post outside a blog page is left out.
const readNewestBlogs = cachedRead("newest-blogs-v1", async (count: number) => {
	const blogs = await blogCards({ orderBy: "publishedAt:desc", limit: count + 6 });
	return blogs.filter(inBlogPage).slice(0, count);
});

/** The newest published posts that belong to a blog page. */
export async function getNewestBlogs(count: number): Promise<CmsBlog[]> {
	return as(await readNewestBlogs(count));
}

/** The same posts with their whole text, for /llms-full.txt only. */
export async function getAllBlogsInFull(): Promise<CmsBlog[]> {
	const blogs = await findMany("api::blog.blog", {
		populate: { page: true },
		orderBy: "publishedAt:desc",
	});
	return as(blogs.filter(inBlogPage));
}

/** One post in full; its related posts come as cards. */
export const getBlogBySlug = cache(async (slug: string): Promise<CmsBlog | null> => {
	const blog = await findOne("api::blog.blog", { where: { slug }, populate: { page: true } });
	if (!blog) return null;
	const sql = db();
	const links = await sql`select target_id from blogs_related_datas
		where source_id = ${blog.id} order by position, target_id`;
	const ids = links.map((link) => link.target_id as number);
	const related = ids.length ? await blogCards({ where: { id: ids } }) : [];
	blog.related_datas = related.toSorted((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
	return as(blog);
});

export async function getBlogsByPage(pageSlug: string): Promise<CmsBlog[]> {
	const page = await findOne("api::page.page", { where: { slug: pageSlug } });
	if (!page) return [];
	return as(await blogCards({ where: { page: page.id }, limit: 500 }));
}

/**
 * Guides to link from the home page: the ones marked popular first, then the newest, so the
 * section is full even before anything is marked. Posts without a page have no URL and are left out.
 */
export async function getFeaturedBlogs(count = 8): Promise<CmsBlog[]> {
	const blogs: CmsBlog[] = as(await blogCards({ orderBy: "publishedAt:desc", limit: 500 }));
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
export const getTutoringProfile = cache(
	async (slugOrId: string): Promise<CmsTutoringProfile | null> => {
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
	},
);

/**
 * Rating summary of every tutor, keyed by tutor documentId. Empty for now: reviews are off the
 * site and the app until each can be tied to a paid lesson. They are kept in tutor_reviews.
 */
export function getTutorRatingSummaries(): Promise<Record<string, TutorRatingSummary>> {
	return Promise.resolve({});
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
