import type { Metadata } from "next";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import CourseGrid from "@/components/shared/grids/course-grid-wrapper";
import { getCourseIcon } from "@/lib/icons";
import { generateSEOMetadata } from "@/lib/seo";
import { getCoursesBySubject, getGrades, getSubjectBySlug } from "@/lib/strapi";
import Continue from "@/sections/continue-wrapper";
import CourseListing from "@/sections/course-listing-wrapper";

const FRONTEND_URL = process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud";

export async function generateMetadata(
	props: Readonly<{ params: Promise<{ slug: string }> }>,
): Promise<Metadata> {
	const { slug } = await props.params;
	const subject = await getSubjectBySlug(slug);
	if (!subject) return { title: "Konu bulunamadı | KetaLearn" };

	return generateSEOMetadata(subject, {
		url: `${FRONTEND_URL}/konular/${slug}`,
		keywords: ["KetaLearn", subject.title, "ders", "konu anlatımı", "online eğitim"],
	});
}

export default async function CoursePage(props: Readonly<{ params: Promise<{ slug: string }> }>) {
	const params = await props.params;
	const slug = params.slug;

	// Fetch data from Strapi
	const [subject, grades] = await Promise.all([getSubjectBySlug(slug), getGrades()]);
	const courses = subject?.slug ? await getCoursesBySubject(subject?.slug) : undefined;
	if (!courses) {
		return <div>No courses found</div>;
	}

	const IconComponent = subject?.icon?.name ? getCourseIcon(subject.icon?.name) : undefined;

	// Filter courses by the current subject
	const subjectCourses = courses.filter((course) => course.subject?.slug === slug);

	// Extract grade titles as strings
	const gradeTitles = grades.map((grade) => grade.title);

	// Create topics array from subject courses (you might want to fetch this from Strapi)
	const topics = subjectCourses.flatMap((course) => (course.subject ? [course.subject.title] : []));

	return (
		<div className="min-h-screen">
			<BreadcrumbNav breadcrumbs={[{ label: subject?.title || "", href: `/konular/${slug}` }]} />

			<main className="mx-auto px-4 py-8 sm:px-6 lg:px-8">
				{/* Hero Section */}
				<div className="mb-12 text-center">
					<h1 className="text-foreground mb-4 text-4xl font-bold">
						<div className="bg-primary/10 mb-3 inline-flex rounded-full p-3">
							{IconComponent && <IconComponent className="text-primary h-6 w-6" />}
						</div>
						{subject?.title} Öğren
					</h1>
					<p className="text-muted-foreground mx-auto max-w-3xl text-xl">
						{subject?.title} dersinde başarı elde et.
					</p>
				</div>

				<Continue courses={courses} />

				{/* Popular Courses */}
				<CourseListing courses={subjectCourses} title={`Popüler ${subject?.title} Dersleri`} />

				{/* Course Grid Component */}
				<CourseGrid
					courses={subjectCourses}
					grades={gradeTitles}
					topics={topics}
					title={`Tüm ${subject?.title} Dersleri`}
				/>
			</main>
		</div>
	);
}
