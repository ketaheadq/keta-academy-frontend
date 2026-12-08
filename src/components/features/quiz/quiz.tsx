"use client";

import {
	AlertCircle,
	ArrowLeft,
	ArrowRight,
	CheckCircle,
	Clock,
	RotateCcw,
	Target,
	Trophy,
	X,
	XCircle,
} from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import type { QuizResult, StrapiBlock, StrapiQuiz } from "@/lib/strapi";
import { extractTextFromBlocks } from "@/lib/utils";

type ImageBlock = Extract<StrapiBlock, { type: "image" }>;

/** Figures attached to a question as image blocks (e.g. a diagram the question refers to). */
function QuestionImages({
	blocks,
	className = "",
}: Readonly<{ blocks: StrapiBlock[]; className?: string }>) {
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

interface QuizProps {
	quiz: StrapiQuiz;
	onSubmit: (answers: Record<number, number>, submissionId: string) => Promise<QuizResult>;
	onClose: () => void;
}

export default function Quiz({ quiz, onSubmit, onClose }: Readonly<QuizProps>) {
	const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
	const [answers, setAnswers] = useState<Record<number, number>>({});
	const [showResults, setShowResults] = useState(false);
	const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
	const [timeRemaining, setTimeRemaining] = useState(quiz.timeLimit ? quiz.timeLimit * 60 : null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState(false);
	const submissionId = useRef<string | null>(null);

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

	const handleSubmitQuiz = async () => {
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
	};

	const handleRetakeQuiz = () => {
		setCurrentQuestionIndex(0);
		setAnswers({});
		submissionId.current = null;
		setShowResults(false);
		setQuizResult(null);
		setTimeRemaining(quiz.timeLimit ? quiz.timeLimit * 60 : null);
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

	if (showResults && quizResult) {
		return (
			<Card className="mx-auto w-full max-w-4xl">
				<CardHeader className="relative text-center">
					<Button
						variant="ghost"
						size="sm"
						aria-label="Quizi kapat"
						onClick={onClose}
						className="absolute top-0 right-4"
					>
						<X className="h-4 w-4" />
					</Button>
					<div className="mb-4 flex justify-center">
						{quizResult.passed ? (
							<div className="bg-primary/10 rounded-full p-3">
								<Trophy className="text-primary h-8 w-8" />
							</div>
						) : (
							<div className="bg-destructive/10 rounded-full p-3">
								<XCircle className="text-destructive h-8 w-8" />
							</div>
						)}
					</div>
					<CardTitle className="text-2xl">
						{quizResult.passed ? "Harika iş çıkardın." : "Bir kez daha dene."}
					</CardTitle>
					<CardDescription>
						{quizResult.passed
							? "Quizi başarıyla tamamladınız!"
							: `Geçmek için %${quiz.passingScore || 70} gerekli. Puanınız %${quizResult.percentage.toFixed(1)}`}
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-6">
					{/* Score Summary */}
					<div className="grid grid-cols-2 gap-4 md:grid-cols-4">
						<div className="bg-primary/10 rounded-lg p-4 text-center">
							<div className="text-primary text-2xl font-bold">
								{quizResult.percentage.toFixed(1)}%
							</div>
							<div className="text-muted-foreground text-sm">Final Puan</div>
						</div>
						<div className="bg-primary/10 rounded-lg p-4 text-center">
							<div className="text-primary text-2xl font-bold">{quizResult.correctAnswers}</div>
							<div className="text-muted-foreground text-sm">Doğru</div>
						</div>
						<div className="bg-destructive/10 rounded-lg p-4 text-center">
							<div className="text-destructive text-2xl font-bold">
								{quizResult.totalQuestions - quizResult.correctAnswers}
							</div>
							<div className="text-muted-foreground text-sm">Yanlış</div>
						</div>
						<div className="bg-primary/10 rounded-lg p-4 text-center">
							<div className="text-primary text-2xl font-bold">
								{quizResult.earnedPoints}/{quizResult.totalPoints}
							</div>
							<div className="text-muted-foreground text-sm">Puan</div>
						</div>
					</div>

					{/* Question Review */}
					<div className="space-y-4">
						<h3 className="text-lg font-semibold">Soru İncelemesi</h3>
						{quiz.questions.map((question, index) => {
							const attempt = quizResult.attempts.find((a) => a.questionId === question.id);
							const questionText = extractTextFromBlocks(question.text);
							const explanationText = extractTextFromBlocks(attempt?.explanation ?? []);

							return (
								<Card
									key={question.id}
									className={`border-l-4 ${attempt?.isCorrect ? "border-l-[#8fbd46]" : "border-l-destructive"}`}
								>
									<CardContent className="p-4">
										<div className="flex items-start space-x-3">
											<div className="mt-1 shrink-0">
												{attempt?.isCorrect ? (
													<CheckCircle className="text-primary h-5 w-5" />
												) : (
													<XCircle className="text-destructive h-5 w-5" />
												)}
											</div>
											<div className="flex-1">
												<p className="text-foreground mb-2 font-medium">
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
												</div>
											</div>
										</div>
									</CardContent>
								</Card>
							);
						})}
					</div>

					{/* Action Buttons */}
					<div className="flex justify-center space-x-4">
						{
							<Button onClick={handleRetakeQuiz} className="flex items-center space-x-2">
								<RotateCcw className="h-4 w-4" />
								<span>Tekrar Dene</span>
							</Button>
						}
						<Button variant="outline" onClick={onClose}>
							Quizi Kapat
						</Button>
					</div>
				</CardContent>
			</Card>
		);
	}

	return (
		<Card className="mx-auto w-full max-w-4xl">
			<CardHeader>
				<div className="flex items-center justify-between">
					<div>
						<CardTitle className="flex items-center space-x-2">
							<Target className="h-5 w-5" />
							<span>{quiz.title}</span>
						</CardTitle>
						<CardDescription>{quiz.description}</CardDescription>
					</div>
					<div className="flex items-center gap-3">
						{timeRemaining && (
							<div className="text-muted-foreground flex items-center space-x-2 text-sm">
								<Clock className="h-4 w-4" />
								<span>{formatTime(timeRemaining)}</span>
							</div>
						)}
						<Badge variant="outline">
							{currentQuestionIndex + 1} / {totalQuestions}
						</Badge>
						<Button variant="ghost" size="sm" aria-label="Quizi kapat" onClick={onClose}>
							<X className="h-4 w-4" />
						</Button>
					</div>
				</div>
				<Progress value={progress} className="h-2" />
			</CardHeader>

			<CardContent className="space-y-6">
				{/* Current Question */}
				<div className="space-y-4">
					<div className="flex items-start space-x-3">
						<Badge className="mt-1">{currentQuestionIndex + 1}</Badge>
						<div className="flex-1">
							<h3 className="text-foreground mb-4 text-lg font-medium">
								{extractTextFromBlocks(currentQuestion.text)}
							</h3>
							<QuestionImages blocks={currentQuestion.text} className="mb-4 max-w-xl" />

							{/* Multiple Choice */}
							{currentQuestion.type === "multipleChoice" && currentQuestion.options && (
								<RadioGroup
									value={answers[currentQuestion.id]?.toString() || ""}
									onValueChange={(value) => handleAnswerChange(currentQuestion.id, Number(value))}
								>
									<div className="space-y-3">
										{currentQuestion.options
											.toSorted((a, b) => (a.order || 0) - (b.order || 0))
											.map((option) => (
												<div
													key={option.id}
													className="hover:bg-secondary border-border flex items-center gap-3 rounded-xl border p-3 transition-colors"
												>
													<RadioGroupItem value={String(option.id)} id={`option-${option.id}`} />
													<Label htmlFor={`option-${option.id}`} className="flex-1 cursor-pointer">
														{option.text}
													</Label>
												</div>
											))}
									</div>
								</RadioGroup>
							)}

							{/* True/False */}
							{currentQuestion.type === "trueFalse" && currentQuestion.options && (
								<RadioGroup
									value={answers[currentQuestion.id]?.toString() || ""}
									onValueChange={(value) => handleAnswerChange(currentQuestion.id, Number(value))}
								>
									<div className="space-y-3">
										{currentQuestion.options
											.toSorted((a, b) => (a.order || 0) - (b.order || 0))
											.map((option) => (
												<div
													key={option.id}
													className="hover:bg-secondary border-border flex items-center gap-3 rounded-xl border p-3 transition-colors"
												>
													<RadioGroupItem value={String(option.id)} id={`option-${option.id}`} />
													<Label htmlFor={`option-${option.id}`} className="cursor-pointer">
														{option.text}
													</Label>
												</div>
											))}
									</div>
								</RadioGroup>
							)}

							<div className="text-muted-foreground mt-4 flex items-center space-x-2 text-sm">
								<span>Puan: 1</span>
								{isAnswered(currentQuestion.id) && (
									<Badge variant="secondary" className="text-xs">
										<CheckCircle className="mr-1 h-3 w-3" />
										Cevaplanmış
									</Badge>
								)}
							</div>
						</div>
					</div>
				</div>

				<Separator />

				{submitError && <p role="alert">Quiz kaydedilemedi. Tekrar deneyin.</p>}
				{/* Navigation */}
				<div className="flex items-center justify-between">
					<Button
						variant="outline"
						onClick={handlePrevious}
						disabled={currentQuestionIndex === 0}
						className="flex items-center space-x-2 bg-transparent"
					>
						<ArrowLeft className="h-4 w-4" />
						<span>Önceki</span>
					</Button>

					<div className="flex items-center space-x-4">
						{!allQuestionsAnswered && (
							<div className="text-electric flex items-center space-x-2 text-sm">
								<AlertCircle className="h-4 w-4" />
								<span>Göndermek için tüm soruları cevaplayın</span>
							</div>
						)}

						{currentQuestionIndex === totalQuestions - 1 ? (
							<Button
								onClick={handleSubmitQuiz}
								disabled={!allQuestionsAnswered || isSubmitting}
								className="flex items-center space-x-2"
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
							<Button
								onClick={handleNext}
								disabled={currentQuestionIndex === totalQuestions - 1}
								className="flex items-center space-x-2"
							>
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
