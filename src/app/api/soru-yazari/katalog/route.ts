import { db } from "@/server/db";
import { json } from "@/server/http";
import { guard } from "@/server/soru-yazari/api";
import { DIFFICULTIES, EXAM_TYPES } from "@/server/soru-yazari/format";
import { MAX_UPLOAD_BYTES } from "@/server/soru-yazari/images";

/** Everything needed to write an exam: enums, subjects, grades, topics with their lessons. */
export async function GET(request: Request) {
	const denied = guard(request);
	if (denied) return denied;
	const sql = db();
	const [subjects, grades, topics, exams] = await Promise.all([
		sql`select slug, title from subjects order by title`,
		sql`select slug, title from grades order by title`,
		sql`select k.slug, k.ad, s.slug as ders,
			coalesce((select json_agg(g.slug) from konular_siniflar j join grades g on g.id = j.target_id where j.source_id = k.id), '[]') as siniflar,
			coalesce((select json_agg(json_build_object('documentId', l.document_id, 'title', l.title, 'slug', l.slug, 'yayinda', l.published_at is not null))
				from konular_ders_videolari j join lessons l on l.id = j.target_id where j.source_id = k.id), '[]') as ders_videolari,
			k.document_id
			from konular k left join subjects s on s.id = k.ders_id order by k.ad`,
		sql`select sorular from denemeler`,
	]);
	// How many questions already use each topic, across all exams.
	const usage = new Map<string, number>();
	for (const exam of exams)
		for (const q of exam.sorular ?? [])
			if (q?.konu) usage.set(q.konu, (usage.get(q.konu) ?? 0) + 1);
	return json({
		sinavTurleri: EXAM_TYPES,
		zorluklar: DIFFICULTIES,
		sikHarfleri: ["A", "B", "C", "D", "E"],
		gorselSiniri: { maksimumBayt: MAX_UPLOAD_BYTES, bicimler: ["svg", "png", "jpeg", "webp"] },
		dersler: subjects,
		siniflar: grades,
		konular: topics.map((t) => ({
			slug: t.slug,
			ad: t.ad,
			ders: t.ders ?? null,
			siniflar: t.siniflar,
			soruSayisi: usage.get(t.document_id) ?? 0,
			dersVideolari: t.ders_videolari,
		})),
	});
}
