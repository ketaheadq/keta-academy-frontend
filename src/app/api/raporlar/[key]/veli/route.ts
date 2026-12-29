import { findReport, handleNewRequest, RequestError } from "@/server/deneme/service";
import { body, error, json } from "@/server/http";

/** A parent's number, left for a call about the report: from the result screen or the PDF. */
export async function POST(request: Request, { params }: { params: Promise<{ key: string }> }) {
	const sonuc = (await findReport((await params).key))?.sonuc;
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
