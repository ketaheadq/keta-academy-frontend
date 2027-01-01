"use client";

import {
	AlertCircle,
	ArrowLeft,
	ArrowRight,
	CheckCircle,
	Clock,
	PlayCircle,
	RotateCcw,
	Target,
	Trophy,
	X,
	XCircle,
} from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Kazanc } from "@/components/features/puan/kazanc";
import { CountUp } from "@/components/motion/count-up";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import type { CmsBlock, CmsQuiz, QuizResult } from "@/lib/cms";
import { extractTextFromBlocks } from "@/lib/utils";

type ImageBlock = Extract<CmsBlock, { type: "image" }>;

/** Figures attached to a question as image blocks (e.g. a diagram the question refers to). */
function QuestionImages({
	blocks,
	className = "",
}: Readonly<{ blocks: CmsBlock[]; className?: string }>) {
	const images = (blocks ?? []).filter(
		(block): block is ImageBlock => block.type === "image" && Boolean(block.image?.url),
	);
	if (!images.length) return null;
	return (
		<div className={`space-y-3 ${className}`}>
			{images.map((block) => {
				const image = block.image;
				const isSvg = /\.svg(\?|$)/i.test(image.url);
				return (
					<Image
						key={image.url}
						src={image.url}
						alt={image.alternativeText || ""}
						width={image.width || 800}
						height={image.height || 400}
						// SVG figures are already sharp at any size; the optimiser would reject them.
						unoptimized={isSvg}
						className="h-auto w-full rounded-md border bg-white"
					/>
				);
			})}
		</div>
	);
}

// The quiz sits over the lesson page: an opaque card that doesn't lift on hover keeps it readable.
const QUIZ_CARD = "bg-card mx-auto w-full max-w-4xl hover:translate-y-0";

/** A video solution on YouTube, opened in a new tab. */
function VideoSolutionLink({
	href,
	children,
	variant = "outline",
}: Readonly<{ href: string; children: React.ReactNode; variant?: "default" | "outline" }>) {
	return (
		<Button asChild variant={variant} size="sm">
			<a href={href} target="_blank" rel="noopener noreferrer">
				<PlayCircle aria-hidden="true" /> {children}
			</a>
		</Button>
	);
}

/** The score and a question-by-question review, shown once the quiz is sent. */
function QuizResults({
	quiz,
	result,
	onRetake,
	onClose,
}: Readonly<{ quiz: CmsQuiz; result: QuizResult; onRetake: () => void; onClose: () => void }>) {
	return (
		<Card className={QUIZ_CARD}>
			<CardHeader className="relative text-center">
				<Button
					variant="ghost"
					size="sm"
					aria-label="Quizi kapat"
					onClick={onClose}
					className="absolute -top-2 right-3"
				>
					<X className="h-4 w-4" />
				</Button>
				<div className="mb-4 flex justify-center">
					{result.passed ? (
						<div className="bg-primary/10 pop-in rounded-full p-3">
							<Trophy className="text-primary h-8 w-8" />
						</div>
					) : (
						<div className="bg-destructive/10 rounded-full p-3">
							<XCircle className="text-destructive h-8 w-8" />
						</div>
					)}
				</div>
				<CardTitle className="text-2xl">
					{result.passed ? "Harika iş çıkardın." : "Bir kez daha dene."}
				</CardTitle>
				<CardDescription>
					{result.passed
						? "Quizi başarıyla tamamladınız!"
						: `Geçmek için %${quiz.passingScore || 70} gerekli. Puanınız %${result.percentage.toFixed(1)}`}
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-6">
				<Kazanc puan={result.puan} />
				{/* Score Summary */}
				<div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
					<div className="bg-primary/10 rounded-lg p-4 text-center">
						<div className="text-primary text-2xl font-bold">{result.percentage.toFixed(1)}%</div>
						<div className="text-muted-foreground text-sm">Başarı</div>
					</div>
					<div className="bg-primary/10 rounded-lg p-4 text-center">
						<div className="text-primary text-2xl font-bold">
							<CountUp value={result.correctAnswers} />
						</div>
						<div className="text-muted-foreground text-sm">Doğru</div>
					</div>
					<div className="bg-destructive/10 rounded-lg p-4 text-center">
						<div className="text-destructive text-2xl font-bold">
							<CountUp value={result.totalQuestions - result.correctAnswers} />
						</div>
						<div className="text-muted-foreground text-sm">Yanlış</div>
					</div>
					<div className="bg-primary/10 rounded-lg p-4 text-center">
						<div className="text-primary text-2xl font-bold">
							{result.earnedPoints}/{result.totalPoints}
						</div>
						<div className="text-muted-foreground text-sm">Doğru / soru</div>
					</div>
				</div>

				{/* Sent only with the result: during the quiz it would give the answers away. */}
				{result.videoCozum && (
					<div className="bg-secondary flex flex-col items-center gap-3 rounded-xl p-4 text-center sm:flex-row sm:justify-between sm:text-left">
						<p className="text-sm">Soruların çözümünü videodan adım adım izle.</p>
						<VideoSolutionLink href={result.videoCozum} variant="default">
							Videolu çözümü izle
						</VideoSolutionLink>
					</div>
				)}

				{/* Question Review */}
				<div className="space-y-4">
					<h3 className="text-lg font-semibold">Soru İncelemesi</h3>
					{quiz.questions.map((question, index) => {
						const attempt = result.attempts.find((a) => a.questionId === question.id);
						const questionText = extractTextFromBlocks(question.text);
						const explanationText = extractTextFromBlocks(attempt?.explanation ?? []);

						return (
							<Card
								key={question.id}
								className={`border-l-4 py-0 hover:translate-y-0 ${attempt?.isCorrect ? "border-l-[#8fbd46]" : "border-l-destructive"}`}
							>
								<CardContent className="p-4">
									<div className="flex items-start gap-3">
										<div className="mt-0.5 shrink-0">
											{attempt?.isCorrect ? (
												<CheckCircle className="text-primary h-5 w-5" />
											) : (
												<XCircle className="text-destructive h-5 w-5" />
											)}
										</div>
										<div className="min-w-0 flex-1">
											<p className="text-foreground mb-2 leading-snug font-medium">
												{index + 1}. {questionText}
											</p>
											<QuestionImages blocks={question.text} className="mb-3 max-w-md" />
											<div className="space-y-2 text-sm">
												<div>
													<span className="text-muted-foreground">Cevabınız: </span>
													<span
														className={
															attempt?.isCorrect
																? "text-primary font-medium"
																: "text-destructive font-medium"
														}
													>
														{attempt?.selectedAnswer?.toString()}
													</span>
												</div>
												{!attempt?.isCorrect && (
													<div>
														<span className="text-muted-foreground">Doğru cevap: </span>
														<span className="text-primary font-medium">
															{attempt?.correctAnswer}
														</span>
													</div>
												)}
												{explanationText && (
													<div className="bg-accent/20 text-foreground mt-2 rounded-lg p-3">
														<strong>Açıklama:</strong> {explanationText}
													</div>
												)}
												{attempt?.videoCozum && (
													<div className="pt-1">
														<VideoSolutionLink href={attempt.videoCozum}>
															Çözümü izle
														</VideoSolutionLink>
													</div>
												)}
											</div>
										</div>
									</div>
								</CardContent>
							</Card>
						);
					})}
				</div>

				{/* Action Buttons */}
				<div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
					<Button onClick={onRetake} className="flex items-center gap-2">
						<RotateCcw className="h-4 w-4" />
						<span>Tekrar Dene</span>
					</Button>
					<Button variant="outline" onClick={onClose}>
						Quizi Kapat
					</Button>
				</div>
			</CardContent>
		</Card>
	);
}

interface QuizProps {
	quiz: CmsQuiz;
	onSubmit: (answers: Record<number, number>, submissionId: string) => Promise<QuizResult>;
	onClose: () => void;
}

export default function Quiz({ quiz, onSubmit, onClose }: Readonly<QuizProps>) {
	const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
	const [answers, setAnswers] = useState<Record<number, number>>({});
	const [showResults, setShowResults] = useState(false);
	const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
	const timeLimitSeconds = quiz.timeLimit ? quiz.timeLimit * 60 : null;
	const [timeRemaining, setTimeRemaining] = useState(timeLimitSeconds);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState(false);
	const submissionId = useRef<string | null>(null);
	const expirySubmitAttempted = useRef(false);

	const currentQuestion = quiz.questions[currentQuestionIndex];
	const totalQuestions = quiz.questions.length;
	const progress = ((currentQuestionIndex + 1) / totalQuestions) * 100;

	const handleAnswerChange = (questionId: number, answer: number) => {
		setAnswers((prev) => ({
			...prev,
			[questionId]: answer,
		}));
	};

	const handleNext = () => {
		if (currentQuestionIndex < totalQuestions - 1) {
			setCurrentQuestionIndex((prev) => prev + 1);
		}
	};

	const handlePrevious = () => {
		if (currentQuestionIndex > 0) {
			setCurrentQuestionIndex((prev) => prev - 1);
		}
	};

	// Counts down against a fixed deadline, so a throttled background tab can't stretch the time.
	// A retake flips `timerRunning` back on, which starts a fresh countdown.
	const timerRunning = timeRemaining !== null && timeRemaining > 0 && !showResults;
	useEffect(() => {
		if (!timeLimitSeconds || !timerRunning) return;
		const deadline = Date.now() + timeLimitSeconds * 1000;
		const timer = setInterval(() => {
			const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
			setTimeRemaining(seconds);
			if (seconds === 0) clearInterval(timer);
		}, 1000);
		return () => clearInterval(timer);
	}, [timeLimitSeconds, timerRunning]);

	const handleSubmitQuiz = useCallback(async () => {
		setIsSubmitting(true);
		setSubmitError(false);
		submissionId.current ??= crypto.randomUUID();
		try {
			const result = await onSubmit(answers, submissionId.current);
			setQuizResult(result);
			setShowResults(true);
		} catch {
			setSubmitError(true);
		} finally {
			setIsSubmitting(false);
		}
	}, [answers, onSubmit]);

	const handleRetakeQuiz = () => {
		setCurrentQuestionIndex(0);
		setAnswers({});
		submissionId.current = null;
		expirySubmitAttempted.current = false;
		setSubmitError(false);
		setShowResults(false);
		setQuizResult(null);
		setTimeRemaining(timeLimitSeconds);
	};

	const formatTime = (seconds: number) => {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${mins}:${secs.toString().padStart(2, "0")}`;
	};

	const isAnswered = (questionId: number) => {
		return answers[questionId] !== undefined;
	};

	const allQuestionsAnswered = quiz.questions.every((q) => isAnswered(q.id));
	const timeUp = timeRemaining === 0;
	const timeExpiring = timeRemaining !== null && timeRemaining <= 10;

	// When the time runs out a finished quiz is sent as it stands. The server only scores a
	// complete answer sheet, so an unfinished one can't be sent and the learner starts over.
	useEffect(() => {
		if (!timeUp || !allQuestionsAnswered || showResults || isSubmitting) return;
		if (expirySubmitAttempted.current) return;
		expirySubmitAttempted.current = true;
		void handleSubmitQuiz();
	}, [timeUp, allQuestionsAnswered, showResults, isSubmitting, handleSubmitQuiz]);

	if (showResults && quizResult) {
		return (
			<QuizResults quiz={quiz} result={quizResult} onRetake={handleRetakeQuiz} onClose={onClose} />
		);
	}

	return (
		<Card className={QUIZ_CARD}>
			<CardHeader className="gap-3">
				<div className="flex items-start justify-between gap-3">
					<div className="min-w-0">
						<CardTitle className="flex items-start gap-2">
							<Target className="mt-0.5 h-5 w-5 shrink-0" />
							<span>{quiz.title}</span>
						</CardTitle>
						{quiz.description && (
							<CardDescription className="mt-1">{quiz.description}</CardDescription>
						)}
					</div>
					<Button
						variant="ghost"
						size="sm"
						aria-label="Quizi kapat"
						onClick={onClose}
						className="-mt-1 -mr-2 shrink-0"
					>
						<X className="h-4 w-4" />
					</Button>
				</div>
				<div className="flex items-center justify-between gap-3">
					{timeRemaining !== null ? (
						<div
							role="timer"
							aria-label="Kalan süre"
							className={`flex items-center gap-2 text-sm tabular-nums ${timeExpiring ? "text-destructive font-medium" : "text-muted-foreground"}`}
						>
							<Clock className="h-4 w-4" />
							<span>{formatTime(timeRemaining)}</span>
						</div>
					) : (
						<span />
					)}
					<Badge variant="outline">
						{currentQuestionIndex + 1} / {totalQuestions}
					</Badge>
				</div>
				<Progress value={progress} className="h-2" />
			</CardHeader>

			<CardContent className="space-y-6">
				{/* Current Question; the key replays the entrance for each one. */}
				<div key={currentQuestion.id} className="animate-rise space-y-4">
					<div className="flex items-start gap-3">
						<Badge className="mt-0.5 shrink-0">{currentQuestionIndex + 1}</Badge>
						<h3 className="text-foreground min-w-0 flex-1 text-base leading-snug font-medium sm:text-lg">
							{extractTextFromBlocks(currentQuestion.text)}
						</h3>
					</div>
					<QuestionImages blocks={currentQuestion.text} className="max-w-xl" />

					{/* Multiple choice and true/false share one layout; the whole row is the tap target. */}
					{(currentQuestion.type === "multipleChoice" || currentQuestion.type === "trueFalse") &&
						currentQuestion.options && (
							<RadioGroup
								value={answers[currentQuestion.id]?.toString() || ""}
								onValueChange={(value) => handleAnswerChange(currentQuestion.id, Number(value))}
								disabled={timeUp || isSubmitting}
								className="gap-3"
							>
								{currentQuestion.options
									.slice()
									.sort((a, b) => (a.order || 0) - (b.order || 0))
									.map((option) => (
										<Label
											key={option.id}
											htmlFor={`option-${option.id}`}
											className="hover:bg-secondary border-border has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/10 min-h-12 cursor-pointer gap-3 rounded-xl border p-3.5 leading-snug transition-colors has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60"
										>
											<RadioGroupItem
												value={String(option.id)}
												id={`option-${option.id}`}
												className="pick-pop shrink-0"
											/>
											<span className="min-w-0 flex-1">{option.text}</span>
										</Label>
									))}
							</RadioGroup>
						)}

					<div className="text-muted-foreground flex items-center gap-2 text-sm">
						<span>Puan: 1</span>
						{isAnswered(currentQuestion.id) && (
							<Badge variant="secondary" className="text-xs">
								<CheckCircle className="mr-1 h-3 w-3" />
								Cevaplanmış
							</Badge>
						)}
					</div>
				</div>

				<Separator />

				{submitError && <p role="alert">Quiz kaydedilemedi. Tekrar deneyin.</p>}
				{/* Navigation */}
				<div className="space-y-3">
					{timeUp && !allQuestionsAnswered && (
						<div
							role="alert"
							className="bg-destructive/10 flex flex-col gap-3 rounded-xl p-3.5 sm:flex-row sm:items-center sm:justify-between"
						>
							<div className="text-destructive flex items-start gap-2 text-sm">
								<Clock className="mt-0.5 h-4 w-4 shrink-0" />
								<span>Süre doldu. Tüm sorular cevaplanmadığı için quiz gönderilemedi.</span>
							</div>
							<Button onClick={handleRetakeQuiz} className="flex shrink-0 items-center gap-2">
								<RotateCcw className="h-4 w-4" />
								<span>Tekrar Dene</span>
							</Button>
						</div>
					)}
					{!timeUp && !allQuestionsAnswered && (
						<div className="text-electric flex items-center justify-center gap-2 text-sm sm:justify-end">
							<AlertCircle className="h-4 w-4 shrink-0" />
							<span>Göndermek için tüm soruları cevaplayın</span>
						</div>
					)}
					<div className="flex items-center justify-between gap-3">
						<Button
							variant="outline"
							onClick={handlePrevious}
							disabled={currentQuestionIndex === 0}
							className="flex items-center gap-2 bg-transparent"
						>
							<ArrowLeft className="h-4 w-4" />
							<span>Önceki</span>
						</Button>

						{currentQuestionIndex === totalQuestions - 1 ? (
							<Button
								onClick={handleSubmitQuiz}
								disabled={!allQuestionsAnswered || isSubmitting}
								className="flex items-center gap-2"
							>
								{isSubmitting ? (
									<>
										<div className="h-4 w-4 animate-spin rounded-full border-b-2 border-white" />
										<span>Gönderiliyor...</span>
									</>
								) : (
									<>
										<Trophy className="h-4 w-4" />
										<span>Quizi Gönder</span>
									</>
								)}
							</Button>
						) : (
							<Button onClick={handleNext} className="flex items-center gap-2">
								<span>Sonraki</span>
								<ArrowRight className="h-4 w-4" />
							</Button>
						)}
					</div>
				</div>
			</CardContent>
		</Card>
	);
}
