import { db } from "@/server/db";
import { error, json, requireMember } from "@/server/http";
import { lessonRecordOf } from "@/server/tutor-reviews";

export async function GET(
	request: Request,
	{ params }: { params: Promise<{ tutorDocumentId: string }> },
) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const sql = db();
	const { tutorDocumentId } = await params;
	const reviewKey = `${member.id}_${tutorDocumentId}`;
	const [row] = await sql`select rating, comment from tutor_reviews
		where user_plus_tutor_id = ${reviewKey}`;
	return json({
		data: row ? { rating: row.rating, comment: row.comment ?? "" } : null,
		// Whether the member has a paid lesson with this tutor on record; without it, saving asks
		// for the code from the lesson record.
		meta: { hasLessonRecord: (await lessonRecordOf(member.id, tutorDocumentId)) !== null },
	});
}
