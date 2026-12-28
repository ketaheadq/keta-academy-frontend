import { after } from "next/server";
import { HATA_ACIKLAMA_SINIRI, HATA_NEDENLERI, type HataNedeni } from "@/lib/deneme";
import { decodeSlug } from "@/lib/utils";
import { db } from "@/server/db";
import { notifyTeam } from "@/server/deneme/notify";
import { body, error, json } from "@/server/http";

/**
 * "Bu soruda hata var": stores a report about one question for the panel. Anonymous on purpose:
 * no account, contact detail or session id is kept, so the limit is per exam, not per person.
 */

/** Max reports about one exam in 24 hours (limits abuse). */
const MAX_REPORTS_PER_EXAM_PER_DAY = 50;

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
	const slug = decodeSlug((await params).slug);
	const input = await body<Record<string, unknown>>(request);
	const sql = db();
	const [deneme] = await sql`select id, baslik,
			case jsonb_typeof(sorular) when 'array' then jsonb_array_length(sorular) else 0 end as soru_sayisi
		from denemeler where slug = ${slug} and published_at is not null`;
	if (!deneme) return error(404, "Deneme bulunamadı");

	const soruNo = Number(input.soruNo);
	if (!Number.isInteger(soruNo) || soruNo < 1 || soruNo > deneme.soru_sayisi)
		return error(400, "Hangi soruda hata olduğunu seç.");
	const neden = input.neden as HataNedeni;
	if (!HATA_NEDENLERI.some((n) => n.value === neden)) return error(400, "Hatanın türünü seç.");
	const aciklama = typeof input.aciklama === "string" ? input.aciklama.trim() : "";
	if (aciklama.length > HATA_ACIKLAMA_SINIRI)
		return error(400, `Açıklama en fazla ${HATA_ACIKLAMA_SINIRI} karakter olabilir.`);

	const [{ bugun, bekleyen }] = await sql`select
			count(*) filter (where created_at >= now() - interval '24 hours')::int as bugun,
			count(*) filter (where durum = 'Yeni' and soru_no = ${soruNo})::int as bekleyen
		from soru_bildirimleri where deneme_id = ${deneme.id}`;
	if (bugun >= MAX_REPORTS_PER_EXAM_PER_DAY)
		return error(429, "Bu deneme için bugün çok bildirim geldi, hepsine bakacağız.");

	const [kayit] = await sql`insert into soru_bildirimleri ${sql({
		baslik: `${deneme.baslik} · ${soruNo}. soru`,
		deneme_id: deneme.id,
		soru_no: soruNo,
		neden,
		aciklama: aciklama || null,
		durum: "Yeni",
	})} returning id`;

	// One e-mail per question: more reports about a question that already waits only add to the list.
	if (!bekleyen)
		after(async () => {
			try {
				await notifyTeam("soru-bildirimi", kayit.id);
			} catch (e) {
				console.error(
					`[hata-bildirimi] Notification failed for report #${kayit.id}: ${(e as Error).message}`,
				);
			}
		});
	return json({ data: { gonderildi: true } });
}
