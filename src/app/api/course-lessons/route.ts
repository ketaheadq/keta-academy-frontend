import { getAllCourseLessons } from "@/lib/content";
import { json } from "@/server/http";

/** Every course-lesson link with its course and lesson (progress overview). */
export async function GET() {
	return json({ data: await getAllCourseLessons() });
}
