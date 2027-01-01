import { ArrowRight } from "lucide-react";
import Link from "next/link";
import CoursesError from "@/components/features/home/courses-error";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import CourseCard from "@/components/shared/cards/course-card";
import CourseGrid from "@/components/shared/grids/course-grid-wrapper";
import { SectionHeader, sectionActionClass } from "@/components/shared/page-header";
import type { CmsCourse } from "@/lib/cms";
import { getPublishedCourses } from "@/lib/content";
import { readOr } from "@/lib/content-cache";
import { toCourseCardData } from "@/lib/course-card";

export default async function Courses({ preview = false }: Readonly<{ preview?: boolean }>) {
	const list = await readOr<CmsCourse[] | null>(getPublishedCourses(preview ? 3 : undefined), null);
	const courses = list?.map(toCourseCardData) ?? null;

	if (!preview && courses?.length) {
		const grades = [
			...new Set(courses.flatMap((course) => course.grades?.map((grade) => grade.title) ?? [])),
		];
		const topics = [
			...new Set(courses.flatMap((course) => (course.subject ? [course.subject.title] : []))),
		];
		return <CourseGrid courses={courses} grades={grades} topics={topics} title={null} />;
	}

	return (
		<section aria-label="Ders listesi" className={preview ? "mt-20 sm:mt-28" : "py-4"}>
			{preview && (
				<Reveal>
					<SectionHeader
						eyebrow="Konu anlatımları"
						title="Merak ettiğin yere başla."
						description="Konu anlatımlarını izle, quizlerle pekiştir ve kendi öğrenme ritmini oluştur."
						action={
							<Link href="/dersler" className={sectionActionClass}>
								Tüm dersler
								<ArrowRight
									className="size-4 transition-transform group-hover:translate-x-1"
									aria-hidden="true"
								/>
							</Link>
						}
					/>
				</Reveal>
			)}
			{courses === null && <CoursesError />}
			{courses?.length === 0 && (
				<p className="text-muted-foreground rounded-xl border p-5">Henüz yayımlanmış ders yok.</p>
			)}
			{courses && courses.length > 0 && (
				<RevealGroup className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
					{/* No index: on the home page these sit below the hero, so their covers load lazily. */}
					{courses.map((course) => (
						<RevealItem key={course.documentId}>
							<CourseCard course={course} />
						</RevealItem>
					))}
				</RevealGroup>
			)}
		</section>
	);
}
