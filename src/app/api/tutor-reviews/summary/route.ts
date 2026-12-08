import { getTutorRatingSummaries } from "@/lib/content";
import { json } from "@/server/http";

/** Rating summary for every tutor: [{ tutorDocumentId, count, average, satisfaction }]. */
export async function GET() {
	const summaries = await getTutorRatingSummaries();
	return json({
		data: Object.entries(summaries).map(([tutorDocumentId, s]) => ({ tutorDocumentId, ...s })),
	});
}
