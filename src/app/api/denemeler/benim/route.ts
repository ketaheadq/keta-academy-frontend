import { db } from "@/server/db";
import { error, json, requireMember } from "@/server/http";

/** How many results "my exams" returns. */
const MY_RESULTS_LIMIT = 50;

/**
 * The signed-in member's own exam results, newest first, each with its report link. `hazir` is
 * always true: a link opened too early says the report is being prepared and refreshes itself.
 */
export async function GET(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const sql = db();
	const results = await sql`
		select r.id, r.deneme_baslik, r.dogru, r.yanlis, r.bos, r.net, r.created_at, d.slug as d_slug, d.baslik as d_baslik,
			coalesce((select t.rapor_anahtari from rapor_talepleri t where t.sinav_sonucu_id = r.id
				order by t.created_at, t.id limit 1), r.sonuc_anahtari) as rapor_anahtari
		from sinav_sonuclari r left join denemeler d on d.id = r.deneme_id
		where r.kullanici_id = ${member.id}
		order by r.created_at desc limit ${MY_RESULTS_LIMIT}`;
	return json({
		data: results.map((r) => ({
			denemeBaslik: r.d_baslik ?? r.deneme_baslik,
			denemeSlug: r.d_slug ?? null,
			dogru: r.dogru,
			yanlis: r.yanlis,
			bos: r.bos,
			net: Number(r.net),
			soruSayisi: r.dogru + r.yanlis + r.bos,
			tarih: new Date(r.created_at).toISOString(),
			rapor: r.rapor_anahtari ? { raporAnahtari: r.rapor_anahtari, hazir: true } : null,
		})),
	});
}
