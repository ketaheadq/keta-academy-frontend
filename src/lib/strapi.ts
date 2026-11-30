import type { BlocksContent } from "@strapi/blocks-react-renderer";
import { unstable_rethrow } from "next/navigation";

// New types for Rich Text content
export interface StrapiRichTextBlock {
	type: string;
	children: StrapiRichTextNode[];
}

export interface StrapiRichTextNode {
	type: string;
	text?: string;
	bold?: boolean;
	italic?: boolean;
	underline?: boolean;
	strikethrough?: boolean;
	code?: boolean;
	children?: StrapiRichTextNode[];
	url?: string;
	level?: number;
}

export interface StrapiImage {
	id: number;
	documentId: string;
	name: string;
	alternativeText: string | null;
	caption: string | null;
	width: number;
	height: number;
	formats: Record<string, unknown> | null;
	hash: string;
	ext: string;
	mime: string;
	size: number;
	url: string;
	previewUrl: string | null;
	provider: string;
	provider_metadata: {
		public_id: string;
		resource_type: string;
	};
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

export interface StrapiSettings {
	id: number;
	documentId: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	siteName: string;
	defaultSEODescription: string | null;
	analyticsID: string | null;
	logo: StrapiImage;
	favicon: StrapiImage;
}

export interface StrapiPageCategory {
	id: number;
	documentId: string;
	slug: string;
	title: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	pages: StrapiPage[];
}

// Video Types
export interface StrapiVideo {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	href: string;
	related_datas?: StrapiVideo[];
	page?: StrapiPage;
	isPopular: boolean;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	SEO?: StrapiSEO;
}

// Blog Types
export interface StrapiBlog {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	content: StrapiBlock[];
	image?: StrapiImage;
	category?: string;
	related_datas?: StrapiBlog[];
	page?: StrapiPage;
	isPopular: boolean;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	SEO?: StrapiSEO;
}

// University Types
export interface StrapiUniversity {
	id: number;
	documentId: string;
	title: string;
	description?: string;
	content?: StrapiBlock[];
	slug: string;
	ranking?: number;
	seoTitle?: string;
	seoDescription?: string;
	admission_score?: StrapiAdmissionScore;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

// Department Types
export interface StrapiDepartment {
	id: number;
	documentId: string;
	titile: string; // Note: keeping the typo "titile" as per the schema
	content?: StrapiBlock[];
	admission_score?: StrapiAdmissionScore;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

// Updated Admission Score Types
export interface StrapiAdmissionScore {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	content: StrapiBlock[];
	tableData: string;
	related_datas?: StrapiAdmissionScore[];
	page?: StrapiPage;
	isPopular: boolean;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	university: StrapiUniversity;
	department: StrapiDepartment;
	SEO?: StrapiSEO;
}

// SEO component (`seo.seo` in Strapi)
export interface StrapiSEO {
	id: number;
	metaTitle: string;
	metaDescription: string;
	keywords?: string;
	metaRobots?: string;
	metaImage?: StrapiImage;
}

export interface StrapiPageSEO {
	id: number;
	metaTitle: string;
	metaDescription: string;
	keywords?: string;
	canonicalURL?: string;
	preventIndexing?: boolean;
	metaImage?: StrapiImage;
	structuredData?: Record<string, unknown> | null;
}

export interface StrapiPage {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	pageType:
		| "Üniversite Taban Puanları"
		| "Bölüm Taban Puanları"
		| "Videolar"
		| "Bloglar"
		| "Hesaplama Araçları";
	page_category?: StrapiPageCategory;
	admission_scores?: StrapiAdmissionScore[];
	videos?: StrapiVideo[];
	blogs?: StrapiBlog[];
	SEO?: StrapiPageSEO; // SEO component
}

export interface StrapiSubject {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	description: string;
	icon?: {
		id: number;
		name: string;
	};
	SEO?: StrapiSEO | null;
}

export interface StrapiLesson {
	id: number;
	documentId: string;
	title: string;
	description: string;
	videoURL?: string | null;
	content?: StrapiBlock[];
	attachments?: { id: number; url: string; name: string }[];
	quiz?: StrapiQuiz | null;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	slug: string;
	SEO?: StrapiSEO | null;
}

export interface StrapiCourseLesson {
	id: number;
	documentId: string;
	order: number;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	lesson: StrapiLesson;
	course: StrapiCourse | number;
}

export interface StrapiCourse {
	id: number;
	documentId: string;
	title: string;
	description: string;
	duration: number;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	slug: string;
	thumbnail: StrapiImage;
	image?: StrapiImage | null;
	/** Optional in Strapi: a course can be published without a subject. */
	subject: StrapiSubject | null;
	icon?: {
		id: number;
		name: string;
	};
	grades: StrapiGrade[];
	isPopular: boolean | null;
	course_lessons: StrapiCourseLesson[];
	SEO?: StrapiSEO | null;
}

export interface StrapiGrade {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	order: number;
}

export interface StrapiResponse<T> {
	data: T;
	meta: unknown;
}

// Strapi Block Content Type (for rich text fields)
export type StrapiBlock = BlocksContent[number];

// Answer Option Type
export interface StrapiAnswerOption {
	id: number;
	documentId: string;
	text: string;
	order?: number;
}

// Question Types
export type QuestionType = "multipleChoice" | "trueFalse";

// Question Type
export interface StrapiQuestion {
	id: number;
	documentId: string;
	text: StrapiBlock[];
	type: QuestionType;
	order?: number;
	options: StrapiAnswerOption[];
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

// Quiz Progress Type
export interface StrapiQuizProgress {
	id: number;
	documentId: string;
	score?: number;
	completed: boolean;
	startedAt?: string;
	completedAt?: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

// Quiz Type
export interface StrapiQuiz {
	id: number;
	documentId: string;
	title: string;
	description?: string;
	timeLimit?: number; // in minutes
	passingScore?: number; // percentage (0-100)
	maxAttempts?: number;
	shuffleQuestions?: boolean;
	showCorrectAnswers?: boolean;
	questions: StrapiQuestion[];
	lessons?: StrapiLesson[];
	quiz_progresses?: StrapiQuizProgress[];
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	slug: string;
	thumbnail?: StrapiImage;
	subject?: StrapiSubject;
	grades?: StrapiGrade[];
}

// Privacy Policy and Terms of Service Types
export interface StrapiPrivacyPolicy {
	id: number;
	documentId: string;
	text: StrapiBlock[];
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

export interface StrapiTermsOfService {
	id: number;
	documentId: string;
	text: StrapiBlock[];
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

// Collection Response Type for paginated results
export interface StrapiCollectionResponse<T> {
	data: T[];
	meta: {
		pagination: {
			page: number;
			pageSize: number;
			pageCount: number;
			total: number;
		};
	};
}

// Helper types for form data (when creating/updating)
export interface QuizFormData {
	title: string;
	description?: string;
	timeLimit?: number;
	passingScore?: number;
	maxAttempts?: number;
	shuffleQuestions?: boolean;
	showCorrectAnswers?: boolean;
	questions: QuestionFormData[];
	slug: string;
}

export interface QuestionFormData {
	text: StrapiBlock[];
	type: QuestionType;
	explanation?: StrapiBlock[];
	order?: number;
	options: AnswerOptionFormData[];
}

export interface AnswerOptionFormData {
	text: string;
	isCorrect: boolean;
	order?: number;
}

// Type guards
export const isQuizResponse = (data: unknown): data is StrapiResponse<StrapiQuiz> => {
	const d = data as { data?: { id?: unknown; title?: unknown } } | undefined;
	return typeof d?.data?.id === "number" && Boolean(d?.data?.title);
};

export const isQuizCollectionResponse = (
	data: unknown,
): data is StrapiCollectionResponse<StrapiQuiz> => {
	const d = data as { data?: unknown; meta?: { pagination?: unknown } } | undefined;
	return Array.isArray(d?.data) && Boolean(d?.meta?.pagination);
};

// Quiz-related API functions
export async function getQuizzes() {
	const response = await fetchStrapiData<StrapiResponse<StrapiQuiz[]>>("quizzes?populate=*");
	return response.data;
}

export async function getQuizBySlug(slug: string) {
	const response = await fetchStrapiData<StrapiResponse<StrapiQuiz[]>>(
		`quizzes?filters[slug][$eq]=${encodeURIComponent(slug)}&populate=*`,
	);
	return response.data[0]; // Return first match
}

export async function getQuizzesBySubject(subjectSlug: string) {
	const response = await fetchStrapiData<StrapiResponse<StrapiQuiz[]>>(
		`quizzes?filters[subject][slug][$eq]=${encodeURIComponent(subjectSlug)}&populate=*`,
	);
	return response.data;
}

const STRAPI_URL =
	(typeof window === "undefined" ? process.env.STRAPI_INTERNAL_URL : undefined) ||
	process.env.NEXT_PUBLIC_STRAPI_URL;

export async function fetchStrapiDataUsingToken<T>(endpoint: string, token: string): Promise<T> {
	try {
		const response = await fetch(`${STRAPI_URL}/api/${endpoint}`, {
			headers: {
				Authorization: `Bearer ${token}`,
				"Content-Type": "application/json",
			},
		});

		if (!response.ok) {
			throw new Error(`Failed to fetch data: ${response.statusText}`);
		}

		return await response.json();
	} catch (error) {
		console.error("Error fetching Strapi data:", error);
		throw error;
	}
}
/** Longest wait for one Strapi request; without it a request to a restarting Strapi can hang the page. */
const STRAPI_TIMEOUT_MS = 8_000;
/**
 * Waits before each retry. A Strapi restart (deploy) refuses or 502s requests for ~20 s; retrying
 * for about that long lets a page that renders during a deploy load instead of failing.
 */
const STRAPI_RETRY_DELAYS_MS = [1_000, 3_000, 6_000, 10_000];
/**
 * `next build` pre-renders pages, often with no Strapi reachable (e.g. inside `docker build`).
 * There a failed request must fail at once: retrying would push pages past the 60 s build limit.
 */
const IS_BUILD = process.env.NEXT_PHASE === "phase-production-build";
/** Statuses that mean "Strapi is down or restarting", worth another try. */
const RETRYABLE_STATUS = new Set([502, 503, 504]);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * GET with a timeout, retrying network errors and 502/503/504. Other responses are returned as is.
 * A request that keeps failing throws, so Next.js shows the error page and caches nothing.
 */
async function fetchWithRetry(url: string, init: RequestInit & { next?: { revalidate?: number } }) {
	let lastError: unknown;
	const retries = IS_BUILD ? 0 : STRAPI_RETRY_DELAYS_MS.length;
	for (let attempt = 0; attempt <= retries; attempt++) {
		if (attempt > 0) await sleep(STRAPI_RETRY_DELAYS_MS[attempt - 1]);
		try {
			const response = await fetch(url, {
				...init,
				signal: AbortSignal.timeout(STRAPI_TIMEOUT_MS),
			});
			if (!RETRYABLE_STATUS.has(response.status)) return response;
			lastError = new Error(`Strapi ${response.status} ${response.statusText}`);
		} catch (error) {
			lastError = error;
		}
	}
	throw lastError;
}

export async function fetchStrapiData<T>(
	endpoint: string,
	{ revalidate = 300, allowForbidden = true, quiet = false } = {},
): Promise<T> {
	try {
		const fullUrl = `${STRAPI_URL}/api/${endpoint}`;

		const response = await fetchWithRetry(fullUrl, {
			headers: {
				"Content-Type": "application/json",
			},
			next: { revalidate },
		});

		if (response.status === 403 && allowForbidden) {
			console.warn(
				`⚠️ Permission denied for endpoint: ${endpoint}. Please check Strapi permissions.`,
			);
			// Return empty data structure for 403 errors
			return { data: [] } as T;
		}

		if (!response.ok) {
			if (!quiet) {
				console.error(`❌ Strapi API error: ${response.status} ${response.statusText}`);
				console.error(`Endpoint: ${endpoint}`);
			}
			throw new Error(`Failed to fetch data: ${response.statusText}`);
		}

		return await response.json();
	} catch (error) {
		// Next.js signals a dynamic (revalidate: 0) fetch during prerendering by throwing; that is not a failure.
		unstable_rethrow(error);
		if (!quiet) console.error("Error fetching Strapi data:", error);
		throw error;
	}
}

export async function getSettings(): Promise<StrapiSettings> {
	// Every caller already falls back to defaults, so a missing Setting entry is
	// reported once by the caller instead of dumping a stack trace per request.
	const response = await fetchStrapiData<StrapiResponse<StrapiSettings>>("setting?populate=*", {
		quiet: true,
	});
	if (!response.data?.siteName) {
		throw new Error("Site settings have not been published or are unavailable");
	}
	return response.data;
}

export async function getPageCategories() {
	const response = await fetchStrapiData<StrapiResponse<StrapiPageCategory[]>>(
		"page-categories?populate=*",
	);
	return response.data;
}

export async function getPageBySlug(slug: string): Promise<StrapiPage | null> {
	try {
		const response = await fetchStrapiData<StrapiResponse<StrapiPage[]>>(
			`pages?filters[slug][$eq]=${encodeURIComponent(slug)}&populate=*`,
		);
		return response.data.length > 0 ? response.data[0] : null;
	} catch (error) {
		console.error("Error fetching page by slug:", error);
		return null;
	}
}

// `populate=*` only goes one level deep, so the SEO image would be missing.
const COURSE_POPULATE = ["thumbnail", "image", "icon", "subject", "grades", "course_lessons"]
	.map((field) => `populate[${field}]=true`)
	.concat("populate[SEO][populate]=metaImage")
	.join("&");

export async function getCourse(slug: string) {
	const response = await fetchStrapiData<StrapiResponse<StrapiCourse[]>>(
		`courses?${COURSE_POPULATE}&filters[slug][$eq]=${encodeURIComponent(slug)}`,
	);
	return response.data[0];
}

async function fetchAllStrapiPages<T>(
	fetchPage: (page: number) => Promise<StrapiCollectionResponse<T>>,
): Promise<T[]> {
	// pageCount comes from the first response; later pages can then load concurrently.
	const firstPage = await fetchPage(1);
	const pageCount = firstPage.meta?.pagination?.pageCount ?? 1;
	const remainingPages = await Promise.all(
		Array.from({ length: pageCount - 1 }, (_, index) => fetchPage(index + 2)),
	);
	return [firstPage, ...remainingPages].flatMap((response) => response.data);
}

export async function getLessonsByCourseId(courseId: number) {
	// Strapi returns 25 rows per page by default (100 is the max page size).
	const courseLessons = await fetchAllStrapiPages((page) =>
		fetchStrapiData<StrapiCollectionResponse<StrapiCourseLesson>>(
			`course-lessons?populate[lesson][populate][quiz][populate][questions][populate][options]=true&populate[lesson][populate][attachments]=true&populate[lesson][populate][SEO][populate]=metaImage&filters[course][id][$eq]=${courseId}&sort=order:asc&pagination[page]=${page}&pagination[pageSize]=100`,
		),
	);
	// Unpublished (or deleted) lessons come back as `lesson: null`; skip those links.
	return courseLessons.filter((link) => link.lesson).sort((a, b) => a.order - b.order);
}

export async function getAllCourseLessons(token: string) {
	const lessons = await fetchAllStrapiPages((page) =>
		fetchStrapiDataUsingToken<StrapiCollectionResponse<StrapiCourseLesson>>(
			`course-lessons?populate=*&sort=id:asc&pagination[page]=${page}&pagination[pageSize]=50`,
			token,
		),
	);
	return lessons.filter((link) => link.course && link.lesson).sort((a, b) => a.order - b.order);
}

export async function getSubjects() {
	const response = await fetchStrapiData<StrapiResponse<StrapiSubject[]>>(
		"subjects?populate[icon]=true&populate[SEO][populate]=metaImage",
	);
	return response.data;
}

export async function getGrades() {
	const response = await fetchStrapiData<StrapiResponse<StrapiGrade[]>>("grades");
	return response.data;
}

/** Published courses with the given documentIds, in the same order as `documentIds`. */
export async function getCoursesByDocumentIds(documentIds: string[]): Promise<StrapiCourse[]> {
	if (!documentIds.length) return [];
	// Chunk to keep the query string short and within the 100-row page size.
	const responses = await Promise.all(
		Array.from({ length: Math.ceil(documentIds.length / 50) }, (_, index) => {
			const offset = index * 50;
			const filters = documentIds
				.slice(offset, offset + 50)
				.map(
					(id, filterIndex) => `filters[documentId][$in][${filterIndex}]=${encodeURIComponent(id)}`,
				)
				.join("&");
			return fetchStrapiData<StrapiResponse<StrapiCourse[]>>(
				`courses?${filters}&populate=*&pagination[pageSize]=100`,
				{ revalidate: 0 },
			);
		}),
	);
	const courses = responses.flatMap((response) => response.data);
	const position = new Map(documentIds.map((id, index) => [id, index]));
	return courses.sort(
		(a, b) => (position.get(a.documentId) ?? 0) - (position.get(b.documentId) ?? 0),
	);
}

export async function getCourses() {
	const response = await fetchStrapiData<StrapiResponse<StrapiCourse[]>>("courses?populate=*");
	return response.data;
}

/**
 * The course list is the same for every visitor, so it is cached for a minute: pages that
 * show it can be served from cache instead of waiting on Strapi for each request, and a
 * newly published course still appears within a minute.
 */
export async function getPublishedCourses(
	limit?: number,
	revalidate = 60,
): Promise<StrapiCourse[]> {
	const fetchCourses = (page: number) =>
		fetchStrapiData<StrapiCollectionResponse<StrapiCourse>>(
			`courses?status=published&populate=*&sort=title:asc&pagination[page]=${page}&pagination[pageSize]=${limit ?? 50}`,
			{ revalidate, allowForbidden: false },
		);
	if (limit) {
		const response = await fetchCourses(1);
		return response.data;
	}
	return fetchAllStrapiPages(fetchCourses);
}

export async function getCoursesBySubject(subjectSlug: string) {
	const response = await fetchStrapiData<StrapiResponse<StrapiCourse[]>>(
		`courses?filters[subject][slug][$eq]=${encodeURIComponent(subjectSlug)}&populate=*`,
	);
	return response.data;
}

export async function getSubjectBySlug(slug: string) {
	const subjects = await getSubjects();
	return subjects.find((subject: StrapiSubject) => subject.slug === slug);
}

// Privacy Policy and Terms API functions
export async function getPrivacyPolicy(): Promise<StrapiPrivacyPolicy> {
	const response = await fetchStrapiData<StrapiResponse<StrapiPrivacyPolicy>>("privacy-policy");
	return response.data;
}

export async function getTermsAndCondition(): Promise<StrapiTermsOfService> {
	const response =
		await fetchStrapiData<StrapiResponse<StrapiTermsOfService>>("term-and-condition");
	return response.data;
}

export type CourseStatus = "not_started" | "in_progress" | "completed";

export type QuizStatus = "not_started" | "in_progress" | "completed";

// Progress-related interfaces
export interface StrapiLessonProgress {
	documentId: string;
	isCompleted: boolean;
}

export interface QuizResult {
	totalQuestions: number;
	correctAnswers: number;
	totalPoints: number;
	earnedPoints: number;
	percentage: number;
	passed: boolean;
	attempts: {
		questionId: number;
		selectedAnswer: string;
		correctAnswer: string;
		isCorrect: boolean;
		explanation: StrapiBlock[];
	}[];
}

async function learningRequest<T>(path: string, token: string, options?: RequestInit): Promise<T> {
	const response = await fetch(`${STRAPI_URL}/api/learning/${path}`, {
		...options,
		headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
	});
	if (!response.ok) throw new Error(`Learning request failed: ${response.status}`);
	return (await response.json()).data;
}

export async function getUserLessonProgress(documentIds: string[] | undefined, token: string) {
	const rows = await learningRequest<StrapiLessonProgress[]>("lesson-progress", token);
	if (!documentIds) return rows;
	const requested = new Set(documentIds);
	return rows.filter((row) => requested.has(row.documentId));
}

export type MyCourse = { documentId: string; status: CourseStatus };

/** Courses the signed-in user has started, most recent first. */
export function getMyCourses(token: string) {
	return learningRequest<MyCourse[]>("courses", token);
}

/** Marks a course as started for the signed-in user (idempotent). */
export function startCourse(documentId: string, token: string) {
	return learningRequest<MyCourse>(`courses/${encodeURIComponent(documentId)}/start`, token, {
		method: "POST",
	});
}

export function updateLessonProgress(documentId: string, isCompleted: boolean, token: string) {
	return learningRequest<StrapiLessonProgress>(
		`lesson-progress/${encodeURIComponent(documentId)}`,
		token,
		{
			method: "PUT",
			body: JSON.stringify({ isCompleted }),
		},
	);
}

export function submitQuiz(
	documentId: string,
	answers: Record<number, number>,
	submissionId: string,
	token: string,
) {
	return learningRequest<QuizResult>(`quizzes/${encodeURIComponent(documentId)}/attempts`, token, {
		method: "POST",
		body: JSON.stringify({ answers, submissionId }),
	});
}

export async function getAdmissionScores(): Promise<StrapiAdmissionScore[]> {
	try {
		const response = await fetchStrapiData<StrapiResponse<StrapiAdmissionScore[]>>(
			"admission-scores?populate=*",
		);
		return response.data;
	} catch (error) {
		console.error("Error fetching admission scores - check Strapi permissions:", error);
		return [];
	}
}

export async function getAdmissionScoreBySlug(slug: string): Promise<StrapiAdmissionScore | null> {
	try {
		const response = await fetchStrapiData<StrapiResponse<StrapiAdmissionScore[]>>(
			`admission-scores?filters[slug][$eq]=${encodeURIComponent(slug)}&populate[university][populate]=*&populate[department][populate]=*&populate[page][populate]=*&populate[related_datas][populate]=*&populate[SEO][populate]=*&fields[0]=id&fields[1]=documentId&fields[2]=title&fields[3]=slug&fields[4]=content&fields[5]=isPopular&fields[6]=createdAt&fields[7]=updatedAt&fields[8]=publishedAt`,
		);
		return response.data.length > 0 ? response.data[0] : null;
	} catch (error) {
		console.error("Error fetching admission score by slug - check Strapi permissions:", error);
		return null;
	}
}

export async function getAdmissionScoresByPage(pageSlug: string): Promise<StrapiAdmissionScore[]> {
	try {
		const response = await fetchStrapiData<StrapiResponse<StrapiAdmissionScore[]>>(
			`admission-scores?filters[page][slug][$eq]=${encodeURIComponent(pageSlug)}&populate[university][populate]=*&populate[department][populate]=*&fields[0]=id&fields[1]=documentId&fields[2]=title&fields[3]=slug&fields[5]=isPopular&fields[6]=createdAt&fields[7]=updatedAt&fields[8]=publishedAt&pagination[pageSize]=100`,
		);
		return response.data;
	} catch (error) {
		console.error(
			"Error fetching admission scores by page - check Strapi permissions for admission-scores collection:",
			error,
		);
		return [];
	}
}

export async function getAdmissionScoreTableDataBySlug(slug: string): Promise<string | null> {
	try {
		const fullUrl = `${STRAPI_URL}/api/admission-scores?filters[slug][$eq]=${encodeURIComponent(slug)}&fields[0]=tableData`;

		const response = await fetch(fullUrl, {
			headers: {
				"Content-Type": "application/json",
			},
			next: { revalidate: 3600 }, // Cache for 1 hour
		});

		if (response.status === 403) {
			console.warn(
				`⚠️ Permission denied for table data endpoint: ${slug}. Please check Strapi permissions.`,
			);
			return null;
		}

		if (!response.ok) {
			console.error(`❌ Strapi API error: ${response.status} ${response.statusText}`);
			throw new Error(`Failed to fetch table data: ${response.statusText}`);
		}

		const data = await response.json();
		return data.data && data.data.length > 0 ? data.data[0].tableData : null;
	} catch (error) {
		console.error(
			"Error fetching admission score table data by slug - check Strapi permissions:",
			error,
		);
		return null;
	}
}

// University API functions
export async function getUniversities(): Promise<StrapiUniversity[]> {
	try {
		const response =
			await fetchStrapiData<StrapiResponse<StrapiUniversity[]>>("universities?populate=*");
		return response.data;
	} catch (error) {
		console.error("Error fetching universities - check Strapi permissions:", error);
		return [];
	}
}

export async function getUniversityBySlug(slug: string): Promise<StrapiUniversity | null> {
	try {
		const response = await fetchStrapiData<StrapiResponse<StrapiUniversity[]>>(
			`universities?filters[slug][$eq]=${encodeURIComponent(slug)}&populate=*`,
		);
		return response.data.length > 0 ? response.data[0] : null;
	} catch (error) {
		console.error("Error fetching university by slug - check Strapi permissions:", error);
		return null;
	}
}

// Department API functions
export async function getDepartments(): Promise<StrapiDepartment[]> {
	try {
		const response =
			await fetchStrapiData<StrapiResponse<StrapiDepartment[]>>("departments?populate=*");
		return response.data;
	} catch (error) {
		console.error("Error fetching departments - check Strapi permissions:", error);
		return [];
	}
}

export async function getDepartmentBySlug(slug: string): Promise<StrapiDepartment | null> {
	try {
		const response = await fetchStrapiData<StrapiResponse<StrapiDepartment[]>>(
			`departments?filters[slug][$eq]=${encodeURIComponent(slug)}&populate=*`,
		);
		return response.data.length > 0 ? response.data[0] : null;
	} catch (error) {
		console.error("Error fetching department by slug - check Strapi permissions:", error);
		return null;
	}
}

// Video API functions
export async function getVideos(): Promise<StrapiVideo[]> {
	try {
		const response = await fetchStrapiData<StrapiResponse<StrapiVideo[]>>("videos?populate=*");
		return response.data;
	} catch (error) {
		console.error("Error fetching videos - check Strapi permissions:", error);
		return [];
	}
}

export async function getVideoBySlug(slug: string): Promise<StrapiVideo | null> {
	try {
		const response = await fetchStrapiData<StrapiResponse<StrapiVideo[]>>(
			`videos?filters[slug][$eq]=${encodeURIComponent(slug)}&populate=*`,
		);
		return response.data.length > 0 ? response.data[0] : null;
	} catch (error) {
		console.error("Error fetching video by slug - check Strapi permissions:", error);
		return null;
	}
}

export async function getVideosByPage(pageSlug: string): Promise<StrapiVideo[]> {
	try {
		const response = await fetchStrapiData<StrapiResponse<StrapiVideo[]>>(
			`videos?filters[page][slug][$eq]=${encodeURIComponent(pageSlug)}&populate=*&pagination[pageSize]=100`,
		);
		return response.data;
	} catch (error) {
		console.error(
			"Error fetching videos by page - check Strapi permissions for videos collection:",
			error,
		);
		return [];
	}
}

// Blog API functions
export async function getBlogs(): Promise<StrapiBlog[]> {
	try {
		const response = await fetchStrapiData<StrapiResponse<StrapiBlog[]>>("blogs?populate=*");
		return response.data;
	} catch (error) {
		console.error("Error fetching blogs - check Strapi permissions:", error);
		return [];
	}
}

// `populate=*` stops one level down: no SEO image, and related posts without their covers.
const BLOG_POPULATE = ["image", "page"]
	.map((field) => `populate[${field}]=true`)
	.concat("populate[SEO][populate]=metaImage")
	.join("&");
const BLOG_DETAIL_POPULATE = `${BLOG_POPULATE}&populate[related_datas][populate][image]=true`;

/**
 * Every published post that belongs to a page, newest first: for the sitemap, the feed and
 * /llms.txt. A post without a page has no URL, so it is left out.
 */
export async function getAllBlogs(): Promise<StrapiBlog[]> {
	const blogs = await fetchAllStrapiPages((page) =>
		fetchStrapiData<StrapiCollectionResponse<StrapiBlog>>(
			`blogs?${BLOG_POPULATE}&sort=publishedAt:desc&pagination[page]=${page}&pagination[pageSize]=100`,
		),
	);
	return blogs.filter((blog) => blog.page?.slug && blog.page.pageType === "Bloglar");
}

export async function getBlogBySlug(slug: string): Promise<StrapiBlog | null> {
	try {
		const response = await fetchStrapiData<StrapiResponse<StrapiBlog[]>>(
			`blogs?filters[slug][$eq]=${encodeURIComponent(slug)}&${BLOG_DETAIL_POPULATE}`,
		);
		return response.data.length > 0 ? response.data[0] : null;
	} catch (error) {
		console.error("Error fetching blog by slug - check Strapi permissions:", error);
		return null;
	}
}

export async function getBlogsByPage(pageSlug: string): Promise<StrapiBlog[]> {
	try {
		const response = await fetchStrapiData<StrapiResponse<StrapiBlog[]>>(
			`blogs?filters[page][slug][$eq]=${encodeURIComponent(pageSlug)}&populate=*&pagination[pageSize]=100`,
		);
		return response.data;
	} catch (error) {
		console.error(
			"Error fetching blogs by page - check Strapi permissions for blogs collection:",
			error,
		);
		return [];
	}
}

// Tutoring Profile Types
export interface StrapiTutoringProfile {
	id: number;
	documentId: string;
	name: string;
	/** URL slug for /ozel-ders/[slug]; falls back to documentId when empty. */
	slug?: string | null;
	title: string;
	/** Used for the WhatsApp and call buttons; falls back to the contact page phone. */
	phone?: string | null;
	content: StrapiBlock[];
	experties: string; // Note: keeping the typo from API
	price: number;
	/** Legacy, manually entered value. Satisfaction now comes from member reviews. */
	successRate?: number | null;
	studentCount: number;
	exprienceYears: number; // Note: keeping the typo from API
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	subjects: StrapiSubject[];
	profilePicture: StrapiImage;
	SEO?: StrapiSEO | null;
}

// Tutoring Profile API functions
const TUTOR_POPULATE =
	"populate[subjects]=true&populate[profilePicture]=true&populate[SEO][populate]=metaImage";

export async function getTutoringProfiles(): Promise<StrapiTutoringProfile[]> {
	try {
		const response = await fetchStrapiData<StrapiResponse<StrapiTutoringProfile[]>>(
			`tutoring-profiles?${TUTOR_POPULATE}&pagination[pageSize]=100`,
		);
		return response.data;
	} catch (error) {
		console.error("Error fetching tutoring profiles - check Strapi permissions:", error);
		return [];
	}
}

/** URL segment for a tutor's page: the slug, or the documentId when no slug is set. */
export function tutorPath(tutor: Pick<StrapiTutoringProfile, "slug" | "documentId">) {
	return `/ozel-ders/${encodeURIComponent(tutor.slug || tutor.documentId)}`;
}

/** Finds a tutor by slug, falling back to documentId (for tutors without a slug). */
export async function getTutoringProfile(slugOrId: string): Promise<StrapiTutoringProfile | null> {
	const value = encodeURIComponent(slugOrId);
	const fetchProfile = (field: "slug" | "documentId") =>
		fetchStrapiData<StrapiResponse<StrapiTutoringProfile[]>>(
			`tutoring-profiles?filters[${field}][$eq]=${value}&${TUTOR_POPULATE}`,
		);
	const slugMatch = await fetchProfile("slug");
	if (slugMatch.data?.length) return slugMatch.data[0];
	const documentIdMatch = await fetchProfile("documentId");
	return documentIdMatch.data?.[0] ?? null;
}

// Tutor reviews
export type TutorRatingSummary = {
	count: number;
	average: number;
	/** Average rating as a percentage of 5 stars; null when there are no reviews. */
	satisfaction: number | null;
};
export type TutorReview = { rating: number; comment: string; author: string; updatedAt: string };
export type MyTutorReview = { rating: number; comment: string };

export const EMPTY_RATING: TutorRatingSummary = { count: 0, average: 0, satisfaction: null };

/** Rating summary of every tutor, keyed by tutor documentId. */
export async function getTutorRatingSummaries(): Promise<Record<string, TutorRatingSummary>> {
	try {
		const response = await fetchStrapiData<{
			data: (TutorRatingSummary & { tutorDocumentId: string })[];
		}>("tutor-reviews/summary", { revalidate: 0 }); // fresh, so a new review shows up right away
		return Object.fromEntries(
			(response.data ?? []).map(({ tutorDocumentId, ...summary }) => [tutorDocumentId, summary]),
		);
	} catch (error) {
		unstable_rethrow(error);
		console.error("Error fetching tutor rating summaries:", error);
		return {};
	}
}

async function reviewRequest<T>(path: string, options: RequestInit = {}, token?: string) {
	const response = await fetch(`${STRAPI_URL}/api/tutor-reviews/${path}`, {
		cache: "no-store",
		...options,
		headers: {
			"Content-Type": "application/json",
			...(token ? { Authorization: `Bearer ${token}` } : {}),
		},
	});
	if (!response.ok) throw new Error(`Review request failed: ${response.status}`);
	return (await response.json()) as T;
}

export function getTutorReviews(tutorDocumentId: string) {
	return reviewRequest<{ data: TutorReview[]; meta: TutorRatingSummary }>(
		encodeURIComponent(tutorDocumentId),
	);
}

export async function getMyTutorReview(tutorDocumentId: string, token: string) {
	const response = await reviewRequest<{ data: MyTutorReview | null }>(
		`${encodeURIComponent(tutorDocumentId)}/mine`,
		{},
		token,
	);
	return response.data;
}

export function saveTutorReview(tutorDocumentId: string, review: MyTutorReview, token: string) {
	return reviewRequest(
		encodeURIComponent(tutorDocumentId),
		{ method: "PUT", body: JSON.stringify(review) },
		token,
	);
}

export function deleteTutorReview(tutorDocumentId: string, token: string) {
	return reviewRequest(encodeURIComponent(tutorDocumentId), { method: "DELETE" }, token);
}

// Contact Page Types
export interface StrapiSocialMediaLink {
	id: number;
	platform: string;
	url: string;
}

export interface StrapiContactPage {
	id: number;
	documentId: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	phone: string;
	email: string;
	address: string;
}

export interface ContactFormData {
	name: string;
	email: string;
	phone: string;
	subject: string;
	message: string;
	category: string;
}

// Contact Page API functions
export async function getContactPage(): Promise<StrapiContactPage> {
	try {
		const response =
			await fetchStrapiData<StrapiResponse<StrapiContactPage>>("contact-page?populate=*");
		return response.data;
	} catch (error) {
		console.error("Error fetching contact page - check Strapi permissions:", error);
		throw error;
	}
}
