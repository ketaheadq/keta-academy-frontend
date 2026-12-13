import { decodeSlug } from "@/lib/utils";
import { parseAnswers, scoreExam } from "@/server/deneme/scoring";
import { publishedDeneme, saveResult } from "@/server/deneme/service";
import { videoSolutions } from "@/server/deneme/video";
import { body, currentMember, error, json } from "@/server/http";

/**
 * Scores a finished exam. No sign-up needed: the result is tied to an anonymous session id,
 * and also to the member's account when they are signed in (so they see it on any device).
 */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
	const deneme = await publishedDeneme({ slug: decodeSlug((await params).slug) });
	if (!deneme) return error(404, "Not Found");
	const questions = deneme.sorular;
	const input = await body<Record<string, unknown>>(request);
	const answers = parseAnswers(input.cevaplar, questions.length);
	if (!answers) return error(400, "cevaplar geçersiz");
	const sureSaniye =
		Number.isInteger(input.sureSaniye) && (input.sureSaniye as number) >= 0
			? (input.sureSaniye as number)
			: null;
	const utm =
		input.utm && typeof input.utm === "object" && !Array.isArray(input.utm) ? input.utm : null;
	const member = await currentMember(request);

	const score = scoreExam(questions, answers);
	const sonucAnahtari = await saveResult(deneme, score, {
		cevaplar: answers,
		kaynak: typeof input.kaynak === "string" ? input.kaynak.slice(0, 100) : "dogrudan",
		utm,
		oturumId: typeof input.oturumId === "string" ? input.oturumId.slice(0, 64) : null,
		sureSaniye,
		kullanici: member?.id ?? null,
	});
	return json({
		data: {
			sonucAnahtari,
			dogru: score.dogru,
			yanlis: score.yanlis,
			bos: score.bos,
			net: score.net,
			soruSayisi: score.soruSayisi,
			// Names only: the per-topic percentages are in the report (locked until a number is given).
			konular: score.konular.filter((k) => k.slug !== "diger").map((k) => k.ad),
			// Only now: during the exam a video solution would give the answers away.
			videoCozumler: videoSolutions(questions),
		},
	});
}
