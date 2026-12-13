import { after } from "next/server";
import { db } from "@/server/db";
import { renderReportPdf } from "@/server/deneme/pdf";
import { type ReportData, retryStuckReport } from "@/server/deneme/service";
import { error } from "@/server/http";

export const runtime = "nodejs";

/**
 * The report PDF, by its unguessable key (opened through the site's /rapor/<key> link).
 * `?onizleme=1` (teacher's preview) doesn't count as an open.
 */
export async function GET(request: Request, { params }: { params: Promise<{ key: string }> }) {
	const sql = db();
	const [talep] =
		await sql`select * from rapor_talepleri where rapor_anahtari = ${(await params).key}`;
	if (!talep) return error(404, "Not Found");
	const data = talep.rapor_verisi as ReportData | null;
	if (!data) {
		// Still nothing after two minutes means the preparation died: start it again.
		after(() =>
			retryStuckReport(talep.id).catch((e) =>
				console.error(`[deneme] Report retry failed for request #${talep.id}: ${e.message}`),
			),
		);
		return error(409, "Rapor hazırlanıyor", "NotReady");
	}
	const pdf = await renderReportPdf({
		ad: String(talep.ad_soyad).trim().split(/\s+/)[0],
		yakinlik: talep.yakinlik,
		aramaIzni: Boolean(talep.arama_izni) && talep.yakinlik !== "Ogrenci",
		raporAnahtari: talep.rapor_anahtari,
		data,
		yorum: talep.yapay_zeka_yorumu ?? null,
		hocaNotu: talep.hoca_notu ?? null,
		tarih: new Date(talep.created_at),
	});
	if (new URL(request.url).searchParams.get("onizleme") !== "1") {
		await sql`update rapor_talepleri set rapor_acilma_sayisi = coalesce(rapor_acilma_sayisi, 0) + 1,
			ilk_acilma = coalesce(ilk_acilma, now()) where id = ${talep.id}`;
	}
	const fileName = `ketalearn-${data.deneme.slug || "deneme"}-raporu.pdf`;
	return new Response(new Uint8Array(pdf), {
		headers: {
			"Content-Type": "application/pdf",
			"Content-Disposition": `inline; filename="${fileName}"`,
			"Cache-Control": "private, no-store",
			"X-Robots-Tag": "noindex",
		},
	});
}
