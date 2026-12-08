import { db } from "@/server/db";
import { json } from "@/server/http";

/**
 * Which published lessons each published course has: [{ id, order, course: { id }, lesson: { documentId } }].
 * Only what the progress overview needs (lib/progress-utils.ts); the full documents would be megabytes.
 */
export async function GET() {
	const sql = db();
	const rows = await sql`select cl.id, cl."order", cl.course_id, l.document_id
		from course_lessons cl
		join courses c on c.id = cl.course_id and c.published_at is not null
		join lessons l on l.id = cl.lesson_id and l.published_at is not null
		order by cl."order"`;
	return json(
		{
			data: rows.map((r) => ({
				id: r.id,
				order: r.order,
				course: { id: r.course_id },
				lesson: { documentId: r.document_id },
			})),
		},
		{ headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } },
	);
}
