import type { Slide } from "@/components/features/home/home-slider";
import { fetchStrapiData } from "@/lib/strapi";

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
	if (url.startsWith("/")) return `${process.env.NEXT_PUBLIC_STRAPI_URL ?? ""}${url}`;
	return url;
}

/** The hero cards used when no slide is set up in the panel ("Anasayfa Slaytı") yet. */
export const DEFAULT_SLIDES: Slide[] = [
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
		const response = await fetchStrapiData<{ data: StrapiSlide[] }>(
			"anasayfa-slaytlari?filters[aktif][$eq]=true&sort[0]=sira:asc&populate[gorsel][fields][0]=url&pagination[pageSize]=10",
			{ revalidate: 300 },
		);
		const slides = (response.data ?? []).map((s) => ({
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
