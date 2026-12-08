import { json } from "@/server/http";
import { guard, lessonsWithLinks, lessonText } from "@/server/soru-yazari/api";

const PAGE_LIMIT = 100;
const text = (value: string | null) => (value ?? "").trim();
const lower = (s: string) => s.toLocaleLowerCase("tr-TR");

/**
 * Lessons, filterable: ?q= (title/description), ?konu=<slug>, ?kurs=<course slug>,
 * ?konusuz=1 (lessons not linked to any topic), ?icerik=1 (lesson text, truncated).
 */
export async function GET(request: Request) {
	const denied = guard(request);
	if (denied) return denied;
	const p = new URL(request.url).searchParams;
	const q = lower(text(p.get("q")));
	const topic = text(p.get("konu"));
	const course = text(p.get("kurs"));
	const withContent = ["1", "true"].includes(p.get("icerik") ?? "");
	const untopiced = ["1", "true"].includes(p.get("konusuz") ?? "");
	const limit = Math.min(
		PAGE_LIMIT,
		Math.max(1, Number.parseInt(text(p.get("limit")) || "50", 10) || 50),
	);
	const page = Math.max(1, Number.parseInt(text(p.get("sayfa")) || "1", 10) || 1);
	const filtered = (await lessonsWithLinks()).filter((l) => {
		if (topic && !l.konular.some((t) => t.slug === topic)) return false;
		if (course && !l.kurslar.some((c) => c.slug === course)) return false;
		if (untopiced && l.konular.length) return false;
		if (q && !lower(`${l.title ?? ""} ${l.aciklama}`).includes(q)) return false;
		return true;
	});
	return json({
		toplam: filtered.length,
		sayfa: page,
		limit,
		dersler: filtered.slice((page - 1) * limit, page * limit).map(({ content, ...l }) => ({
			...l,
			...(withContent ? { icerik: lessonText(content) } : {}),
		})),
	});
}
