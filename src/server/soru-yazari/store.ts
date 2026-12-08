import "server-only";
import { create, findOne, update } from "@/server/content/repo";
import { db } from "@/server/db";
import { forgetPdf } from "@/server/printable-pdf/cache";

const UID = "api::deneme.deneme";

/** Saves a new exam as a draft (published_at stays empty until the teacher publishes it). */
export async function insertExam(data: Record<string, unknown>) {
	return create(UID, { ...data, publishedAt: null });
}

export async function replaceExam(id: number, data: Record<string, unknown>) {
	await update(UID, id, data);
	const sql = db();
	const [row] = await sql`select document_id from denemeler where id = ${id}`;
	if (row) await forgetPdf("deneme", row.document_id);
}

/** The exam with grade, subject and topics populated, answer key included. */
export async function loadExam(documentId: string) {
	const doc = await findOne(UID, {
		where: { documentId },
		status: "any",
		includePrivate: true,
		populate: { sinif: true, ders: true, konular: true },
	});
	if (!doc) return null;
	const sql = db();
	const ids = [
		...new Set((doc.sorular ?? []).map((q: { konu?: string }) => q.konu).filter(Boolean)),
	] as string[];
	const rows = ids.length
		? await sql`select document_id, slug from konular where document_id in ${sql(ids)}`
		: [];
	return {
		id: doc.id as number,
		doc,
		topicSlugs: new Map(rows.map((r) => [r.document_id as string, r.slug as string])),
	};
}
