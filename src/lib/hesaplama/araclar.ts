import { SHARE_CARD } from "@/lib/share-card";

/** The calculator pages under /hesaplama: one entry per page, shared by the hub, the pages and the sitemap. */

export const HESAPLAMA_BASE_PATH = "/hesaplama";

export type AracSlug =
	| "lgs-puan-hesaplama"
	| "lgs-net-hesaplama"
	| "lgs-lise-tahmini"
	| "yks-net-hesaplama"
	| "yks-puan-hesaplama"
	| "obp-hesaplama"
	| "takdir-tesekkur-hesaplama"
	| "ders-ortalamasi-hesaplama";

export interface Arac {
	slug: AracSlug;
	/** Short name for links and cards. */
	ad: string;
	/** The page's H1. */
	baslik: string;
	/** One line for cards and the page header. */
	ozet: string;
	metaTitle: string;
	metaDescription: string;
	grup: "LGS" | "YKS" | "Okul";
}

export const ARACLAR: readonly Arac[] = [
	{
		slug: "lgs-puan-hesaplama",
		ad: "LGS puan hesaplama",
		baslik: "LGS puan hesaplama",
		ozet: "Doğru ve yanlışlarını gir; netlerini ve 500 üzerinden tahmini LGS puanını hemen gör.",
		metaTitle: "LGS Puan Hesaplama 2027 – Net ve Tahmini Puan, MEB Yöntemiyle | KetaLearn",
		metaDescription:
			"LGS puan hesaplama: 6 testteki doğru ve yanlışlarını gir, netlerini ve 500 üzerinden tahmini puanını gör. MEB'in katsayıları ve 2026 sınav verileriyle, ücretsiz.",
		grup: "LGS",
	},
	{
		slug: "lgs-net-hesaplama",
		ad: "LGS net hesaplama",
		baslik: "LGS net hesaplama",
		ozet: "3 yanlış 1 doğruyu götürür: her testteki netini ve toplam netini saniyede hesapla.",
		metaTitle: "LGS Net Hesaplama – 3 Yanlış 1 Doğruyu Götürür | KetaLearn",
		metaDescription:
			"LGS net hesaplama aracı: Türkçe, matematik, fen, inkılap, din ve İngilizce doğru-yanlışlarını gir, 3 yanlış 1 doğru kuralıyla netini ve ağırlıklı netini gör.",
		grup: "LGS",
	},
	{
		slug: "lgs-lise-tahmini",
		ad: "LGS lise tahmini",
		baslik: "LGS lise tahmini: yüzdelik dilimine göre liseler",
		ozet: "Yüzdelik dilimini gir; ilindeki liselerin geçen yılki en düşük yüzdelikleriyle karşılaştır.",
		metaTitle: "Hangi Liseye Girebilirim? LGS Yüzdelik Dilimine Göre Lise Tahmini | KetaLearn",
		metaDescription:
			"LGS lise tahmini: yüzdelik dilimini gir, ilindeki fen, Anadolu, sosyal bilimler, imam hatip ve meslek liselerinin 2025 en düşük yüzdelikleriyle karşılaştır. İstanbul ve Kocaeli, İl MEM verisiyle.",
		grup: "LGS",
	},
	{
		slug: "yks-net-hesaplama",
		ad: "TYT ve AYT net hesaplama",
		baslik: "YKS net hesaplama: TYT ve AYT",
		ozet: "4 yanlış 1 doğruyu götürür: TYT ve AYT testlerinde ders ders netini hesapla.",
		metaTitle: "YKS Net Hesaplama – TYT ve AYT Net Hesaplama (4 Yanlış 1 Doğru) | KetaLearn",
		metaDescription:
			"TYT ve AYT net hesaplama: her dersteki doğru ve yanlışlarını gir, ÖSYM'nin 4 yanlış 1 doğru kuralıyla test ve ders netlerini hemen gör. Ücretsiz, kayıtsız.",
		grup: "YKS",
	},
	{
		slug: "yks-puan-hesaplama",
		ad: "YKS puan hesaplama",
		baslik: "YKS puan hesaplama: TYT, SAY, EA, SÖZ, DİL",
		ozet: "TYT ve AYT netlerinden tahmini puanlarını ve 2026'ya göre yaklaşık sıralamanı gör.",
		metaTitle: "YKS Puan Hesaplama 2027 – TYT, SAY, EA, SÖZ Puanı ve Sıralama Tahmini | KetaLearn",
		metaDescription:
			"YKS puan hesaplama: TYT, AYT ve YDT doğru-yanlışlarını gir; ÖSYM'nin yöntemi ve 2026 YKS verileriyle tahmini TYT, SAY, EA, SÖZ, DİL puanını ve yaklaşık sıralamanı gör.",
		grup: "YKS",
	},
	{
		slug: "obp-hesaplama",
		ad: "OBP hesaplama",
		baslik: "OBP hesaplama",
		ozet: "Diploma notundan Ortaöğretim Başarı Puanını ve YKS puanına katkısını hesapla.",
		metaTitle: "OBP Hesaplama – Diploma Notundan OBP ve YKS Katkısı | KetaLearn",
		metaDescription:
			"OBP hesaplama: diploma notunu gir, ÖSYM kuralıyla Ortaöğretim Başarı Puanını (diploma × 5) ve yerleştirme puanına eklenen katkıyı (× 0,12) hemen gör.",
		grup: "YKS",
	},
	{
		slug: "takdir-tesekkur-hesaplama",
		ad: "Takdir teşekkür hesaplama",
		baslik: "Takdir teşekkür hesaplama",
		ozet: "Ders puanlarını ve haftalık saatlerini gir; ağırlıklı ortalamanı ve belgeni gör.",
		metaTitle: "Takdir Teşekkür Hesaplama – Ağırlıklı Karne Ortalaması | KetaLearn",
		metaDescription:
			"Takdir teşekkür hesaplama: derslerinin puanını ve haftalık ders saatini gir, ağırlıklı ortalamanı ve takdir (85+) ya da teşekkür (70–84,99) alıp almadığını gör.",
		grup: "Okul",
	},
	{
		slug: "ders-ortalamasi-hesaplama",
		ad: "Ders ortalaması hesaplama",
		baslik: "Ders ortalaması hesaplama",
		ozet: "Yazılı, performans ve proje notlarından dönem puanını ve yıl sonu puanını bul.",
		metaTitle: "Ders Ortalaması Hesaplama – Yazılı ve Performans Notu, Yıl Sonu | KetaLearn",
		metaDescription:
			"Ders ortalaması hesaplama: yazılı, performans ve proje notlarını gir, ortaokul ve lise kurallarına göre dönem puanını, yıl sonu puanını ve dersi geçip geçmediğini gör.",
		grup: "Okul",
	},
];

export function aracPath(slug: AracSlug): string {
	return `${HESAPLAMA_BASE_PATH}/${slug}`;
}

export function getArac(slug: AracSlug): Arac {
	const arac = ARACLAR.find((item) => item.slug === slug);
	if (!arac) throw new Error(`Unknown calculator: ${slug}`);
	return arac;
}

/** Page metadata for one calculator, with its canonical address. */
export function aracMetadata(slug: AracSlug, canonical: (path: string) => string) {
	const arac = getArac(slug);
	return {
		title: arac.metaTitle,
		description: arac.metaDescription,
		alternates: { canonical: canonical(aracPath(slug)) },
		openGraph: {
			title: arac.metaTitle,
			description: arac.metaDescription,
			url: canonical(aracPath(slug)),
			images: [SHARE_CARD],
		},
	};
}
