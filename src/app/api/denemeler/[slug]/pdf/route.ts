import { decodeSlug } from "@/lib/utils";
import { db } from "@/server/db";
import { error, requireMember } from "@/server/http";
import { getPdf, pdfResponse } from "@/server/printable-pdf/cache";

export const runtime = "nodejs";

/** Printable exam PDF (questions only, no answer key). Members only: always taken from the site. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const slug = decodeSlug((await params).slug);
	const sql = db();
	const [deneme] =
		await sql`select document_id, slug from denemeler where slug = ${slug} and published_at is not null`;
	if (!deneme) return error(404, "Not Found");
	const pdf = await getPdf("deneme", deneme.document_id);
	return pdf ? pdfResponse(pdf, `ketalearn-${deneme.slug}.pdf`) : error(404, "Not Found");
}
