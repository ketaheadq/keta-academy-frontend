import "server-only";
import type { CmsBlock } from "@/lib/cms";
import { type DenemeDetail, HATA_NEDENLERI } from "@/lib/deneme";
import { db } from "@/server/db";
import { examQuestions, type Soru } from "@/server/deneme/service";
import { requireAdmin } from "./session";

export const reasonLabel = (neden: string | null) =>
	HATA_NEDENLERI.find((n) => n.value === neden)?.label ?? neden ?? "Belirtilmedi";

/** One "Bu soruda hata var" report with the question it is about, as it stands now. */
export async function questionReport(id: number) {
	await requireAdmin();
	const sql = db();
	const [row] =
		await sql`select b.id, b.baslik, b.soru_no, b.neden, b.aciklama, b.durum, b.created_at,
			d.id as deneme_id, d.baslik as deneme_baslik, d.slug, d.published_at is not null as yayinda,
			d.sorular -> (b.soru_no - 1) as soru
		from soru_bildirimleri b left join denemeler d on d.id = b.deneme_id where b.id = ${id}`;
	if (!row) return null;
	const others = row.deneme_id
		? await sql`select id, neden, aciklama, durum, created_at from soru_bildirimleri
			where deneme_id = ${row.deneme_id} and soru_no = ${row.soru_no} and id <> ${id}
			order by created_at desc limit 20`
		: [];
	const soru = row.soru as Soru | null;
	return {
		id: row.id as number,
		baslik: row.baslik as string,
		soruNo: row.soru_no as number,
		neden: reasonLabel(row.neden),
		aciklama: (row.aciklama as string | null) ?? "",
		durum: row.durum as string,
		tarih: new Date(row.created_at).toISOString(),
		deneme: row.deneme_id
			? {
					id: row.deneme_id as number,
					baslik: row.deneme_baslik as string,
					slug: row.slug as string,
					yayinda: row.yayinda as boolean,
				}
			: null,
		soru: soru
			? {
					...(examQuestions([soru])[0] as DenemeDetail["sorular"][number]),
					no: row.soru_no as number,
				}
			: null,
		dogruSecenek: soru?.dogruSecenek ?? null,
		cozum: (soru?.cozum ?? null) as CmsBlock[] | null,
		digerleri: others.map((o) => ({
			id: o.id as number,
			neden: reasonLabel(o.neden),
			aciklama: (o.aciklama as string | null) ?? "",
			durum: o.durum as string,
			tarih: new Date(o.created_at).toISOString(),
		})),
	};
}

export const REPORT_STATUSES = ["Yeni", "Duzeltildi", "Hata_yok"] as const;

/** The reports by status, newest first: at most `limit` in each column, with the full count. */
export async function questionReportBoard(denemeId: number | null, limit: number) {
	await requireAdmin();
	const sql = db();
	const where = denemeId ? sql`where b.deneme_id = ${denemeId}` : sql``;
	const [rows, exams] = await Promise.all([
		sql`select * from (
				select b.id, b.baslik, b.soru_no, b.neden, b.aciklama, b.durum, b.created_at,
					d.baslik as deneme_baslik, count(*) over (partition by b.durum)::int as toplam,
					row_number() over (partition by b.durum order by b.created_at desc, b.id desc) as sira
				from soru_bildirimleri b left join denemeler d on d.id = b.deneme_id ${where}
			) t where sira <= ${limit} order by sira`,
		sql`select d.id, d.baslik from denemeler d
			where exists (select 1 from soru_bildirimleri b where b.deneme_id = d.id) order by d.baslik`,
	]);
	return {
		exams: exams.map((e) => ({ id: e.id as number, baslik: e.baslik as string })),
		columns: REPORT_STATUSES.map((durum) => {
			const own = rows.filter((r) => r.durum === durum);
			return {
				durum,
				total: (own[0]?.toplam as number | undefined) ?? 0,
				reports: own.map((r) => ({
					id: r.id as number,
					baslik: r.baslik as string,
					soruNo: r.soru_no as number,
					deneme: r.deneme_baslik as string | null,
					neden: reasonLabel(r.neden),
					aciklama: (r.aciklama as string | null) ?? "",
					tarih: new Date(r.created_at).toISOString(),
				})),
			};
		}),
	};
}
