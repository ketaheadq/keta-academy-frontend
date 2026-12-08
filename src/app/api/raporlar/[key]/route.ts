import { db } from "@/server/db";
import { error, json } from "@/server/http";

/** Minimal info for the report page and the "add a parent's number" page. */
export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
	const sql = db();
	const [talep] =
		await sql`select ad_soyad, yakinlik, deneme_baslik, rapor_verisi is not null as hazir
		from rapor_talepleri where rapor_anahtari = ${(await params).key}`;
	if (!talep) return error(404, "Not Found");
	return json({
		data: {
			hazir: talep.hazir,
			ad: String(talep.ad_soyad).trim().split(/\s+/)[0],
			yakinlik: talep.yakinlik,
			denemeBaslik: talep.deneme_baslik,
			veliNumarasiIstenir: talep.yakinlik === "Ogrenci",
		},
	});
}
