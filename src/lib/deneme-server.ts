import "server-only";
import { cache } from "react";
import {
	denemeDetail,
	findReport,
	firstName,
	lessonExams,
	listDenemeler,
} from "@/server/deneme/service";
import { cachedRead, courseTag, DAY, EXAMS_TAG, readOr } from "./content-cache";
import type { DenemeDetail, DenemeSummary, RaporOzeti } from "./deneme";

/** Mock exams for server components (read straight from the database). */

// A week, not a month: the cards show how many people have solved an exam.
const readDenemeler = cachedRead("denemeler-v1", listDenemeler, {
	tags: () => [EXAMS_TAG],
	seconds: 7 * DAY,
});
const readLessonExams = cachedRead(
	"lesson-exams-v1",
	(_courseId: number, lessonDocumentIds: string[]) => lessonExams(lessonDocumentIds),
	{ tags: (courseId) => [courseTag(courseId)] },
);

/**
 * Every published exam. A failed read throws: an empty list would drop the exams from the
 * sitemap and turn the yazılı pages into 404s. Where exams are an extra, use `readOr`.
 */
export async function getDenemeler(): Promise<DenemeSummary[]> {
	return (await readDenemeler()) as DenemeSummary[];
}

/** Cached per request: an exam page's metadata and its body both ask for it. */
export const getDeneme = cache(
	async (slug: string): Promise<DenemeDetail | null> =>
		(await denemeDetail(slug)) as DenemeDetail | null,
);

/** A course's lessons (documentId) → an exam covering one of the lesson's topics ("mini deneme" link). */
export function getLessonExams(
	courseId: number,
	lessonDocumentIds: string[],
): Promise<Record<string, { baslik: string; slug: string }>> {
	return readOr(readLessonExams(courseId, lessonDocumentIds), {});
}

export async function getRaporOzeti(key: string): Promise<RaporOzeti | null> {
	const rapor = await findReport(key);
	if (!rapor) return null;
	const { talep, sonuc, hazir } = rapor;
	return {
		hazir,
		ad: firstName(talep?.ad_soyad),
		yakinlik: talep?.yakinlik ?? "Ogrenci",
		denemeBaslik: (talep ?? sonuc)?.deneme_baslik,
		veliNumarasiIstenir: !talep || talep.yakinlik === "Ogrenci",
	};
}
