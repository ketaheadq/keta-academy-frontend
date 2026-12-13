import { db } from "@/server/db";
import { error, json, requireMember } from "@/server/http";

/** The member's lesson progress: [{ documentId, isCompleted }]. */
export async function GET(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const prefix = `${member.id}_`;
	const ownKeys = `${prefix}%`;
	const sql = db();
	// Older rows only carry the member in their key (user_plus_lesson_id = "<user>_<lesson>").
	const rows = await sql`select p.user_plus_lesson_id, p.is_completed, l.document_id
		from lesson_progresses p left join lessons l on l.id = p.lesson_id
		where (p.learner_id = ${member.id} or (p.learner_id is null and p.user_plus_lesson_id like ${ownKeys}))`;
	return json({
		data: rows
			.filter((r) => String(r.user_plus_lesson_id).startsWith(prefix))
			.map((r) => ({
				documentId: r.document_id ?? String(r.user_plus_lesson_id).slice(prefix.length),
				isCompleted: Boolean(r.is_completed),
			})),
	});
}
