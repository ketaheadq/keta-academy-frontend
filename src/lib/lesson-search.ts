import "server-only";
import { courseGradeNumbers } from "@/lib/subject-style";
import { containsPattern, db } from "@/server/db";

/** One lesson that matched a search, with the course it is taught in. */
export type LessonHit = {
	key: string;
	lessonTitle: string;
	lessonSlug: string;
	courseTitle: string;
	courseSlug: string;
	subject: { title: string; slug: string } | null;
	grades: number[];
};

type CourseLessonRow = {
	id: number;
	lesson: { title: string; slug: string } | null;
	course: {
		title: string;
		slug: string;
		grades?: { title: string }[];
		subject?: { title: string; slug: string } | null;
	} | null;
};

const TURKISH_ASCII: Record<string, string> = {
	ç: "c",
	ğ: "g",
	ı: "i",
	i̇: "i",
	ö: "o",
	ş: "s",
	ü: "u",
};

/** "Üçgende Açılar" → "ucgende-acilar", the way lesson slugs are written. */
function toSlug(text: string) {
	return text
		.toLocaleLowerCase("tr")
		.replace(/i̇|[çğıöşü]/g, (char) => TURKISH_ASCII[char] ?? char)
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, ""); // the step above leaves at most one "-" at each end
}

export const LESSON_HIT_LIMIT = 60;

/**
 * Lessons whose title (or slug, so "ucgen" also finds "Üçgen") contains the query,
 * across every course. Searches the course-lesson links so each hit carries its
 * course, grade and subject, and the same topic in two grades shows up twice.
 */
export async function searchLessons(query: string): Promise<LessonHit[]> {
	const text = query.trim();
	if (text.length < 2) return [];

	const slug = toSlug(text);
	const sql = db();
	const titlePattern = containsPattern(text);
	const slugPattern = containsPattern(slug);
	const slugFilter = slug ? sql`or l.slug ilike ${slugPattern}` : sql``;
	const rows = await sql`
		select cl.id, l.title as lesson_title, l.slug as lesson_slug, c.title as course_title, c.slug as course_slug,
			s.title as subject_title, s.slug as subject_slug,
			coalesce((select json_agg(json_build_object('title', g.title)) from courses_grades j join grades g on g.id = j.target_id
				where j.source_id = c.id), '[]') as grades
		from course_lessons cl
		join lessons l on l.id = cl.lesson_id and l.published_at is not null
		join courses c on c.id = cl.course_id and c.published_at is not null
		left join subjects s on s.id = c.subject_id
		where l.title ilike ${titlePattern} ${slugFilter}
		limit ${LESSON_HIT_LIMIT}`;
	const response = {
		data: rows.map((r) => ({
			id: r.id,
			lesson: { title: r.lesson_title, slug: r.lesson_slug },
			course: {
				title: r.course_title,
				slug: r.course_slug,
				grades: r.grades,
				subject: r.subject_slug ? { title: r.subject_title, slug: r.subject_slug } : null,
			},
		})) as CourseLessonRow[],
	};

	const hits = new Map<string, LessonHit>();
	for (const row of response.data ?? []) {
		// A draft course is not populated: its lessons are not reachable on the site yet.
		if (!row.lesson?.slug || !row.course?.slug) continue;
		const key = `${row.course.slug}/${row.lesson.slug}`;
		if (hits.has(key)) continue;
		hits.set(key, {
			key,
			lessonTitle: row.lesson.title,
			lessonSlug: row.lesson.slug,
			courseTitle: row.course.title,
			courseSlug: row.course.slug,
			subject: row.course.subject ?? null,
			grades: courseGradeNumbers({ title: row.course.title, grades: row.course.grades }),
		});
	}
	return [...hits.values()].sort(
		(a, b) =>
			(a.grades[0] ?? 99) - (b.grades[0] ?? 99) || a.lessonTitle.localeCompare(b.lessonTitle, "tr"),
	);
}
