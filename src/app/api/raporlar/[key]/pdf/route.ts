import { isAdmin } from "@/server/admin/session";
import { renderReportPdf } from "@/server/deneme/pdf";
import {
	countOpening,
	findReport,
	firstName,
	reportData,
	teacherNote,
} from "@/server/deneme/service";
import { error } from "@/server/http";

export const runtime = "nodejs";

/**
 * The report PDF, by its unguessable key (opened through the site's /rapor/<key> link).
 * Only the family's opens are counted: not those of a browser signed in to the panel, nor
 * `?onizleme=1` (a preview from a browser that isn't).
 */
export async function GET(request: Request, { params }: { params: Promise<{ key: string }> }) {
	const rapor = await findReport((await params).key);
	if (!rapor) return error(404, "Not Found");
	const data = await reportData(rapor);
	if (!data) return error(409, "Rapor hazırlanıyor", "NotReady");
	const { talep, sonuc } = rapor;
	const pdf = await renderReportPdf({
		ad: firstName(talep?.ad_soyad),
		yakinlik: talep?.yakinlik ?? null,
		aramaIzni: Boolean(talep?.arama_izni) && talep?.yakinlik !== "Ogrenci",
		raporAnahtari: (await params).key,
		data,
		yorum: rapor.yorum,
		hocaNotu: await teacherNote(rapor),
		tarih: new Date((talep ?? sonuc)?.created_at),
	});
	const preview = new URL(request.url).searchParams.get("onizleme") === "1";
	// The report must open even when the panel's settings are missing or the count fails.
	if (!preview && !(await isAdmin().catch(() => false))) {
		await countOpening(rapor).catch((e) =>
			console.error(`[deneme] Report opening could not be counted: ${e.message}`),
		);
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
