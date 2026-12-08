import { db } from "@/server/db";
import { body, error, json, requireMember } from "@/server/http";

export async function PUT(
	request: Request,
	{ params }: { params: Promise<{ documentId: string }> },
) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const { documentId } = await params;
	const sql = db();
	const [lesson] =
		await sql`select id from lessons where document_id = ${documentId} and published_at is not null`;
	if (!lesson) return error(404, "Not Found");
	const { isCompleted } = await body<{ isCompleted?: unknown }>(request);
	if (typeof isCompleted !== "boolean") return error(400, "isCompleted must be a boolean");

	await sql`insert into lesson_progresses ${sql({
		user_plus_lesson_id: `${member.id}_${documentId}`,
		learner_id: member.id,
		lesson_id: lesson.id,
		is_completed: isCompleted,
		completed_at: isCompleted ? new Date() : null,
	})} on conflict (user_plus_lesson_id) do update set learner_id = excluded.learner_id, lesson_id = excluded.lesson_id,
		is_completed = excluded.is_completed, completed_at = excluded.completed_at, updated_at = now()`;
	return json({ data: { documentId, isCompleted } });
}
