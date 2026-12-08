import { db } from "@/server/db";
import { body, error, json } from "@/server/http";
import { adminUrl, guard } from "@/server/soru-yazari/api";
import { type ExamInput, fromDocument, toDocumentData } from "@/server/soru-yazari/format";
import { loadExam, replaceExam } from "@/server/soru-yazari/store";

type Params = { params: Promise<{ documentId: string }> };

/** One exam, answer key and solutions included, in the format PUT accepts. */
export async function GET(request: Request, { params }: Params) {
	const denied = guard(request);
	if (denied) return denied;
	const exam = await loadExam((await params).documentId);
	if (!exam) return error(404, "Deneme bulunamadı");
	return json({
		...fromDocument(exam.doc, exam.topicSlugs),
		yayinda: exam.doc.publishedAt != null,
		adminUrl: adminUrl(exam.id),
	});
}

/**
 * Replaces an exam with the given exam (send the whole exam, as GET returns it).
 * A published exam is not changed from here: the site would show the edit at once. Unpublish
 * it in /admin first (or create a new draft).
 */
export async function PUT(request: Request, { params }: Params) {
	const denied = guard(request);
	if (denied) return denied;
	const { documentId } = await params;
	const sql = db();
	const [existing] =
		await sql`select id, published_at from denemeler where document_id = ${documentId}`;
	if (!existing) return error(404, "Deneme bulunamadı");
	const { data, hatalar, uyarilar } = await toDocumentData(await body<ExamInput>(request), {
		documentId,
	});
	if (!data) return json({ tamam: false, hatalar, uyarilar }, 400);
	const soruSayisi = (data.sorular as unknown[]).length;
	if (new URL(request.url).searchParams.get("kontrol") === "1") {
		return json({ tamam: true, kontrol: true, slug: data.slug, soruSayisi, uyarilar });
	}
	if (existing.published_at) {
		return error(
			409,
			"Bu deneme yayında: değiştirmek için önce /admin'den yayından kaldırın ya da yeni bir taslak oluşturun.",
		);
	}
	await replaceExam(existing.id, data);
	console.info(`[soru-yazari] Draft exam updated: ${documentId} (${data.slug})`);
	return json({
		tamam: true,
		documentId,
		slug: data.slug,
		soruSayisi,
		durum: "taslak",
		adminUrl: adminUrl(existing.id),
		uyarilar,
	});
}
