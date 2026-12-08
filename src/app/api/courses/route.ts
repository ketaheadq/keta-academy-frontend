import { getCoursesByDocumentIds } from "@/lib/content";
import { json } from "@/server/http";

/** Published courses by documentId (?ids=a,b,c), in that order. */
export async function GET(request: Request) {
	const ids = (new URL(request.url).searchParams.get("ids") ?? "")
		.split(",")
		.filter(Boolean)
		.slice(0, 200);
	return json({ data: await getCoursesByDocumentIds(ids) });
}
