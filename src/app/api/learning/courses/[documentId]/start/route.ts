import { db } from "@/server/db";
import { error, json, requireMember } from "@/server/http";

/** Records that the member started a course (idempotent; never downgrades a completed course). */
export async function POST(
	request: Request,
	{ params }: { params: Promise<{ documentId: string }> },
) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const { documentId } = await params;
	const sql = db();
	const [course] =
		await sql`select id from courses where document_id = ${documentId} and published_at is not null`;
	if (!course) return error(404, "Not Found");
	const [row] = await sql`insert into user_course_progresses ${sql({
		user_plus_course_id: `${member.id}_${documentId}`,
		learner_id: member.id,
		course_id: course.id,
		course_status: "in_progress",
	})} on conflict (user_plus_course_id) do update set
		course_status = case when user_course_progresses.course_status = 'not_started' then 'in_progress'
			else user_course_progresses.course_status end
	returning course_status`;
	return json({ data: { documentId, status: row.course_status } });
}
