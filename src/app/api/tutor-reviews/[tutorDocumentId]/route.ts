import { revalidatePath } from "next/cache";
import { EMPTY_RATING } from "@/lib/cms";
import { db } from "@/server/db";
import { error, json, requireMember } from "@/server/http";

type Params = { params: Promise<{ tutorDocumentId: string }> };

/**
 * Reviews are closed: they could not be tied to a paid lesson, so none are shown and no new ones
 * are taken. The stored ones stay in tutor_reviews, and a member can still delete their own. The
 * endpoints stay because released mobile apps call them.
 */
export function GET() {
	return json({ data: [], meta: EMPTY_RATING });
}

/** 409, not 403: the app takes 403 as an expired session and signs the member out. */
export function PUT() {
	return error(409, "Değerlendirmeler şu an kapalı.");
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
