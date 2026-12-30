export interface CmsImage {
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

export interface CmsPageCategory {
	id: number;
	documentId: string;
	slug: string;
	title: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	pages: CmsPage[];
}

// Video Types
export interface CmsVideo {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	href: string;
	related_datas?: CmsVideo[];
	page?: CmsPage;
	isPopular: boolean;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	SEO?: CmsSEO;
}

// Blog Types
export interface CmsBlog {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	/** Only the first blocks on posts read for a list, which carry `wordCount` instead. */
	content: CmsBlock[];
	wordCount?: number;
	image?: CmsImage;
	category?: string;
	related_datas?: CmsBlog[];
	page?: CmsPage;
	isPopular: boolean;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	SEO?: CmsSEO;
}

// University Types
interface CmsUniversity {
	id: number;
	documentId: string;
	title: string;
	description?: string;
	content?: CmsBlock[];
	slug: string;
	ranking?: number;
	seoTitle?: string;
	seoDescription?: string;
	admission_score?: CmsAdmissionScore;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

// Department Types
interface CmsDepartment {
	id: number;
	documentId: string;
	titile: string; // Note: keeping the typo "titile" as per the schema
	content?: CmsBlock[];
	admission_score?: CmsAdmissionScore;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

// Updated Admission Score Types
export interface CmsAdmissionScore {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	content: CmsBlock[];
	tableData: string;
	related_datas?: CmsAdmissionScore[];
	page?: CmsPage;
	isPopular: boolean;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	university: CmsUniversity;
	department: CmsDepartment;
	SEO?: CmsSEO;
}

// SEO component (`seo.seo` in the content model)
export interface CmsSEO {
	id: number;
	metaTitle: string;
	metaDescription: string;
	keywords?: string;
	metaRobots?: string;
	metaImage?: CmsImage;
}

export interface CmsPageSEO {
	id: number;
	metaTitle: string;
	metaDescription: string;
	keywords?: string;
	canonicalURL?: string;
	preventIndexing?: boolean;
	metaImage?: CmsImage;
	structuredData?: Record<string, unknown> | null;
}

export interface CmsPage {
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
	page_category?: CmsPageCategory;
	/** Published posts of the page; only on the pages of `getPageCategories`. */
	postCount?: number;
	admission_scores?: CmsAdmissionScore[];
	videos?: CmsVideo[];
	blogs?: CmsBlog[];
	SEO?: CmsPageSEO; // SEO component
}

export interface CmsSubject {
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
	SEO?: CmsSEO | null;
}

/** A file attached to a lesson, as the media library stores it. */
export interface CmsAttachment {
	id?: number;
	url: string;
	name: string;
	/** With the dot: ".pdf". */
	ext?: string | null;
	/** In kilobytes. */
	size?: number | null;
}

export interface CmsLesson {
	id: number;
	documentId: string;
	title: string;
	description: string;
	videoURL?: string | null;
	content?: CmsBlock[];
	attachments?: CmsAttachment[] | null;
	/** On the course page without its questions, only their number; see `fetchQuiz`. */
	quiz?: (Omit<CmsQuiz, "questions"> & { questionCount?: number }) | null;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	slug: string;
	SEO?: CmsSEO | null;
}

export interface CmsCourseLesson {
	id: number;
	documentId: string;
	order: number;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	lesson: CmsLesson;
	course: CmsCourse | number;
}

export interface CmsCourse {
	id: number;
	documentId: string;
	title: string;
	description: string;
	duration: number;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	slug: string;
	thumbnail: CmsImage;
	image?: CmsImage | null;
	/** Optional: a course can be published without a subject. */
	subject: CmsSubject | null;
	icon?: {
		id: number;
		name: string;
	};
	grades: CmsGrade[];
	isPopular: boolean | null;
	course_lessons: CmsCourseLesson[];
	SEO?: CmsSEO | null;
}

export interface CmsGrade {
	id: number;
	documentId: string;
	title: string;
	slug: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	order: number;
}

// Rich text ("blocks"): a list of block nodes, each holding inline nodes.
export interface CmsTextNode {
	type: "text";
	text: string;
	bold?: boolean;
	italic?: boolean;
	underline?: boolean;
	strikethrough?: boolean;
	code?: boolean;
}

export interface CmsLinkNode {
	type: "link";
	url: string;
	children: CmsTextNode[];
}

export type CmsInlineNode = CmsTextNode | CmsLinkNode;

export interface CmsListItemNode {
	type: "list-item";
	children: CmsInlineNode[];
}

export interface CmsListNode {
	type: "list";
	format: "ordered" | "unordered";
	children: (CmsListItemNode | CmsListNode)[];
}

export interface CmsImageNode {
	type: "image";
	image: {
		name: string;
		alternativeText?: string | null;
		url: string;
		caption?: string | null;
		width: number;
		height: number;
		formats?: Record<string, unknown>;
		hash: string;
		ext: string;
		mime: string;
		size: number;
		previewUrl?: string | null;
		provider: string;
		provider_metadata?: unknown;
		createdAt: string;
		updatedAt: string;
	};
	children: [{ type: "text"; text: "" }];
}

/** One block of a rich-text field. */
export type CmsBlock =
	| { type: "paragraph"; children: CmsInlineNode[] }
	| { type: "quote"; children: CmsInlineNode[] }
	| { type: "code"; children: CmsInlineNode[] }
	| { type: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; children: CmsInlineNode[] }
	| CmsListNode
	| CmsImageNode;

// Answer Option Type
interface CmsAnswerOption {
	id: number;
	documentId: string;
	text: string;
	order?: number;
}

// Question Types
type QuestionType = "multipleChoice" | "trueFalse";

// Question Type
interface CmsQuestion {
	id: number;
	documentId: string;
	text: CmsBlock[];
	type: QuestionType;
	order?: number;
	options: CmsAnswerOption[];
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
}

// Quiz Progress Type
interface CmsQuizProgress {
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
export interface CmsQuiz {
	id: number;
	documentId: string;
	title: string;
	description?: string;
	timeLimit?: number; // in minutes
	passingScore?: number; // percentage (0-100)
	maxAttempts?: number;
	shuffleQuestions?: boolean;
	showCorrectAnswers?: boolean;
	questions: CmsQuestion[];
	lessons?: CmsLesson[];
	quiz_progresses?: CmsQuizProgress[];
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	slug: string;
	thumbnail?: CmsImage;
	subject?: CmsSubject;
	grades?: CmsGrade[];
}

/**
 * API calls the browser makes. They go to this site's own route handlers (`src/app/api`),
 * ; server components read content through `lib/content.ts` instead.
 */
const API = "/api";

/** Courses with the given documentIds, in that order (for client components). */
export async function getCoursesByDocumentIds(documentIds: string[]): Promise<CmsCourse[]> {
	if (!documentIds.length) return [];
	const response = await fetch(
		`${API}/courses?ids=${documentIds.map(encodeURIComponent).join(",")}`,
		{
			cache: "no-store",
		},
	);
	if (!response.ok) throw new Error(`Courses request failed: ${response.status}`);
	return (await response.json()).data;
}

/** Every course-lesson link with its course and lesson (progress overview). */
export async function getAllCourseLessons(_token?: string): Promise<CmsCourseLesson[]> {
	const response = await fetch(`${API}/course-lessons`, { cache: "no-store" });
	if (!response.ok) throw new Error(`Course lessons request failed: ${response.status}`);
	return (await response.json()).data;
}

type CourseStatus = "not_started" | "in_progress" | "completed";

// Progress-related interfaces
export interface CmsLessonProgress {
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
	/** Points this attempt earned; null when they could not be counted. */
	puan?: number | null;
	/** One video solution for the whole quiz; absent in attempts saved before videos existed. */
	videoCozum?: string | null;
	attempts: {
		questionId: number;
		selectedAnswer: string;
		correctAnswer: string;
		isCorrect: boolean;
		explanation: CmsBlock[];
		/** This question's video solution. */
		videoCozum?: string | null;
	}[];
}

async function learningRequest<T>(path: string, token: string, options?: RequestInit): Promise<T> {
	const response = await fetch(`${API}/learning/${path}`, {
		...options,
		headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
	});
	if (!response.ok) throw new Error(`Learning request failed: ${response.status}`);
	return (await response.json()).data;
}

export async function getUserLessonProgress(documentIds: string[] | undefined, token: string) {
	const rows = await learningRequest<CmsLessonProgress[]>("lesson-progress", token);
	if (!documentIds) return rows;
	const requested = new Set(documentIds);
	return rows.filter((row) => requested.has(row.documentId));
}

type MyCourse = { documentId: string; status: CourseStatus };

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
	return learningRequest<CmsLessonProgress>(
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

/**
 * Downloads a quiz's members-only printable PDF (questions only, no answer key). The server
 * keeps a stored copy and rebuilds it when the content changes, so this is usually instant.
 */
export async function downloadQuizPdf(documentId: string, fileName: string, token: string) {
	const path = `learning/quizzes/${encodeURIComponent(documentId)}/pdf`;
	const response = await fetch(`${API}/${path}`, {
		headers: { Authorization: `Bearer ${token}` },
	});
	if (!response.ok) throw new Error(`PDF request failed: ${response.status}`);
	const url = URL.createObjectURL(await response.blob());
	const link = document.createElement("a");
	link.href = url;
	link.download = fileName;
	document.body.appendChild(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** A quiz with its questions, asked for when a student opens it. */
export async function fetchQuiz(documentId: string): Promise<CmsQuiz> {
	const response = await fetch(`${API}/mobile/quizzes/${encodeURIComponent(documentId)}`);
	if (!response.ok) throw new Error(`Quiz request failed: ${response.status}`);
	return (await response.json()).data;
}

// Tutoring Profile Types
export interface CmsTutoringProfile {
	id: number;
	documentId: string;
	name: string;
	/** URL slug for /ozel-ders/[slug]; falls back to documentId when empty. */
	slug?: string | null;
	title: string;
	/** Used for the WhatsApp and call buttons; falls back to the contact page phone. */
	phone?: string | null;
	content: CmsBlock[];
	experties: string; // Note: keeping the typo from API
	price: number;
	/** Legacy, manually entered value. Satisfaction now comes from member reviews. */
	successRate?: number | null;
	studentCount: number;
	exprienceYears: number; // Note: keeping the typo from API
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	subjects: CmsSubject[];
	profilePicture: CmsImage;
	SEO?: CmsSEO | null;
}

/** URL segment for a tutor's page: the slug, or the documentId when no slug is set. */
export function tutorPath(tutor: Pick<CmsTutoringProfile, "slug" | "documentId">) {
	return `/ozel-ders/${encodeURIComponent(tutor.slug || tutor.documentId)}`;
}

// Tutor reviews
export type TutorRatingSummary = {
	count: number;
	average: number;
	/** Average rating as a percentage of 5 stars; null when there are too few reviews. */
	satisfaction: number | null;
};
export type TutorReview = { rating: number; comment: string; author: string; updatedAt: string };
type MyTutorReview = { rating: number; comment: string };

export const EMPTY_RATING: TutorRatingSummary = { count: 0, average: 0, satisfaction: null };

async function reviewRequest<T>(path: string, options: RequestInit = {}, token?: string) {
	const response = await fetch(`${API}/tutor-reviews/${path}`, {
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
export interface CmsContactPage {
	id: number;
	documentId: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	phone: string;
	email: string;
	address: string;
}
