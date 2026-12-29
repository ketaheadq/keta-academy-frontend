"use client";

import {
	ArrowLeft,
	BookOpen,
	CheckCircle,
	Circle,
	Clock,
	FileDown,
	GraduationCap,
	Target,
} from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Quiz from "@/components/features/quiz/quiz";
import RichTextRenderer from "@/components/shared/content/rich-text-renderer";
import { DetailLoadingSkeleton } from "@/components/shared/loading-skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import ShareButton from "@/components/ui/share-button";
import { useLessonProgress } from "@/hooks/useLessonProgress";
import type { CmsCourse, CmsGrade, CmsLesson, CmsQuiz } from "@/lib/cms";
import { downloadQuizPdf, fetchQuiz, startCourse, submitQuiz } from "@/lib/cms";
import { DURATION, EASE_IN, EASE_OUT } from "@/lib/motion";
import { authHref } from "@/lib/redirect";
import { subjectColor } from "@/lib/subject-style";
import { extractYouTubeVideoId } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import LessonAttachments from "./lesson-attachments";
import LessonVideo from "./lesson-video";

// Extended lesson interface for mock data with additional properties
interface ExtendedLesson extends CmsLesson {
	duration: number;
	order: number;
	youtubeVideoId: string | null;
}

interface CoursePageProps {
	course: CmsCourse;
	lessons: CmsLesson[];
	ders_ismi?: string;
	searchParams?: { ders_ismi?: string };
	/** Lesson documentId → a mock exam that covers the lesson's topic. */
	miniDenemeler?: Record<string, { baslik: string; slug: string }>;
	/** The YouTube channel of the lesson the server opened; another lesson's arrives with its URL. */
	videoChannel?: { lessonId: string; name: string; url: string } | null;
}

type LessonQuiz = NonNullable<CmsLesson["quiz"]>;

type QuizState = "idle" | "loading" | "error";

const QUIZ_LABEL: Record<QuizState, string> = {
	idle: "Quiz Çöz",
	loading: "Quiz açılıyor...",
	error: "Quiz açılamadı",
};

type PdfState = "idle" | "loading" | "error";

const QUIZ_PDF_LABEL: Record<PdfState, string> = {
	idle: "Quiz PDF",
	loading: "PDF hazırlanıyor...",
	error: "PDF indirilemedi",
};

function formatDuration(minutes: number) {
	const hours = Math.floor(minutes / 60);
	const mins = minutes % 60;
	if (hours > 0) {
		return mins > 0 ? `${hours} sa ${mins} dk` : `${hours} sa`;
	}
	return `${mins} dk`;
}

function CourseInfoCard({
	course,
	totalLessons,
}: Readonly<{ course: CmsCourse; totalLessons: number }>) {
	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center space-x-2">
					<BookOpen className="h-5 w-5" />
					<span>Bu Ders Hakkında</span>
				</CardTitle>
			</CardHeader>
			<CardContent>
				<div className="grid gap-6 md:grid-cols-2">
					<div>
						<h2 className="text-foreground mb-2 font-semibold">Açıklama</h2>
						<p className="text-muted-foreground mb-4">{course.description}</p>

						<div className="space-y-2">
							{course.subject && (
								<div className="flex items-center space-x-2">
									<Target className="text-muted-foreground h-4 w-4" />
									<span className="text-muted-foreground text-sm">
										Konu: {course.subject.title}
									</span>
								</div>
							)}
							<div className="flex items-center space-x-2">
								<GraduationCap className="text-muted-foreground h-4 w-4" />
								<span className="text-muted-foreground text-sm">
									Sınıf: {course.grades.map((g: CmsGrade) => g.title).join(", ")}
								</span>
							</div>
							{/* Most courses have no running time yet; "0 dk" would read as an empty course. */}
							{course.duration > 0 && (
								<div className="flex items-center space-x-2">
									<Clock className="text-muted-foreground h-4 w-4" />
									<span className="text-muted-foreground text-sm">
										Toplam Süre: {formatDuration(course.duration)}
									</span>
								</div>
							)}
							<div className="flex items-center space-x-2">
								<BookOpen className="text-muted-foreground h-4 w-4" />
								<span className="text-muted-foreground text-sm">{totalLessons} Ders</span>
							</div>
						</div>
					</div>

					<div>
						<Image
							src={course.thumbnail?.url || course.image?.url || "/placeholder.svg"}
							alt={course.thumbnail?.alternativeText || course.title}
							width={course.thumbnail?.width || 640}
							height={course.thumbnail?.height || 360}
							className="h-48 w-full rounded-lg object-cover"
						/>
					</div>
				</div>
			</CardContent>
		</Card>
	);
}

function CompleteButton({
	done,
	disabled,
	onComplete,
}: Readonly<{ done: boolean; disabled: boolean; onComplete: () => void }>) {
	return (
		<Button
			variant={done ? "secondary" : "default"}
			onClick={done ? undefined : onComplete}
			className="flex items-center space-x-2"
			disabled={disabled}
		>
			{done ? <CheckCircle className="pop-in h-4 w-4" /> : <Circle className="h-4 w-4" />}
			<span>{done ? "Tamamlandı" : "Tamamlandı İşaretle"}</span>
		</Button>
	);
}

export default function CoursePage({
	course,
	lessons,
	ders_ismi,
	searchParams,
	miniDenemeler = {},
	videoChannel,
}: Readonly<CoursePageProps>) {
	const router = useRouter();
	const pathname = usePathname();
	const { user, jwt, isAuthenticated } = useAuthStore();

	// Opening a course while signed in counts as starting it (shows up in /derslerim).
	useEffect(() => {
		if (!jwt) return;
		startCourse(course.documentId, jwt).catch((error) =>
			console.error("Could not mark course as started", error),
		);
	}, [jwt, course.documentId]);

	// Computed while rendering, not in effects: the server-rendered page must contain the course
	// title and lessons (search engines saw only the loading skeleton before).
	const extendedLessons = useMemo<ExtendedLesson[]>(
		() =>
			lessons.map((lesson, index) => ({
				...lesson,
				duration: 30, // Default duration: lessons carry none of their own yet
				order: index + 1,
				youtubeVideoId: lesson.videoURL ? extractYouTubeVideoId(lesson.videoURL) : null,
			})),
		[lessons],
	);

	// Use the custom hook for progress management
	const {
		lessonProgress,
		isLoading: isLoadingProgress,
		markLessonComplete,
	} = useLessonProgress(lessons.map((lesson) => lesson.documentId));

	// The open lesson: the one in the URL, or the one just clicked (the URL follows).
	const urlLesson = searchParams?.ders_ismi || ders_ismi;
	const [selectedSlug, setSelectedSlug] = useState(urlLesson);
	useEffect(() => setSelectedSlug(urlLesson), [urlLesson]);
	const currentLesson =
		extendedLessons.find((lesson) => lesson.slug === selectedSlug) ?? extendedLessons[0] ?? null;

	const [showQuiz, setShowQuiz] = useState(false);
	const [currentQuiz, setCurrentQuiz] = useState<CmsQuiz | null>(null);

	const completedLessons = extendedLessons.filter(
		(lesson) => lessonProgress[lesson.documentId],
	).length;
	const totalLessons = extendedLessons.length;

	const getCurrentLessonUrl = () => {
		if ("window" in globalThis) {
			return `${globalThis.window.location.origin}${pathname}?ders_ismi=${currentLesson?.slug}`;
		}
		return "";
	};

	// Signing in brings them back to this lesson.
	const lessonPath = currentLesson ? `${pathname}?ders_ismi=${currentLesson.slug}` : pathname;
	const loginHref = authHref("/giris", lessonPath);

	const handleLessonSelect = (lesson: ExtendedLesson) => {
		setSelectedSlug(lesson.slug);
		// Update URL with current lesson
		router.push(`${pathname}?ders_ismi=${lesson.slug}`, { scroll: false });
	};

	const handleNextLesson = () => {
		const currentIndex = extendedLessons.findIndex((lesson) => lesson.id === currentLesson?.id);
		if (currentIndex < extendedLessons.length - 1) {
			const nextLesson = extendedLessons[currentIndex + 1];
			setSelectedSlug(nextLesson.slug);
			// Update URL with next lesson
			router.push(`${pathname}?ders_ismi=${nextLesson.slug}`, {
				scroll: false,
			});
		}
	};

	const handlePreviousLesson = () => {
		const currentIndex = extendedLessons.findIndex((lesson) => lesson.id === currentLesson?.id);
		if (currentIndex > 0) {
			const prevLesson = extendedLessons[currentIndex - 1];
			setSelectedSlug(prevLesson.slug);
			// Update URL with previous lesson
			router.push(`${pathname}?ders_ismi=${prevLesson.slug}`, {
				scroll: false,
			});
		}
	};

	const [quizState, setQuizState] = useState<QuizState>("idle");
	const handleStartQuiz = async (quiz: LessonQuiz) => {
		if (!jwt) {
			router.push(loginHref);
			return;
		}
		setQuizState("loading");
		try {
			setCurrentQuiz(await fetchQuiz(quiz.documentId));
			setShowQuiz(true);
			setQuizState("idle");
		} catch (error) {
			console.error("Quiz could not be opened", error);
			setQuizState("error");
			setTimeout(() => setQuizState("idle"), 3000);
		}
	};

	const handleCloseQuiz = () => {
		setShowQuiz(false);
		setCurrentQuiz(null);
	};

	// Escape closes the quiz, and the page behind it doesn't scroll while it's open.
	useEffect(() => {
		if (!showQuiz) return;
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			setShowQuiz(false);
			setCurrentQuiz(null);
		};
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		document.addEventListener("keydown", onKey);
		return () => {
			document.body.style.overflow = previousOverflow;
			document.removeEventListener("keydown", onKey);
		};
	}, [showQuiz]);

	const [pdfState, setPdfState] = useState<PdfState>("idle");
	const handleDownloadQuizPdf = async (quiz: LessonQuiz) => {
		if (!jwt) {
			router.push(loginHref);
			return;
		}
		setPdfState("loading");
		try {
			const name = (currentLesson?.slug || quiz.documentId).replace(/[^a-z0-9-]/gi, "-");
			await downloadQuizPdf(quiz.documentId, `ketalearn-${name}-quiz.pdf`, jwt);
			setPdfState("idle");
		} catch (error) {
			console.error("Quiz PDF could not be downloaded", error);
			setPdfState("error");
			setTimeout(() => setPdfState("idle"), 3000);
		}
	};

	if (extendedLessons.length === 0 || !currentLesson) {
		return <DetailLoadingSkeleton showBreadcrumb={false} />;
	}

	return (
		<div>
			<div>
				<Link
					href="/kurslar"
					className="text-muted-foreground hover:text-foreground mb-5 inline-flex items-center gap-2 text-sm font-medium"
				>
					<ArrowLeft className="size-4" /> Derslere dön
				</Link>
				<header className="border-border mb-6 flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<p className="eyebrow">
							{[course.subject?.title, course.grades.map((grade) => grade.title).join(", ")]
								.filter(Boolean)
								.join(" · ")}
						</p>
						<h1 className="mt-3 text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">
							{course.title}
						</h1>
					</div>
					<div className="text-muted-foreground flex items-center gap-2 font-mono text-[0.65rem]">
						<BookOpen className="size-4" /> {completedLessons}/{totalLessons} ders tamamlandı
					</div>
				</header>
				{/* Show authentication notice if not logged in */}
				{!isAuthenticated && (
					<div className="border-primary/20 bg-accent/15 mb-6 rounded-xl border p-4">
						<p className="text-primary text-sm">
							<strong>Not:</strong> İlerlemenizi kaydetmek için{" "}
							<Link href={loginHref} className="underline">
								giriş yapın
							</Link>
							.
						</p>
					</div>
				)}

				<div className="grid gap-6 lg:grid-cols-3">
					{/* Main Content - Video Player */}
					{/* min-w-0: grid items default to min-width:auto, so wide content pushed the page past the viewport on mobile */}
					<div className="min-w-0 space-y-6 lg:col-span-2">
						<AnimatePresence mode="wait" initial={false}>
							<m.div
								key={currentLesson.documentId}
								initial={{ opacity: 0, x: 12 }}
								animate={{ opacity: 1, x: 0 }}
								exit={{ opacity: 0, x: -8 }}
								transition={{ duration: DURATION.base, ease: EASE_OUT }}
							>
								<Card className="overflow-hidden py-0">
									<CardContent className="p-0">
										{currentLesson.youtubeVideoId && (
											<LessonVideo
												key={currentLesson.documentId}
												videoId={currentLesson.youtubeVideoId}
												title={currentLesson.title}
												label={course.title}
												color={subjectColor(course.subject)}
												onEnded={() => {
													if (isAuthenticated && !lessonProgress[currentLesson.documentId]) {
														void markLessonComplete(currentLesson.documentId);
													}
												}}
											/>
										)}
										<div className="blog-content p-4 sm:p-7">
											<div className="mb-4">
												{/* The cover already shows the title; screen readers and search engines read it here. */}
												<h2
													className={
														currentLesson.youtubeVideoId
															? "sr-only"
															: "text-foreground mb-3 text-2xl font-semibold tracking-[-0.035em] wrap-break-word sm:text-3xl"
													}
												>
													{currentLesson.title}
												</h2>
												<p className="text-muted-foreground">{currentLesson.description}</p>
												{/* Most lesson videos belong to other teachers' channels. */}
												{currentLesson.youtubeVideoId && (
													<p className="text-muted-foreground mt-2 text-sm">
														{videoChannel?.lessonId === currentLesson.documentId ? (
															<>
																Video:{" "}
																<a
																	href={videoChannel.url}
																	target="_blank"
																	rel="noopener noreferrer"
																	className="text-foreground font-semibold underline underline-offset-4"
																>
																	{videoChannel.name}
																</a>{" "}
																(YouTube). Hakları kanal sahibine aittir.
															</>
														) : (
															"Video, yayınlandığı YouTube kanalından gösterilir; hakları kanal sahibine aittir."
														)}
													</p>
												)}
											</div>

											{currentLesson.content?.length ? (
												<RichTextRenderer content={currentLesson.content} />
											) : null}
											<LessonAttachments attachments={currentLesson.attachments} />
											{miniDenemeler[currentLesson.documentId] && (
												<Link
													href={`/deneme-sinavlari/${miniDenemeler[currentLesson.documentId].slug}`}
													className="border-primary/20 bg-accent/15 text-foreground hover:bg-accent/25 mt-6 flex items-center gap-2 rounded-xl border p-4 font-medium"
												>
													<Target className="h-4 w-4 shrink-0" aria-hidden="true" />
													Bu konunun mini denemesini çöz:{" "}
													{miniDenemeler[currentLesson.documentId].baslik}
												</Link>
											)}
											<div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
												<div className="flex items-center gap-2">
													<Button
														variant="outline"
														onClick={handlePreviousLesson}
														disabled={
															extendedLessons.findIndex((l) => l.id === currentLesson?.id) === 0
														}
													>
														Önceki
													</Button>
													<Button
														variant="outline"
														onClick={handleNextLesson}
														disabled={
															extendedLessons.findIndex((l) => l.id === currentLesson?.id) ===
															extendedLessons.length - 1
														}
													>
														Sonraki
													</Button>
												</div>

												<div className="flex flex-wrap items-center gap-2">
													<ShareButton
														url={getCurrentLessonUrl()}
														title={currentLesson.title}
														description={course.title}
													/>
													{user ? (
														<CompleteButton
															done={lessonProgress[currentLesson.documentId]}
															disabled={!isAuthenticated}
															onComplete={() => markLessonComplete(currentLesson.documentId)}
														/>
													) : (
														<Button
															variant="outline"
															onClick={() => router.push(loginHref)}
															className="flex items-center space-x-2"
														>
															Giriş Yap
														</Button>
													)}

													{currentLesson.quiz?.questionCount ? (
														<Button
															variant="outline"
															onClick={() => handleStartQuiz(currentLesson.quiz as LessonQuiz)}
															disabled={quizState === "loading"}
															className="flex items-center space-x-2"
														>
															<Target className="h-4 w-4" />
															<span>{QUIZ_LABEL[quizState]}</span>
														</Button>
													) : null}
													{currentLesson.quiz?.questionCount ? (
														<Button
															variant="outline"
															onClick={() =>
																handleDownloadQuizPdf(currentLesson.quiz as LessonQuiz)
															}
															disabled={pdfState === "loading"}
															className="flex items-center space-x-2"
															title="Soruları yazdırmak için PDF olarak indir (cevap anahtarı yok)"
														>
															<FileDown className="h-4 w-4" />
															<span>{QUIZ_PDF_LABEL[pdfState]}</span>
														</Button>
													) : null}
												</div>
											</div>
										</div>
									</CardContent>
								</Card>
							</m.div>
						</AnimatePresence>

						<CourseInfoCard course={course} totalLessons={totalLessons} />
					</div>

					{/* Sidebar - Lessons List */}
					<div className="min-w-0 lg:col-span-1">
						<Card className="sticky top-[116px] overflow-hidden">
							<CardHeader>
								<CardTitle className="flex items-center justify-between">
									<span>Konular</span>
									<Badge variant="secondary">
										{completedLessons}/{totalLessons}
									</Badge>
								</CardTitle>
								<CardDescription>
									Dersteki ilerlemenizi takip edin
									{isLoadingProgress && <span className="text-primary ml-2">(Yükleniyor...)</span>}
								</CardDescription>
							</CardHeader>
							<CardContent className="p-0">
								{/* Radix wraps the content in a `display: table` div that grows with the longest
								    line, which disables truncate/line-clamp; force it back to a normal block. */}
								<ScrollArea className="h-96 [&_[data-slot=scroll-area-viewport]>div]:block!">
									<div className="space-y-2 p-4">
										{extendedLessons.map((lesson, index) => (
											<div key={lesson.documentId}>
												<button
													type="button"
													className={`w-full cursor-pointer rounded-lg p-3 text-left transition-colors ${
														currentLesson?.id === lesson.id
															? "border-primary bg-card border shadow-[inset_3px_0_0_var(--color-accent)]"
															: "hover:bg-secondary border border-transparent"
													}`}
													onClick={() => handleLessonSelect(lesson)}
												>
													<div className="flex items-start space-x-3">
														<div className="mt-1 shrink-0">
															{lessonProgress[lesson.documentId] ? (
																<CheckCircle className="text-primary h-5 w-5" />
															) : (
																<Circle className="text-muted-foreground h-5 w-5" />
															)}
														</div>
														<div className="min-w-0 flex-1">
															<div className="flex items-center justify-between gap-2">
																<p
																	className="text-foreground min-w-0 flex-1 truncate text-sm font-medium"
																	title={`${lesson.order}. ${lesson.title}`}
																>
																	{lesson.order}. {lesson.title}
																</p>
															</div>
															<p className="text-muted-foreground mt-1 line-clamp-2 text-xs">
																{lesson.description}
															</p>
															{lesson.quiz && (
																<Badge variant="outline" className="mt-2 text-xs">
																	Quiz
																</Badge>
															)}
														</div>
													</div>
												</button>
												{index < extendedLessons.length - 1 && <Separator className="my-2" />}
											</div>
										))}
									</div>
								</ScrollArea>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Quiz Modal: rendered into <body> so no transformed parent can move it. */}
				{typeof document !== "undefined" &&
					createPortal(
						<AnimatePresence>
							{showQuiz && currentQuiz && jwt && (
								<m.div
									className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-4"
									initial={{ opacity: 0 }}
									animate={{ opacity: 1 }}
									exit={{ opacity: 0 }}
									transition={{ duration: DURATION.fast, ease: EASE_IN }}
								>
									<m.div
										role="dialog"
										aria-modal="true"
										aria-label={currentQuiz.title}
										className="max-h-[calc(100dvh-1.5rem)] w-full max-w-4xl overflow-y-auto overscroll-contain rounded-3xl sm:max-h-[90vh]"
										initial={{ opacity: 0, scale: 0.97, y: 12 }}
										animate={{ opacity: 1, scale: 1, y: 0 }}
										transition={{ duration: DURATION.base, ease: EASE_OUT }}
									>
										<Quiz
											quiz={currentQuiz}
											onSubmit={(answers, submissionId) =>
												submitQuiz(currentQuiz.documentId, answers, submissionId, jwt)
											}
											onClose={handleCloseQuiz}
										/>
									</m.div>
								</m.div>
							)}
						</AnimatePresence>,
						document.body,
					)}
			</div>
		</div>
	);
}
