import "server-only";
import {
	getAdmissionScoreBySlug,
	getAdmissionScoresByPage,
	getAdmissionScoreTableDataBySlug,
	getAllBlogs,
	getBlogBySlug,
	getContactPage,
	getCourse,
	getCoursePageLessons,
	getCoursesByDocumentIds,
	getCoursesBySubject,
	getLessonsByCourseId,
	getPageCategories,
	getPrivacyPolicy,
	getPublishedCourses,
	getQuiz,
	getSubjects,
	getTermsAndCondition,
	getTutoringProfile,
	getTutoringProfiles,
	getVideoBySlug,
	getVideosByPage,
} from "@/lib/content";
import { getHomeSlides } from "@/lib/home";
import { searchLessons } from "@/lib/lesson-search";
import { getVideoChannel } from "@/lib/video-channel";
import { parseSinifSegment, parseYaziliSegment } from "@/lib/yazili";
import { findCourse, findYazili, yaziliKonulari } from "@/lib/yazili-server";
import { findOne } from "@/server/content/repo";

/**
 * Public, read-only content for the mobile app: GET /api/mobile/<path> (see BACKEND.md).
 *
 * Web pages read content in server components; the app has no server of its own, so the same
 * functions (lib/content.ts) are offered here as JSON. Only published documents are returned
 * and private fields (quiz answer keys, explanations) are left out, as on the site. Everything
 * per user (sign-in, progress, exams, reviews) has its own routes under /api.
 *
 * Each entry takes the path's variable parts and the query; null or undefined means 404.
 */
type Handler = (params: string[], query: URLSearchParams) => Promise<unknown>;

const ROUTES: Record<string, Handler> = {
	courses: (_, query) => {
		const ids = query.get("ids");
		if (ids !== null) return getCoursesByDocumentIds(ids.split(",").filter(Boolean).slice(0, 200));
		const subject = query.get("subject");
		if (subject) return getCoursesBySubject(subject);
		const limit = Number(query.get("limit"));
		return getPublishedCourses(
			Number.isInteger(limit) && limit > 0 ? Math.min(limit, 200) : undefined,
		);
	},
	"courses/:slug": ([slug]) => getCourse(slug),
	"courses/:slug/lessons": async ([slug]) => {
		const course = await getCourse(slug);
		return course && getLessonsByCourseId(course.id);
	},
	// The channel of a published lesson's video only, so this can't be used to look up any video.
	"courses/:slug/lessons/:lesson/channel": async ([slug, lessonSlug]) => {
		const course = await getCourse(slug);
		if (!course) return null;
		const lessons = await getCoursePageLessons(course.id);
		return getVideoChannel(lessons.find((lesson) => lesson.slug === lessonSlug)?.videoURL);
	},
	// Lessons of every course by title, as on /kurslar?q=.
	"lesson-search": (_, query) => searchLessons((query.get("q") ?? "").trim().slice(0, 80)),
	// The path is the web page's: yazili/9-sinif/matematik/1-donem-2-yazili/topics.
	"yazili/:sinif/:ders/:yazili/topics": async ([sinifSegment, dersSlug, yaziliSegment]) => {
		const sinif = parseSinifSegment(sinifSegment);
		const term = parseYaziliSegment(yaziliSegment);
		if (!sinif || !term) return null;
		const [group, course] = await Promise.all([
			findYazili({ sinif, dersSlug, ...term }),
			findCourse(sinif, dersSlug),
		]);
		return group && yaziliKonulari(group, course);
	},
	"quizzes/:documentId": ([documentId]) => getQuiz(documentId), // the site's course page asks for this one too
	subjects: () => getSubjects(),
	"page-categories": () => getPageCategories(),
	"pages/:slug": ([slug]) =>
		findOne("api::page.page", { where: { slug }, populate: { page_category: true } }),
	"pages/:slug/admission-scores": ([slug]) => getAdmissionScoresByPage(slug),
	"pages/:slug/videos": ([slug]) => getVideosByPage(slug),
	"pages/:slug/blogs": async ([slug]) =>
		(await getAllBlogs()).filter((blog) => blog.page?.slug === slug),
	"admission-scores/:slug": ([slug]) => getAdmissionScoreBySlug(slug),
	"admission-scores/:slug/table": ([slug]) => getAdmissionScoreTableDataBySlug(slug),
	"videos/:slug": ([slug]) => getVideoBySlug(slug),
	blogs: () => getAllBlogs(),
	"blogs/:slug": ([slug]) => getBlogBySlug(slug),
	tutors: () => getTutoringProfiles(),
	"tutors/:slug": ([slugOrId]) => getTutoringProfile(slugOrId),
	slides: () => getHomeSlides(),
	"contact-page": () => getContactPage(),
	"privacy-policy": () => getPrivacyPolicy(),
	terms: () => getTermsAndCondition(),
};

const PATTERNS = Object.entries(ROUTES).map(([pattern, handler]) => ({
	parts: pattern.split("/"),
	handler,
}));

/** The document(s) at a path; undefined when there is no such path or document. */
export async function mobileContent(path: string[], query: URLSearchParams): Promise<unknown> {
	const route = PATTERNS.find(
		({ parts }) =>
			parts.length === path.length &&
			parts.every((part, i) => part.startsWith(":") || part === path[i]),
	);
	if (!route) return undefined;
	const params = path.filter((_, i) => route.parts[i].startsWith(":"));
	return (await route.handler(params, query)) ?? undefined;
}
