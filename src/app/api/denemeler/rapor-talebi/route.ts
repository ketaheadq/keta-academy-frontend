import { db } from "@/server/db";
import { handleNewRequest, RequestError } from "@/server/deneme/service";
import { body, currentMember, error, json } from "@/server/http";

/**
 * A report request with name, phone, relation and consents. Released apps still send it to open
 * the report; the site opens the report without it and leaves a number at /api/raporlar/:key/veli.
 */
export async function POST(request: Request) {
	const input = await body<Record<string, unknown>>(request);
	const sql = db();
	const [sonuc] =
		typeof input.sonucAnahtari === "string"
			? await sql`select * from sinav_sonuclari where sonuc_anahtari = ${input.sonucAnahtari}`
			: [];
	if (!sonuc) return error(404, "Sonuç bulunamadı");
	// A member who solved the exam signed out and signed in before asking for the report:
	// the result becomes theirs now. A result that already has an owner keeps it.
	const member = await currentMember(request);
	if (!sonuc.kullanici_id && member) {
		await sql`update sinav_sonuclari set kullanici_id = ${member.id} where id = ${sonuc.id}`;
		sonuc.kullanici_id = member.id;
	}
	try {
		return json({ data: await handleNewRequest(sonuc, input) });
	} catch (e) {
		if (e instanceof RequestError) return error(e.status, e.message);
		throw e;
	}
}
