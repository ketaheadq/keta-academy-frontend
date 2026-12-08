import type { Slide } from "@/components/features/home/home-slider";
import { findMany } from "@/server/content/repo";

type StrapiSlide = {
	id: number;
	baslik: string;
	altMetin: string | null;
	butonYazisi: string | null;
	link: string | null;
	gorsel: { url: string } | null;
};

function resolveSlideImageUrl(image: StrapiSlide["gorsel"]): string | null {
	const url = image?.url;
	if (!url) return null;
	return url;
}

/** The hero cards used when no slide is set up in the panel ("Anasayfa Slaytı") yet. */
const DEFAULT_SLIDES: Slide[] = [
	{
		id: "dersler",
		baslik: "Ders izle",
		altMetin: "Konu anlatımları ve soru çözümleri. Kaldığın yerden devam et.",
		butonYazisi: "Derslere git",
		link: "/kurslar",
	},
	{
		id: "deneme",
		baslik: "Deneme çöz",
		altMetin: "LGS ve okul sınavı denemeleri. Bitirince netini hemen gör.",
		butonYazisi: "Denemeleri gör",
		link: "/deneme-sinavlari",
	},
	{
		id: "rapor",
		baslik: "Eksiğini gör",
		altMetin: "Konu konu analiz raporu ve izlemen gereken dersler. Veliler için PDF.",
		butonYazisi: "Örnek rapora bak",
		link: "/ornek-deneme-raporu.pdf",
	},
];

export async function getHomeSlides(): Promise<Slide[]> {
	try {
		const rows = (await findMany("api::anasayfa-slayti.anasayfa-slayti", {
			where: { aktif: true },
			orderBy: "sira",
			limit: 10,
		})) as StrapiSlide[];
		const slides = rows.map((s) => ({
			id: s.id,
			baslik: s.baslik,
			altMetin: s.altMetin,
			butonYazisi: s.butonYazisi,
			link: s.link,
			gorselUrl: resolveSlideImageUrl(s.gorsel),
		}));
		return slides.length ? slides : DEFAULT_SLIDES;
	} catch {
		return DEFAULT_SLIDES;
	}
}
