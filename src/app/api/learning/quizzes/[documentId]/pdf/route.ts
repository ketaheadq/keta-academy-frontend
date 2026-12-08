import { error, requireMember } from "@/server/http";
import { getPdf, pdfResponse } from "@/server/printable-pdf/cache";

export const runtime = "nodejs";

/** Printable quiz PDF (questions only, no answer key). Members only: always taken from the site. */
export async function GET(
	request: Request,
	{ params }: { params: Promise<{ documentId: string }> },
) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const { documentId } = await params;
	if (!/^[a-z0-9]{10,40}$/i.test(documentId)) return error(400, "Invalid quiz");
	const pdf = await getPdf("quiz", documentId);
	return pdf ? pdfResponse(pdf, `ketalearn-quiz-${documentId}.pdf`) : error(404, "Not Found");
}
