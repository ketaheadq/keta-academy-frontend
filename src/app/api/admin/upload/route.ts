import { isAdmin } from "@/server/admin/session";
import { error, json } from "@/server/http";
import { storeFile } from "@/server/media";

export const runtime = "nodejs";

const MAX_BYTES = 20 * 1024 * 1024;

/** Admin file upload: stores the file (Cloudinary, or public/uploads locally) and returns it. */
export async function POST(request: Request) {
	if (!(await isAdmin())) return error(401, "Yönetici girişi gerekiyor");
	const form = await request.formData();
	const file = form.get("file");
	if (!(file instanceof File)) return error(400, "Dosya gönderilmedi");
	if (file.size > MAX_BYTES) return error(400, "Dosya 20 MB'tan büyük olamaz");
	const buffer = Buffer.from(await file.arrayBuffer());
	let size: { width?: number; height?: number } = {};
	if (file.type.startsWith("image/")) {
		try {
			const sharp = (await import("sharp")).default;
			const meta = await sharp(buffer).metadata();
			size = { width: meta.width, height: meta.height };
		} catch {
			// Not an image sharp can read (e.g. some SVGs): stored without a size.
		}
	}
	try {
		return json({ data: await storeFile({ buffer, name: file.name, mime: file.type, ...size }) });
	} catch (e) {
		return error(502, (e as Error).message);
	}
}
