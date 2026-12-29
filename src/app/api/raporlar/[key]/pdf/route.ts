import { after } from "next/server";
import { isAdmin } from "@/server/admin/session";
import { db } from "@/server/db";
import { renderReportPdf } from "@/server/deneme/pdf";
import { type ReportData, retryStuckReport } from "@/server/deneme/service";
import { reportError } from "@/server/error-report";
import { error } from "@/server/http";

export const runtime = "nodejs";

/**
 * The report PDF, by its unguessable key (opened through the site's /rapor/<key> link).
 * Only the family's opens are counted: not those of a browser signed in to the panel, nor
 * `?onizleme=1` (a preview from a browser that isn't).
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
			retryStuckReport(talep.id).catch((e) => {
				console.error(`[deneme] Report retry failed for request #${talep.id}: ${e.message}`);
				return reportError({ source: "sunucu", error: e, where: "Rapor hazırlama" });
			}),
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
	const preview = new URL(request.url).searchParams.get("onizleme") === "1";
	// The report must open even when the panel's settings are missing.
	if (!preview && !(await isAdmin().catch(() => false))) {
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
