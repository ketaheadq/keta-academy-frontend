import { db } from "@/server/db";
import { error, json, requireMember } from "@/server/http";

export async function GET(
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
	const lessons = await sql`select distinct l.document_id, q.id as quiz_id from course_lessons cl
		join lessons l on l.id = cl.lesson_id and l.published_at is not null
		left join quizzes q on q.id = l.quiz_id
		where cl.course_id = ${course.id}`;
	const lessonIds = [...new Set(lessons.map((l) => l.document_id as string))];
	const quizIds = [...new Set(lessons.flatMap((l) => (l.quiz_id ? [l.quiz_id as number] : [])))];
	const lessonKeys = lessonIds.map((id) => `${member.id}_${id}`);
	const done = lessonIds.length
		? await sql`select count(*)::int as n from lesson_progresses
			where is_completed and user_plus_lesson_id in ${sql(lessonKeys)}`
		: [{ n: 0 }];
	const completed = done[0].n as number;
	const courseKey = `${member.id}_${documentId}`;
	const [previous] =
		await sql`select course_status from user_course_progresses where user_plus_course_id = ${courseKey}`;
	let status = "not_started";
	if (lessonIds.length && completed === lessonIds.length) status = "completed";
	else if (completed || previous?.course_status === "in_progress") status = "in_progress";
	const [last] = quizIds.length
		? await sql`select result from quiz_progresses where learner_id = ${member.id} and quiz_id in ${sql(quizIds)}
			and quiz_status = 'completed' order by completed_at desc nulls last, id desc limit 1`
		: [];
	return json({
		data: {
			documentId,
			status,
			completedLessons: completed,
			totalLessons: lessonIds.length,
			lastQuizPercentage: last?.result?.percentage ?? null,
		},
	});
}
