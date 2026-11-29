import { ArrowRight } from "lucide-react";
import Link from "next/link";
import CoursesError from "@/components/features/home/courses-error";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import CourseCard from "@/components/shared/cards/course-card";
import CourseGrid from "@/components/shared/grids/course-grid-wrapper";
import { SectionHeader } from "@/components/shared/page-header";
import { getPublishedCourses } from "@/lib/strapi";

export default async function Courses({ preview = false }: Readonly<{ preview?: boolean }>) {
	const courses = await getPublishedCourses(preview ? 3 : undefined).catch(() => null);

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
		<section aria-label="Kurs listesi" className={preview ? "py-12 sm:py-16" : "py-4"}>
			{preview && (
				<Reveal>
					<SectionHeader
						eyebrow="02 / Ders arşivi"
						title="Merak ettiğin yere başla."
						description="Konu anlatımlarını izle, quizlerle pekiştir ve kendi öğrenme ritmini oluştur."
						action={
							<Link
								href="/kurslar"
								className="group border-primary inline-flex items-center gap-2 border-b pb-1 text-sm font-semibold"
							>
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
			{courses === null ? (
				<CoursesError />
			) : courses.length === 0 ? (
				<p className="text-muted-foreground rounded-xl border p-5">Henüz yayımlanmış ders yok.</p>
			) : (
				<RevealGroup className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
