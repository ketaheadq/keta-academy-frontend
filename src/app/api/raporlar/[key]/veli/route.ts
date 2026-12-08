import { db } from "@/server/db";
import { handleNewRequest, RequestError } from "@/server/deneme/service";
import { body, error, json } from "@/server/http";

/** A student who left their own number adds a parent's number from the report page. */
export async function POST(request: Request, { params }: { params: Promise<{ key: string }> }) {
	const sql = db();
	const [sonuc] =
		await sql`select r.* from rapor_talepleri t join sinav_sonuclari r on r.id = t.sinav_sonucu_id
		where t.rapor_anahtari = ${(await params).key}`;
	if (!sonuc) return error(404, "Not Found");
	try {
		return json({
			data: await handleNewRequest(sonuc, { ...(await body(request)), yakinlik: "Veli" }),
		});
	} catch (e) {
		if (e instanceof RequestError) return error(e.status, e.message);
		throw e;
	}
}
