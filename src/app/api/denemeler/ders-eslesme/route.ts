import { lessonExams } from "@/server/deneme/service";
import { json } from "@/server/http";

/** For lesson pages: lesson documentId → a published exam covering one of its topics. */
export async function GET(request: Request) {
	const ids = (new URL(request.url).searchParams.get("dersler") ?? "")
		.split(",")
		.map((s) => s.trim())
		.filter(Boolean);
	return json({ data: await lessonExams(ids) });
}
