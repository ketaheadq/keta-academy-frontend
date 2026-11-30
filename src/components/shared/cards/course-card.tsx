"use client";

import { ArrowUpRight, BookOpen, CheckCircle, Clock, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { MeterBar } from "@/components/motion/meter-bar";
import { useCourseProgress } from "@/components/shared/course-progress-provider";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { CourseCardData } from "@/lib/course-card";
import { getCourseIcon } from "@/lib/icons";
import { useJWT } from "@/stores/auth-store";

interface CourseCardProps {
	course: CourseCardData;
	title?: React.ReactNode;
	/**
	 * Position in its grid. The first row is above the fold, so it loads eagerly,
	 * and the first image is usually the page's LCP element.
	 */
	index?: number;
}

export default function CourseCard({ course, title, index }: Readonly<CourseCardProps>) {
	const jwt = useJWT();
	const progressByCourse = useCourseProgress();
	const progress = progressByCourse?.get(course.id) ?? 0;
	const isComplete = progress === 100;
	const CourseIcon = getCourseIcon(course.iconName ?? "");
	const buttonText = isComplete
		? "Bitti"
		: progress > 0
			? "Devam et"
			: jwt && !progressByCourse
				? "Kursu aç"
				: "Kursa başla";

	return (
		<Card className="group h-full gap-0 overflow-hidden pt-0">
			<div className="bg-secondary relative aspect-[16/9] w-full overflow-hidden">
				{course.cover ? (
					<Image
						src={course.cover}
						alt={course.title}
						fill
						sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
						loading={index !== undefined && index < 3 ? "eager" : "lazy"}
						fetchPriority={index === 0 ? "high" : "auto"}
						className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
					/>
				) : (
					<div className="bg-primary/10 flex h-full items-center justify-center p-6">
						<CourseIcon
							className="text-primary size-12 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6"
							aria-hidden="true"
						/>
					</div>
				)}
				<div className="absolute top-3 left-3 flex gap-1.5">
					{course.grades?.length ? (
						<Badge>{course.grades.map((grade) => grade.title).join(", ")}</Badge>
					) : null}
				</div>
				<span className="absolute right-3 bottom-3 flex size-9 items-center justify-center rounded-full bg-[#c9f66f] text-[#171a15] shadow-lg transition-transform group-hover:scale-110">
					<ArrowUpRight
						className="size-4 transition-transform group-hover:rotate-45"
						aria-hidden="true"
					/>
				</span>
			</div>
			<CardHeader>
				<CardTitle className="text-xl leading-snug tracking-[-0.035em]">
					{title || course.title}
				</CardTitle>
				<CardDescription className="line-clamp-2 leading-relaxed">
					{course.description}
				</CardDescription>
			</CardHeader>
			<CardContent className="mt-auto">
				<div className="text-muted-foreground mb-5 flex items-center gap-4 font-mono text-[0.65rem]">
					<span className="flex items-center gap-1.5">
						<Clock className="size-3.5" />
						{course.duration ? `${course.duration} dk` : "Kendi hızında"}
					</span>
					<span className="flex items-center gap-1.5">
						<BookOpen className="size-3.5" />
						{course.lessonCount} ders
					</span>
				</div>
				{progress > 0 && (
					<div className="mb-5">
						<div className="text-muted-foreground mb-2 flex justify-between font-mono text-[0.65rem]">
							<span>İlerleme</span>
							<span>%{progress}</span>
						</div>
						<MeterBar value={progress} className="bg-electric" />
					</div>
				)}
				<Link
					href={`/kurslar/${course.slug}`}
					aria-label={`${buttonText}: ${course.title}`}
					className={buttonVariants({
						className: "w-full",
						variant: isComplete ? "secondary" : "default",
					})}
				>
					{isComplete ? <CheckCircle /> : <Play />}
					{buttonText}
				</Link>
			</CardContent>
		</Card>
	);
}
