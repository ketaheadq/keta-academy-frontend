import { error, json } from "@/server/http";
import { guard } from "@/server/soru-yazari/api";
import { storeImage } from "@/server/soru-yazari/images";

export const runtime = "nodejs";

/** multipart/form-data: `file` (SVG/PNG/JPEG/WebP), required `alt`. Returns the media id. */
export async function POST(request: Request) {
	const denied = guard(request);
	if (denied) return denied;
	const form = await request.formData();
	const file = form.get("file");
	if (!(file instanceof File))
		return error(400, "`file` alanında bir görsel gönderin (multipart/form-data)");
	const altField = form.get("alt");
	// A file sent as `alt` is not a description: it counts as missing.
	const alt = (typeof altField === "string" ? altField : "").trim().slice(0, 300);
	if (!alt)
		return error(
			400,
			"`alt` zorunlu: görselin ne gösterdiğini bir cümleyle yazın (erişilebilirlik)",
		);
	try {
		return json(await storeImage(file, alt), 201);
	} catch (e) {
		return error(400, (e as Error).message);
	}
}
