import { decodeSlug } from "@/lib/utils";
import { db } from "@/server/db";
import { error } from "@/server/http";
import { getPdf, pdfResponse } from "@/server/printable-pdf/cache";

export const runtime = "nodejs";

/** Printable exam PDF with its answer key at the back. Open to everyone, no account needed. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
	const slug = decodeSlug((await params).slug);
	const sql = db();
	const [deneme] =
		await sql`select document_id, slug from denemeler where slug = ${slug} and published_at is not null`;
	if (!deneme) return error(404, "Not Found");
	const pdf = await getPdf("deneme", deneme.document_id);
	return pdf ? pdfResponse(pdf, `ketalearn-${deneme.slug}.pdf`, true) : error(404, "Not Found");
}
