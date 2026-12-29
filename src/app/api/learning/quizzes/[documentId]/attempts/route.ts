import { db } from "@/server/db";
import { videoSolutions } from "@/server/deneme/video";
import { body, error, json, requireMember } from "@/server/http";
import { quizPuani } from "@/server/puan";

type Option = { id: number; text: string; isCorrect?: boolean };
type Question = { id: number; options?: Option[]; explanation?: unknown; videoCozum?: unknown };

export async function GET(
	request: Request,
	{ params }: { params: Promise<{ documentId: string }> },
) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const sql = db();
	const rows =
		await sql`select p.completed_at, p.score, p.result from quiz_progresses p join quizzes q on q.id = p.quiz_id
		where p.learner_id = ${member.id} and q.document_id = ${(await params).documentId} and p.quiz_status = 'completed'
		order by p.id desc`;
	return json({
		data: rows.map((r) => ({ completedAt: r.completed_at, score: r.score, result: r.result })),
	});
}

/** Scores a quiz on the server (the answer key never reaches the browser) and stores the attempt. */
export async function POST(
	request: Request,
	{ params }: { params: Promise<{ documentId: string }> },
) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const { answers, submissionId } = await body<{
		answers?: Record<string, number>;
		submissionId?: unknown;
	}>(request);
	if (
		!answers ||
		typeof answers !== "object" ||
		Array.isArray(answers) ||
		typeof submissionId !== "string" ||
		!/^[0-9a-f-]{36}$/i.test(submissionId)
	) {
		return error(400, "Answers and a submission ID are required");
	}
	const { documentId } = await params;
	const key = `${member.id}_${documentId}_${submissionId}`;
	const sql = db();
	const outcome = await sql.begin(async (tx) => {
		await tx`select pg_advisory_xact_lock(hashtext(${key}))`;
		const [existing] =
			await tx`select result from quiz_progresses where user_plus_quiz_id = ${key}`;
		if (existing) return { result: existing.result };
		const [quiz] =
			await tx`select id, questions from quizzes where document_id = ${documentId} and published_at is not null`;
		if (!quiz) return { status: 404, message: "Not Found" };
		const questions = (quiz.questions ?? []) as Question[];
		if (!questions.length || Object.keys(answers).length !== questions.length) {
			return { status: 400, message: "Answer every quiz question" };
		}
		// Only now: during the quiz a video solution would give the answers away.
		const videos = videoSolutions(questions);
		const attempts = [];
		for (const [index, question] of questions.entries()) {
			const selected = question.options?.find((option) => option.id === answers[question.id]);
			const correct = question.options?.find((option) => option.isCorrect);
			if (!selected || !correct) return { status: 400, message: "Invalid quiz answers" };
			const isCorrect = selected.id === correct.id;
			attempts.push({
				questionId: question.id,
				selectedAnswer: selected.text,
				correctAnswer: correct.text,
				isCorrect,
				points: isCorrect ? 1 : 0,
				explanation: question.explanation ?? [],
				videoCozum: videos.sorular.find((v) => v.no === index + 1)?.url ?? null,
			});
		}
		const correctAnswers = attempts.filter((a) => a.isCorrect).length;
		const totalQuestions = attempts.length;
		const percentage = (correctAnswers / totalQuestions) * 100;
		const result = {
			attempts,
			correctAnswers,
			totalQuestions,
			percentage,
			passed: percentage >= 70,
			totalPoints: totalQuestions,
			earnedPoints: correctAnswers,
			// One video for the whole quiz (a link on the first question alone).
			videoCozum: videos.deneme,
		};
		await tx`insert into quiz_progresses ${tx({
			learner_id: member.id,
			quiz_id: quiz.id,
			user_plus_quiz_id: key,
			quiz_status: "completed",
			score: correctAnswers,
			result: tx.json(result as never),
			completed_at: new Date(),
		})}`;
		return { result };
	});
	if ("status" in outcome) return error(outcome.status as number, outcome.message as string);
	return json({ data: { ...outcome.result, puan: await quizPuani(member.id, key) } });
}
