import { after } from "next/server";
import { TRIAL_SOURCE } from "@/lib/traffic-source";
import { decodeSlug } from "@/lib/utils";
import { isAdmin } from "@/server/admin/session";
import { parseAnswers, scoreExam } from "@/server/deneme/scoring";
import {
	examSolutions,
	prepareReportSafely,
	publishedDeneme,
	repeatedResult,
	saveResult,
} from "@/server/deneme/service";
import { videoSolutions } from "@/server/deneme/video";
import { body, currentMember, error, json } from "@/server/http";
import { denemePuani } from "@/server/puan";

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
	const kaynak = typeof input.kaynak === "string" ? input.kaynak.slice(0, 100) : "dogrudan";

	const score = scoreExam(questions, answers);
	const oturumId = typeof input.oturumId === "string" ? input.oturumId.slice(0, 64) : null;
	// publishedDeneme returns the exam's row with its questions; the row's own columns are untyped.
	const denemeId = Number((deneme as { id?: unknown }).id);
	const repeated = oturumId ? await repeatedResult(denemeId, oturumId, answers) : null;
	let sonucAnahtari = repeated;
	if (!sonucAnahtari) {
		const saved = await saveResult(deneme, score, {
			cevaplar: answers,
			// The team trying an exam out, not a visitor.
			kaynak: (await isAdmin().catch(() => false)) ? TRIAL_SOURCE : kaynak,
			utm,
			oturumId,
			sureSaniye,
			kullanici: member?.id ?? null,
		});
		sonucAnahtari = saved.sonucAnahtari;
		// The report opens at /rapor/<sonucAnahtari>, with nothing to fill in.
		after(() => prepareReportSafely(saved.id));
	}
	const puan = member ? await denemePuani(member.id, sonucAnahtari) : null;
	return json({
		data: {
			sonucAnahtari,
			// The points a member earned; null for a guest.
			puan,
			dogru: score.dogru,
			yanlis: score.yanlis,
			bos: score.bos,
			net: score.net,
			soruSayisi: score.soruSayisi,
			// Names only: an installed app reads this list. The site shows konuSonuclari.
			konular: score.konular.filter((k) => k.slug !== "diger").map((k) => k.ad),
			// Only now, once the exam is handed in: the answer key.
			cevaplar: score.cevaplar,
			konuSonuclari: score.konular,
			cozumler: examSolutions(questions),
			// Only now: during the exam a video solution would give the answers away.
			videoCozumler: videoSolutions(questions),
		},
	});
}
