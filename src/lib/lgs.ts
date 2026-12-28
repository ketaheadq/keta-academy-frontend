import type { DenemeSummary } from "@/lib/deneme";

/** The one sentence for LGS families, on the first screen of the home and exam pages. */
export const LGS_MESAJI = {
	soru: "Çocuğunuz LGS'ye mi hazırlanıyor?",
	cevap:
		"KetaLearn'de ücretsiz deneme çözsün, neti hemen çıksın, konu raporunu size WhatsApp'tan göndersin.",
};

/** LGS exams first; the order within each group stays as it was. */
export const lgsOnce = (denemeler: DenemeSummary[]) =>
	[...denemeler].sort((a, b) => Number(b.sinavTuru === "LGS") - Number(a.sinavTuru === "LGS"));

/** Where the sentence leads. The label names the subject, so nobody expects every LGS test. */
export function lgsBaglantisi(denemeler: DenemeSummary[]) {
	const lgs = denemeler.filter((d) => d.sinavTuru === "LGS");
	if (!lgs.length) return { href: "/deneme-sinavlari", etiket: "Denemeleri gör" };
	const ders = lgs[0].ders?.title.toLocaleLowerCase("tr-TR");
	return {
		href: `/deneme-sinavlari/${lgs[0].slug}`,
		etiket: ders ? `LGS ${ders} denemesini aç` : "LGS denemesini aç",
	};
}
