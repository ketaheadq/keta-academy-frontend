import { db } from "@/server/db";
import { error, json, requireMember } from "@/server/http";

/** The member's lesson progress: [{ documentId, isCompleted }]. */
export async function GET(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const prefix = `${member.id}_`;
	const sql = db();
	// Older rows only carry the member in their key (user_plus_lesson_id = "<user>_<lesson>").
	// starts_with, not LIKE: in a LIKE pattern "_" matches any character, so member 5 would also
	// match the keys of members 50 to 59.
	const rows = await sql`select p.user_plus_lesson_id, p.is_completed, l.document_id
		from lesson_progresses p left join lessons l on l.id = p.lesson_id
		where (p.learner_id = ${member.id} or (p.learner_id is null and starts_with(p.user_plus_lesson_id, ${prefix})))`;
	return json({
		data: rows
			.filter((r) => String(r.user_plus_lesson_id).startsWith(prefix))
			.map((r) => ({
				documentId: r.document_id ?? String(r.user_plus_lesson_id).slice(prefix.length),
				isCompleted: Boolean(r.is_completed),
			})),
	});
}
