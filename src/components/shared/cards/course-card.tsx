"use client";

import { BookOpen, CheckCircle, Clock, Play } from "lucide-react";
import Image from "next/image";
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
	/**
	 * Position in its grid. The first row is above the fold, so its thumbnails load
	 * eagerly, and the first one is usually the page's LCP element.
	 */
	index?: number;
}

function buttonLabel(progress: number, signedInAwaitingProgress: boolean): string {
	if (progress === 100) return "Bitti";
	if (progress > 0) return "Devam et";
	if (signedInAwaitingProgress) return "Dersleri aç";
	return "Derslere başla";
}

/** "7–8. sınıf" for a course spanning grades, "Sınıf" for a single grade, null for none. */
function gradeRangeLabel(grades: number[]): string | null {
	if (grades.length > 1) return `${grades[0]}–${grades.at(-1)}. sınıf`;
	if (grades.length === 1) return "Sınıf";
	return null;
}

function levelSuffix(grade: number | null): string {
	return grade ? ` · ${schoolLevel(grade)}` : "";
}

interface CoverProps {
	course: CourseCardData;
	color: string;
	grade: number | null;
	gradeLabel: string | null;
	isRange: boolean;
	index?: number;
}

function SubjectBadge({
	title,
	className,
	color,
}: Readonly<{ title?: string; className: string; color?: string }>) {
	if (!title) return <span />;
	return (
		<span className={className} style={color ? { backgroundColor: color } : undefined}>
			{title}
		</span>
	);
}

function PopularBadge({ show, className }: Readonly<{ show?: boolean | null; className: string }>) {
	if (!show) return null;
	return <span className={className}>Popüler</span>;
}

function ImageCover({
	src,
	course,
	color,
	grade,
	gradeLabel,
	isRange,
	index,
}: Readonly<CoverProps & { src: string }>) {
	return (
		<div className="bg-secondary relative aspect-[16/9] w-full overflow-hidden">
			<Image
				src={src}
				// Named, not left empty: the cover is what image search shows for the course.
				alt={`${course.title} konu anlatımı`}
				fill
				sizes="(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 100vw"
				loading={index !== undefined && index < 3 ? "eager" : "lazy"}
				fetchPriority={index === 0 ? "high" : "auto"}
				className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
			/>
			<div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
				<SubjectBadge
					title={course.subject?.title}
					color={color}
					className="rounded-full px-3 py-1 text-xs font-semibold text-white shadow-sm"
				/>
				<PopularBadge
					show={course.isPopular}
					className="bg-accent text-accent-foreground rounded-full px-3 py-1 text-xs font-semibold shadow-sm"
				/>
			</div>
			{gradeLabel ? (
				<span className="bg-card/95 text-card-foreground absolute bottom-3 left-3 rounded-full px-3 py-1 text-xs font-bold shadow-sm">
					{isRange ? gradeLabel : `${grade}. sınıf`}
					{levelSuffix(grade)}
				</span>
			) : null}
		</div>
	);
}

function DrawnCover({ course, color, grade, gradeLabel }: Readonly<CoverProps>) {
	const coverMark = grade ?? course.subject?.title.charAt(0) ?? course.title.charAt(0);
	return (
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
				<SubjectBadge
					title={course.subject?.title}
					className="rounded-full bg-black/20 px-3 py-1 text-xs font-semibold"
				/>
				<PopularBadge
					show={course.isPopular}
					className="bg-accent text-accent-foreground rounded-full px-3 py-1 text-xs font-semibold"
				/>
			</div>
			<div className="relative flex items-baseline gap-2">
				<span className="font-display text-5xl leading-none font-extrabold">{coverMark}</span>
				{gradeLabel ? (
					<span className="text-sm font-semibold">
						{gradeLabel}
						{levelSuffix(grade)}
					</span>
				) : null}
			</div>
		</div>
	);
}

/**
 * Course card. Shows the course's uploaded thumbnail with subject and grade badges on it;
 * a course without a thumbnail gets a cover drawn in its subject's color with its grade.
 */
export default function CourseCard({ course, title, index }: Readonly<CourseCardProps>) {
	const jwt = useJWT();
	const progressByCourse = useCourseProgress();
	const progress = progressByCourse?.get(course.id) ?? 0;
	const isComplete = progress === 100;
	const buttonText = buttonLabel(progress, Boolean(jwt) && !progressByCourse);

	const grades = courseGradeNumbers(course);
	const coverProps: CoverProps = {
		course,
		color: subjectColor(course.subject),
		grade: grades[0] ?? null,
		gradeLabel: gradeRangeLabel(grades),
		isRange: grades.length > 1,
		index,
	};

	return (
		<article className="group bg-card text-card-foreground flex h-full flex-col overflow-hidden rounded-[1.375rem] border shadow-[var(--shadow-float)] transition-[translate,box-shadow] duration-300 hover:-translate-y-1">
			{course.cover ? (
				<ImageCover {...coverProps} src={course.cover} />
			) : (
				<DrawnCover {...coverProps} />
			)}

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
						<MeterBar value={progress} className="bg-electric" />
					</div>
				)}
				<Link
					href={`/dersler/${course.slug}`}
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
