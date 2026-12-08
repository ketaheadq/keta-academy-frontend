import { db } from "@/server/db";
import { error, json, requireMember } from "@/server/http";

export async function GET(
	request: Request,
	{ params }: { params: Promise<{ tutorDocumentId: string }> },
) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const sql = db();
	const [row] = await sql`select rating, comment from tutor_reviews
		where user_plus_tutor_id = ${`${member.id}_${(await params).tutorDocumentId}`}`;
	return json({ data: row ? { rating: row.rating, comment: row.comment ?? "" } : null });
}
