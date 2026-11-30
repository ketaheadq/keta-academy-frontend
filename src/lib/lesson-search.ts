import { fetchStrapiData } from "@/lib/strapi";
import { courseGradeNumbers } from "@/lib/subject-style";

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

	const params = new URLSearchParams();
	params.set("filters[$or][0][lesson][title][$containsi]", text);
	const slug = toSlug(text);
	if (slug) params.set("filters[$or][1][lesson][slug][$containsi]", slug);
	params.set("populate[lesson][fields][0]", "title");
	params.set("populate[lesson][fields][1]", "slug");
	params.set("populate[course][fields][0]", "title");
	params.set("populate[course][fields][1]", "slug");
	params.set("populate[course][populate][grades][fields][0]", "title");
	params.set("populate[course][populate][subject][fields][0]", "title");
	params.set("populate[course][populate][subject][fields][1]", "slug");
	params.set("pagination[pageSize]", String(LESSON_HIT_LIMIT));

	const response = await fetchStrapiData<{ data: CourseLessonRow[] }>(
		`course-lessons?${params.toString()}`,
		{ revalidate: 300 },
	);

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
