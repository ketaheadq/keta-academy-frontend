import { lessonPath } from "@/lib/catalog";
import "server-only";
import { cache } from "react";
import { courseLessonTopics, listDenemeler, topicCounts } from "@/server/deneme/service";
import type { CmsCourse } from "./cms";
import { getPublishedCourses } from "./content";
import { cachedRead, courseTag, readOr, refreshWithin } from "./content-cache";
import type { DenemeSummary } from "./deneme";
import { getDenemeler } from "./deneme-server";
import {
	compareYazili,
	lessonsForTopic,
	parseYazili,
	sonrakiDegisim,
	trSlug,
	type Yazili,
} from "./yazili";

/** One yazılı page: the exams that prepare for it and the topics they cover. */
export type YaziliGroup = Yazili & {
	denemeler: DenemeSummary[];
	/** Every topic the exams cover, in order of first appearance, without repeats. */
	konular: { ad: string; slug: string }[];
	/** The newest exam's publish date: the page changes when an exam is added. */
	lastModified: string;
};

const key = (y: Omit<Yazili, "ders">) => `${y.sinif}/${y.dersSlug}/${y.donem}/${y.yazili}`;

/** The yazılı that `denemeler` prepare for, by grade, subject, term and exam. */
function groupYazili(denemeler: DenemeSummary[]): YaziliGroup[] {
	const groups = new Map<string, YaziliGroup>();
	for (const deneme of denemeler) {
		const yazili = parseYazili(deneme);
		if (!yazili) continue;
		const group = groups.get(key(yazili)) ?? {
			...yazili,
			denemeler: [],
			konular: [],
			lastModified: deneme.publishedAt,
		};
		group.denemeler.push(deneme);
		for (const konu of deneme.konular) {
			if (!group.konular.some((k) => k.slug === konu.slug)) group.konular.push(konu);
		}
		if (deneme.publishedAt > group.lastModified) group.lastModified = deneme.publishedAt;
		groups.set(key(yazili), group);
	}
	return [...groups.values()].sort(compareYazili);
}

/** Every yazılı that has at least one published exam. */
export const getYaziliCatalog = cache(async (): Promise<YaziliGroup[]> => {
	// The pages that show these also name the school year or the next yazılı.
	await refreshWithin((sonrakiDegisim().getTime() - Date.now()) / 1000);
	return groupYazili(await getDenemeler());
});

export async function findYazili(y: Omit<Yazili, "ders">): Promise<YaziliGroup | null> {
	return (await getYaziliCatalog()).find((group) => key(group) === key(y)) ?? null;
}

/** The yazılı pages of one exam, for its breadcrumb; null when it prepares for none. */
export async function yaziliOfDeneme(
	deneme: Pick<DenemeSummary, "baslik" | "slug" | "sinif" | "ders">,
): Promise<Yazili | null> {
	const yazili = parseYazili(deneme);
	return yazili && (await findYazili(yazili)) ? yazili : null;
}

/** "9. Sınıf" → "9"; undefined when the title is missing or has no number. */
const gradeNumber = (title: string | null | undefined) =>
	title ? /\d+/.exec(title)?.[0] : undefined;

/**
 * The course that teaches a grade's subject ("9. Sınıf Matematik"), to link the yazılı pages to
 * the lessons. Null when there is none or the courses can't be read.
 */
export async function findCourse(sinif: number, dersSlug: string): Promise<CmsCourse | null> {
	const courses = await readOr(getPublishedCourses(), []);
	return (
		courses.find(
			(course) =>
				course.subject?.title &&
				trSlug(course.subject.title) === dersSlug &&
				(course.grades ?? []).some((grade) => gradeNumber(grade.title) === String(sinif)),
		) ?? null
	);
}

/** A topic of a yazılı: how many questions its exams ask on it, and the lessons that teach it. */
export type YaziliKonu = {
	ad: string;
	slug: string;
	soru: number;
	dersler: { title: string; href: string }[];
};

/** The topics of a yazılı by question count. Empty when they can't be read: the page still works. */
export async function yaziliKonulari(
	group: YaziliGroup,
	course: Pick<CmsCourse, "id" | "slug"> | null,
): Promise<YaziliKonu[]> {
	const [topics, lessons] = await readOr(
		Promise.all([
			topicCounts(group.denemeler.map((deneme) => deneme.slug)),
			course ? courseLessonTopics(course.id) : [],
		]),
		[[], []],
	);
	return topics.map((topic) => ({
		...topic,
		dersler: lessonsForTopic(topic, lessons).map((lesson) => ({
			title: lesson.title,
			href: lessonPath(course?.slug ?? "", lesson.slug),
		})),
	}));
}

// Kept per course and not taken from the list of all exams, which would have every exam that is
// added rebuild every lesson page.
const readCourseYazililar = cachedRead(
	"course-yazililar-v1",
	async (courseId: number) => groupYazili((await listDenemeler(courseId)) as DenemeSummary[]),
	{ tags: (courseId) => [courseTag(courseId)] },
);

/** The yazılı pages of a course's grade and subject, for the course page. */
export function yaziliForCourse(courseId: number): Promise<YaziliGroup[]> {
	return readOr(readCourseYazililar(courseId), []);
}
