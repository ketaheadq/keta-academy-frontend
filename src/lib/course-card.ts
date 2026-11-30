import type { StrapiCourse } from "@/lib/strapi";

/**
 * Exactly what a course card, and the grid filters around it, read.
 *
 * Course lists cross into client components, and everything passed there is
 * serialized into the page. A full Strapi course carries every lesson it
 * contains and every generated image format: on /kurslar that was ~130 KB of
 * inline payload the browser had to parse before it could paint, for a card
 * that only needs a lesson count and one image URL.
 */
export type CourseCardData = {
	id: number;
	documentId: string;
	title: string;
	description: string;
	duration: number | null;
	slug: string;
	isPopular: boolean | null;
	cover: string | null;
	iconName: string | null;
	grades: { title: string }[];
	subject: { title: string; slug: string } | null;
	lessonCount: number;
};

export function toCourseCardData(course: StrapiCourse): CourseCardData {
	return {
		id: course.id,
		documentId: course.documentId,
		title: course.title,
		description: course.description,
		duration: course.duration ?? null,
		slug: course.slug,
		isPopular: course.isPopular ?? null,
		cover: course.thumbnail?.url || course.image?.url || null,
		iconName: course.icon?.name ?? null,
		grades: (course.grades ?? []).map((grade) => ({ title: grade.title })),
		subject: course.subject ? { title: course.subject.title, slug: course.subject.slug } : null,
		lessonCount: course.course_lessons?.length ?? 0,
	};
}
