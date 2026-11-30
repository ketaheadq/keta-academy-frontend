"use client";

import { BookOpen, CheckCircle, Clock, Play } from "lucide-react";
import Link from "next/link";
import { MeterBar } from "@/components/motion/meter-bar";
import { useCourseProgress } from "@/components/shared/course-progress-provider";
import { buttonVariants } from "@/components/ui/button";
import type { CourseCardData } from "@/lib/course-card";
import { courseGradeNumbers, schoolLevel, subjectColor } from "@/lib/subject-style";
import { useJWT } from "@/stores/auth-store";

interface CourseCardProps {
	course: CourseCardData;
	title?: React.ReactNode;
	/** Position in its grid; kept for callers, the cover is drawn, not loaded. */
	index?: number;
}

/**
 * Course card with a cover drawn from the course's subject and grade, so every card in a
 * grid looks consistent and the subject is readable at a glance, with or without an upload.
 */
export default function CourseCard({ course, title }: Readonly<CourseCardProps>) {
	const jwt = useJWT();
	const progressByCourse = useCourseProgress();
	const progress = progressByCourse?.get(course.id) ?? 0;
	const isComplete = progress === 100;
	const buttonText = isComplete
		? "Bitti"
		: progress > 0
			? "Devam et"
			: jwt && !progressByCourse
				? "Kursu aç"
				: "Kursa başla";

	const color = subjectColor(course.subject);
	const grades = courseGradeNumbers(course);
	const grade = grades[0] ?? null;
	const gradeLabel =
		grades.length > 1 ? `${grades[0]}–${grades[grades.length - 1]}. sınıf` : grade ? "Sınıf" : null;
	const coverMark = grade ?? course.subject?.title.charAt(0) ?? course.title.charAt(0);

	return (
		<article className="group bg-card text-card-foreground flex h-full flex-col overflow-hidden rounded-[1.375rem] border shadow-[var(--shadow-float)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1">
			<div
				className="relative flex h-44 flex-col justify-between overflow-hidden p-5 text-white"
				style={{ backgroundColor: color }}
			>
				<span
					aria-hidden="true"
					className="font-display pointer-events-none absolute -right-3 -bottom-14 text-[13rem] leading-none font-extrabold opacity-[0.14] transition-transform duration-500 group-hover:-translate-y-1"
				>
					{coverMark}
				</span>
				<div className="relative flex items-center justify-between gap-2">
					{course.subject ? (
						<span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
							{course.subject.title}
						</span>
					) : (
						<span />
					)}
					{course.isPopular ? (
						<span className="bg-accent text-accent-foreground rounded-full px-3 py-1 text-xs font-semibold">
							Popüler
						</span>
					) : null}
				</div>
				<div className="relative flex items-baseline gap-2">
					<span className="font-display text-5xl leading-none font-extrabold">{coverMark}</span>
					{gradeLabel ? (
						<span className="text-sm font-semibold">
							{gradeLabel}
							{grade ? ` · ${schoolLevel(grade)}` : ""}
						</span>
					) : null}
				</div>
			</div>

			<div className="flex grow flex-col gap-3 p-5">
				<h3 className="font-display text-lg leading-snug font-bold tracking-[-0.02em]">
					{title || course.title}
				</h3>
				{course.description ? (
					<p className="text-muted-foreground line-clamp-2 text-sm leading-relaxed">
						{course.description}
					</p>
				) : null}
				<div className="text-muted-foreground flex items-center gap-4 text-sm">
					<span className="flex items-center gap-1.5">
						<BookOpen className="size-4" aria-hidden="true" />
						{course.lessonCount} ders
					</span>
					<span className="flex items-center gap-1.5">
						<Clock className="size-4" aria-hidden="true" />
						{course.duration ? `${course.duration} dk` : "Kendi hızında"}
					</span>
				</div>
				{progress > 0 && (
					<div>
						<div className="mb-2 flex justify-between text-xs font-semibold">
							<span>{isComplete ? "Tamamlandı" : "Devam ediyorsun"}</span>
							<span>%{progress}</span>
						</div>
						<MeterBar value={progress} className="bg-primary" />
					</div>
				)}
				<Link
					href={`/kurslar/${course.slug}`}
					aria-label={`${buttonText}: ${course.title}`}
					className={buttonVariants({
						className: "mt-auto w-full rounded-xl",
						variant: isComplete ? "secondary" : "default",
					})}
				>
					{isComplete ? <CheckCircle /> : <Play />}
					{buttonText}
				</Link>
			</div>
		</article>
	);
}
