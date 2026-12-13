import { db } from "@/server/db";
import { error, json, requireMember } from "@/server/http";

/**
 * Courses the member started, most recent first. Courses with a completed lesson but no start
 * record (progress from before start records existed) are included as well.
 */
export async function GET(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const sql = db();
	const started = await sql`select c.document_id, p.course_status from user_course_progresses p
		join courses c on c.id = p.course_id where p.learner_id = ${member.id} order by p.updated_at desc, p.id desc`;
	const courses = new Map<string, string>(
		started.map((r) => [r.document_id as string, r.course_status as string]),
	);
	// starts_with, not LIKE: in a LIKE pattern "_" matches any character, so member 5's "5_%"
	// would also match the keys of members 50 to 59.
	const ownPrefix = `${member.id}_`;
	const fromLessons = await sql`select distinct c.document_id from lesson_progresses p
		join lessons l on l.id = p.lesson_id
		join course_lessons cl on cl.lesson_id = l.id join courses c on c.id = cl.course_id
		where p.is_completed and starts_with(p.user_plus_lesson_id, ${ownPrefix})`;
	for (const r of fromLessons)
		if (!courses.has(r.document_id)) courses.set(r.document_id, "in_progress");
	return json({ data: [...courses].map(([documentId, status]) => ({ documentId, status })) });
}
