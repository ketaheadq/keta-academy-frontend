import { db } from "@/server/db";
import { body, json } from "@/server/http";
import { adminUrl, guard } from "@/server/soru-yazari/api";
import { type ExamInput, toDocumentData } from "@/server/soru-yazari/format";
import { insertExam } from "@/server/soru-yazari/store";

const lower = (s: string) => s.toLocaleLowerCase("tr-TR");

/** Every exam (drafts included), newest first. ?q= filters by title or slug. */
export async function GET(request: Request) {
	const denied = guard(request);
	if (denied) return denied;
	const q = lower((new URL(request.url).searchParams.get("q") ?? "").trim());
	const sql = db();
	const rows = await sql`select d.*, g.slug as sinif_slug, s.slug as ders_slug,
		coalesce((select json_agg(k.slug) from denemeler_konular j join konular k on k.id = j.target_id where j.source_id = d.id), '[]') as konu_sluglari
		from denemeler d left join grades g on g.id = d.sinif_id left join subjects s on s.id = d.ders_id order by d.updated_at desc`;
	return json({
		denemeler: rows
			.map((d) => ({
				documentId: d.document_id,
				baslik: d.baslik,
				slug: d.slug,
				sinavTuru: d.sinav_turu,
				sinif: d.sinif_slug ?? null,
				ders: d.ders_slug ?? null,
				konular: d.konu_sluglari,
				soruSayisi: (d.sorular ?? []).length,
				sureDakika: d.sure_dakika,
				yayinda: d.published_at != null,
				guncellenme: new Date(d.updated_at).toISOString(),
			}))
			.filter((d) => !q || lower(`${d.baslik} ${d.slug}`).includes(q)),
	});
}

/** Creates an exam as a draft. ?kontrol=1 only validates. */
export async function POST(request: Request) {
	const denied = guard(request);
	if (denied) return denied;
	const { data, hatalar, uyarilar } = await toDocumentData(await body<ExamInput>(request));
	if (!data) return json({ tamam: false, hatalar, uyarilar }, 400);
	const soruSayisi = (data.sorular as unknown[]).length;
	if (new URL(request.url).searchParams.get("kontrol") === "1") {
		return json({ tamam: true, kontrol: true, slug: data.slug, soruSayisi, uyarilar });
	}
	const created = await insertExam(data);
	console.info(`[soru-yazari] Draft exam created: ${created.documentId} (${data.slug})`);
	return json(
		{
			tamam: true,
			documentId: created.documentId,
			slug: data.slug,
			soruSayisi,
			durum: "taslak",
			adminUrl: adminUrl(created.id),
			uyarilar,
		},
		201,
	);
}
