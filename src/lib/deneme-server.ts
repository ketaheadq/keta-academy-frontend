import "server-only";
import { cache } from "react";
import { db } from "@/server/db";
import { denemeDetail, lessonExams, listDenemeler } from "@/server/deneme/service";
import { cachedRead } from "./content-cache";
import type { DenemeDetail, DenemeSummary, RaporOzeti } from "./deneme";

/** Mock exams for server components (read straight from the database). */

const readDenemeler = cachedRead("denemeler-v1", listDenemeler);
const readLessonExams = cachedRead("lesson-exams-v1", lessonExams);

/** Exam list (empty when the database isn't reachable). */
export async function getDenemeler(): Promise<DenemeSummary[]> {
	try {
		return (await readDenemeler()) as DenemeSummary[];
	} catch (error) {
		console.error("Error fetching denemeler:", error);
		return [];
	}
}

/** Cached per request: an exam page's metadata and its body both ask for it. */
export const getDeneme = cache(
	async (slug: string): Promise<DenemeDetail | null> =>
		(await denemeDetail(slug)) as DenemeDetail | null,
);

/** Lesson documentId → an exam covering one of its topics ("mini deneme" link). */
export async function getLessonExams(
	lessonDocumentIds: string[],
): Promise<Record<string, { baslik: string; slug: string }>> {
	try {
		return await readLessonExams(lessonDocumentIds);
	} catch {
		return {};
	}
}

export async function getRaporOzeti(key: string): Promise<RaporOzeti | null> {
	const sql = db();
	const [talep] =
		await sql`select ad_soyad, yakinlik, deneme_baslik, rapor_verisi is not null as hazir
		from rapor_talepleri where rapor_anahtari = ${key}`;
	if (!talep) return null;
	return {
		hazir: talep.hazir,
		ad: String(talep.ad_soyad).trim().split(/\s+/)[0],
		yakinlik: talep.yakinlik,
		denemeBaslik: talep.deneme_baslik,
		veliNumarasiIstenir: talep.yakinlik === "Ogrenci",
	} as RaporOzeti;
}
