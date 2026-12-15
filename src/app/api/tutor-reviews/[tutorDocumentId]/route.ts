import { revalidatePath } from "next/cache";
import { ratingSummary } from "@/lib/content";
import { db } from "@/server/db";
import { body, error, json, requireMember } from "@/server/http";
import { claimLessonRecord, lessonRecordOf, maskName, provenReviews } from "@/server/tutor-reviews";

type Params = { params: Promise<{ tutorDocumentId: string }> };

/** Not 403: the mobile app takes that as an expired session and signs the member out. */
const NO_LESSON_RECORD = 422;

/** Public list of a tutor's proven reviews (newest first) plus the summary. */
export async function GET(_request: Request, { params }: Params) {
	const sql = db();
	const rows =
		await sql`select r.rating, r.comment, r.updated_at, u.username from ${provenReviews()}
		left join users u on u.id = r.author_id where r.tutor_document_id = ${(await params).tutorDocumentId}
		order by r.updated_at desc, r.id desc`;
	const ratings = rows.map((r) => r.rating as number);
	const average = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;
	return json({
		data: rows.slice(0, 50).map((r) => ({
			rating: r.rating,
			comment: r.comment ?? "",
			author: maskName(r.username),
			updatedAt: new Date(r.updated_at).toISOString(),
			// Always true here: a review without a paid lesson behind it is never listed.
			verified: true,
		})),
		meta: ratingSummary(ratings.length, average),
	});
}

/**
 * Creates or updates the member's review of a tutor (one per member per tutor). It needs a paid
 * lesson: the first time, `code` from the lesson record; after that the member has the record.
 */
export async function PUT(request: Request, { params }: Params) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const { tutorDocumentId } = await params;
	const { rating, comment, code } = await body<{
		rating?: unknown;
		comment?: unknown;
		code?: unknown;
	}>(request);
	if (!Number.isInteger(rating) || (rating as number) < 1 || (rating as number) > 5) {
		return error(400, "rating must be an integer between 1 and 5");
	}
	if (comment !== undefined && comment !== null && typeof comment !== "string")
		return error(400, "comment must be a string");
	const text = ((comment as string) ?? "").trim();
	if (text.length > 1000) return error(400, "comment must be at most 1000 characters");
	const sql = db();
	const [tutor] =
		await sql`select id from tutoring_profiles where document_id = ${tutorDocumentId} and published_at is not null`;
	if (!tutor) return error(404, "Not Found");
	const typedCode = typeof code === "string" ? code.trim() : "";
	const record =
		(await lessonRecordOf(member.id, tutorDocumentId)) ??
		(typedCode ? await claimLessonRecord(member.id, tutorDocumentId, typedCode) : null);
	if (!record) {
		return error(
			NO_LESSON_RECORD,
			typedCode
				? "Bu kod geçersiz ya da daha önce kullanılmış."
				: "Değerlendirme için ders sonrasında verilen kodu yazın.",
		);
	}
	await sql`insert into tutor_reviews ${sql({
		tutor_document_id: tutorDocumentId,
		rating: rating as number,
		comment: text || null,
		author_id: member.id,
		user_plus_tutor_id: `${member.id}_${tutorDocumentId}`,
		ders_kaydi_id: record,
	})} on conflict (user_plus_tutor_id) do update set rating = excluded.rating, comment = excluded.comment,
		ders_kaydi_id = excluded.ders_kaydi_id, updated_at = now()`;
	revalidatePath("/ozel-ders", "layout");
	return json({ data: { rating, comment: text } });
}

export async function DELETE(request: Request, { params }: Params) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const sql = db();
	const reviewKey = `${member.id}_${(await params).tutorDocumentId}`;
	await sql`delete from tutor_reviews where user_plus_tutor_id = ${reviewKey}`;
	revalidatePath("/ozel-ders", "layout");
	return json({ data: null });
}
