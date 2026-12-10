import type { BlocksContent } from "@strapi/blocks-react-renderer";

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
interface StrapiUniversity {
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
interface StrapiDepartment {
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

// Strapi Block Content Type (for rich text fields)
export type StrapiBlock = BlocksContent[number];

// Answer Option Type
interface StrapiAnswerOption {
	id: number;
	documentId: string;
	text: string;
	order?: number;
}

// Question Types
type QuestionType = "multipleChoice" | "trueFalse";

// Question Type
interface StrapiQuestion {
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
interface StrapiQuizProgress {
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

/**
 * API calls the browser makes. They go to this site's own route handlers (`src/app/api`),
 * which replaced Strapi; server components read content through `lib/content.ts` instead.
 */
const API = "/api";

/** Courses with the given documentIds, in that order (for client components). */
export async function getCoursesByDocumentIds(documentIds: string[]): Promise<StrapiCourse[]> {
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
export async function getAllCourseLessons(_token?: string): Promise<StrapiCourseLesson[]> {
	const response = await fetch(`${API}/course-lessons`, { cache: "no-store" });
	if (!response.ok) throw new Error(`Course lessons request failed: ${response.status}`);
	return (await response.json()).data;
}

type CourseStatus = "not_started" | "in_progress" | "completed";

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
	const response = await fetch(`${API}/learning/${path}`, {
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

/**
 * Downloads a members-only printable PDF (quiz or mock exam: questions only, no answer key).
 * The server keeps a stored copy and rebuilds it when the content changes, so this is usually instant.
 */
export async function downloadPrintablePdf(path: string, fileName: string, token: string) {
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

export function downloadQuizPdf(documentId: string, fileName: string, token: string) {
	return downloadPrintablePdf(
		`learning/quizzes/${encodeURIComponent(documentId)}/pdf`,
		fileName,
		token,
	);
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

/** URL segment for a tutor's page: the slug, or the documentId when no slug is set. */
export function tutorPath(tutor: Pick<StrapiTutoringProfile, "slug" | "documentId">) {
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
