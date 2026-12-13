import {
	documentHtml,
	forFrame,
	isDocumentKey,
	MAX_DOCUMENT_BYTES,
	removeDocument,
	storeDocument,
} from "@/server/admin/documents";
import { isAdmin } from "@/server/admin/session";
import { error, json } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ key: string }> };

/**
 * A private admin document (the marketing report) as an HTML page for the panel's frame.
 * next.config.ts gives this address a sandboxing Content-Security-Policy: the document runs
 * with an origin of its own, without the admin cookie and without access to the site.
 */
export async function GET(_request: Request, { params }: Context) {
	if (!(await isAdmin())) return error(401, "Yönetici girişi gerekiyor");
	const { key } = await params;
	if (!isDocumentKey(key)) return error(404, "Belge bulunamadı");
	const html = await documentHtml(key);
	if (html == null) return error(404, "Belge henüz yüklenmedi");
	return new Response(forFrame(html), {
		headers: {
			"Content-Type": "text/html; charset=utf-8",
			"Cache-Control": "private, no-store",
			"X-Robots-Tag": "noindex, nofollow",
		},
	});
}

/** Replaces the document with an uploaded .html file. */
export async function POST(request: Request, { params }: Context) {
	if (!(await isAdmin())) return error(401, "Yönetici girişi gerekiyor");
	const { key } = await params;
	if (!isDocumentKey(key)) return error(404, "Belge bulunamadı");
	const file = (await request.formData()).get("file");
	if (!(file instanceof File)) return error(400, "Dosya gönderilmedi");
	if (!/\.html?$/i.test(file.name)) return error(400, "Yalnızca .html dosyası yüklenebilir");
	if (file.size > MAX_DOCUMENT_BYTES) return error(400, "Dosya 4 MB'tan büyük olamaz");
	const html = await file.text();
	if (!/<html[\s>]/i.test(html)) return error(400, "Bu dosya bir HTML sayfası değil");
	try {
		await storeDocument(key, file.name, html);
	} catch (e) {
		if ((e as { code?: string }).code === "42P01")
			return error(
				500,
				"Veritabanında yonetim_belgeleri tablosu yok: önce migration çalıştırılmalı",
			);
		throw e;
	}
	return json({ data: { ok: true } });
}

export async function DELETE(_request: Request, { params }: Context) {
	if (!(await isAdmin())) return error(401, "Yönetici girişi gerekiyor");
	const { key } = await params;
	if (!isDocumentKey(key)) return error(404, "Belge bulunamadı");
	await removeDocument(key);
	return json({ data: { ok: true } });
}
