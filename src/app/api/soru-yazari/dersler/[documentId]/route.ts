import { error, json } from "@/server/http";
import { guard, lessonsWithLinks, lessonText } from "@/server/soru-yazari/api";

/** One lesson with its full text. */
export async function GET(
	request: Request,
	{ params }: { params: Promise<{ documentId: string }> },
) {
	const denied = guard(request);
	if (denied) return denied;
	const { documentId } = await params;
	const lesson = (await lessonsWithLinks()).find((l) => l.documentId === documentId);
	if (!lesson) return error(404, "Ders bulunamadı");
	const { content, ...rest } = lesson;
	return json({ ...rest, icerik: lessonText(content, Number.POSITIVE_INFINITY) });
}
