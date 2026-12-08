import "server-only";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/server/db";
import { blocksToText } from "@/server/deneme/text";
import { error } from "@/server/http";

/**
 * Question-writer API: lets an AI agent (the "deneme-yazari" Claude skill) read the catalogue
 * (subjects, grades, topics, lessons, exams), upload question images and save exams as drafts.
 * Every route needs `x-soru-yazari-token: <SORU_YAZARI_TOKEN>` (at least 32 characters; without
 * it the API is off). Exams are saved as drafts; the teacher publishes them in /admin.
 */

const MIN_TOKEN_LENGTH = 32;

/** null when the request may go on, else the 403 response. */
export function guard(request: Request) {
	const expected = (process.env.SORU_YAZARI_TOKEN || "").trim();
	if (expected.length < MIN_TOKEN_LENGTH)
		return error(403, "Soru yazarı API'si kapalı (SORU_YAZARI_TOKEN)");
	const given = Buffer.from(request.headers.get("x-soru-yazari-token") ?? "");
	const wanted = Buffer.from(expected);
	return given.length === wanted.length && timingSafeEqual(given, wanted)
		? null
		: error(403, "Forbidden");
}

export const adminUrl = (id: number) =>
	`${(process.env.NEXT_PUBLIC_FRONTEND_URL || "").replace(/\/$/, "")}/admin/deneme/${id}`;

const LESSON_CONTENT_LIMIT = 6000;

/** Lessons with their courses and topics (drafts included). */
export async function lessonsWithLinks() {
	const sql = db();
	const rows = await sql`
		select l.id, l.document_id, l.title, l.slug, l.description, l.video_url, l.content, l.published_at,
			coalesce((select json_agg(json_build_object('slug', c.slug, 'title', c.title, 'sira', cl."order") order by cl.id)
				from course_lessons cl join courses c on c.id = cl.course_id where cl.lesson_id = l.id), '[]') as kurslar,
			coalesce((select json_agg(json_build_object('slug', k.slug, 'ad', k.ad))
				from konular_ders_videolari kv join konular k on k.id = kv.source_id where kv.target_id = l.id), '[]') as konular
		from lessons l order by l.title`;
	return rows.map((l) => ({
		documentId: l.document_id as string,
		title: l.title as string,
		slug: l.slug as string,
		aciklama: (l.description as string) ?? "",
		videoURL: (l.video_url as string) ?? null,
		yayinda: l.published_at != null,
		kurslar: l.kurslar as { slug: string; title: string; sira: number | null }[],
		konular: l.konular as { slug: string; ad: string }[],
		content: l.content,
	}));
}

export const lessonText = (content: unknown, limit = LESSON_CONTENT_LIMIT) =>
	blocksToText(content).slice(0, limit);
