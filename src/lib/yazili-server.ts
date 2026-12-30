import { lessonPath } from "@/lib/catalog";
import "server-only";
import { cache } from "react";
import { courseLessonTopics, topicCounts } from "@/server/deneme/service";
import type { CmsCourse } from "./cms";
import { getPublishedCourses } from "./content";
import type { DenemeSummary } from "./deneme";
import { getDenemeler } from "./deneme-server";
import { compareYazili, lessonsForTopic, parseYazili, trSlug, type Yazili } from "./yazili";

/** One yazılı page: the exams that prepare for it and the topics they cover. */
export type YaziliGroup = Yazili & {
	denemeler: DenemeSummary[];
	/** Every topic the exams cover, in order of first appearance, without repeats. */
	konular: { ad: string; slug: string }[];
	/** The newest exam's publish date: the page changes when an exam is added. */
	lastModified: string;
};

const key = (y: Omit<Yazili, "ders">) => `${y.sinif}/${y.dersSlug}/${y.donem}/${y.yazili}`;

/** Every yazılı that has at least one published exam, by grade, subject, term and exam. */
export const getYaziliCatalog = cache(async (): Promise<YaziliGroup[]> => {
	const groups = new Map<string, YaziliGroup>();
	for (const deneme of await getDenemeler()) {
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
	try {
		const courses = await getPublishedCourses(undefined, 3600);
		return (
			courses.find(
				(course) =>
					course.subject?.title &&
					trSlug(course.subject.title) === dersSlug &&
					(course.grades ?? []).some((grade) => gradeNumber(grade.title) === String(sinif)),
			) ?? null
		);
	} catch {
		return null;
	}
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
	try {
		const [topics, lessons] = await Promise.all([
			topicCounts(group.denemeler.map((deneme) => deneme.slug)),
			course ? courseLessonTopics(course.id) : [],
		]);
		return topics.map((topic) => ({
			...topic,
			dersler: lessonsForTopic(topic, lessons).map((lesson) => ({
				title: lesson.title,
				href: lessonPath(course?.slug ?? "", lesson.slug),
			})),
		}));
	} catch (error) {
		console.error("Error fetching yazılı topics:", error);
		return [];
	}
}

/** The yazılı pages of a course's grade and subject, for the course page. */
export async function yaziliForCourse(
	course: Pick<CmsCourse, "subject" | "grades">,
): Promise<YaziliGroup[]> {
	if (!course.subject?.title) return [];
	const dersSlug = trSlug(course.subject.title);
	const grades = new Set((course.grades ?? []).map((grade) => Number(gradeNumber(grade.title))));
	try {
		return (await getYaziliCatalog()).filter(
			(group) => group.dersSlug === dersSlug && grades.has(group.sinif),
		);
	} catch {
		return [];
	}
}
