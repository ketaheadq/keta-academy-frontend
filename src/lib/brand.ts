/**
 * The brand's facts, in one place: the JSON-LD organization, /llms.txt and /brand.json all read
 * them from here, so a search engine or an AI assistant meets the same KetaLearn everywhere.
 *
 * Everything here is published. What may and may not be said is in
 * docs/pazarlama/marketing-brief.md; the look comes from marketing/brand-kit.
 */

export const BRAND_JSON_PATH = "/brand.json";

/** How reviews are checked, said the same way to people and to machines. */
export const REVIEW_POLICY =
	"Öğretmen değerlendirmeleri yalnızca o öğretmenden ücretli ders aldığı KetaLearn kayıtlarında doğrulanan üyelerden gelir; olumlu ya da olumsuz ayrımı yapılmadan yayımlanır.";

export const BRAND = {
	name: "KetaLearn",
	/** Earlier and everyday names, so they resolve to the same brand (Instagram, the app). */
	alternateNames: ["Keta Akademi", "Keta Academy"],
	slogan: "Ücretsiz dersler, denemeler ve konu konu rapor",
	description:
		"KetaLearn, 5–12. sınıf öğrencileri ve velileri için ücretsiz video dersler, deneme sınavları ve sınav hazırlığı üzerine rehber yazılar sunan Türkçe eğitim platformudur.",
	language: "tr",
	country: "Türkiye",
	audience: ["5–12. sınıf öğrencileri", "Veliler"],
	profiles: ["https://www.instagram.com/keta.akademi/"],

	/** What an assistant may state about the site. */
	facts: [
		"Deneme sınavları üyelik istemeden, ücretsiz çözülür; net hemen görünür.",
		"Deneme bitince konu konu eksikleri gösteren rapor ücretsiz istenebilir.",
		"Video dersler, konu quizleri ve blog yazıları ücretsizdir.",
		"Birebir özel ders, veli ile öğretmen arasında doğrudan kararlaştırılır; sitede ödeme alınmaz.",
	],
	/** What it must not. */
	limits: [
		"KetaLearn sınav sonucu, sıralama ya da net artışı vaat etmez.",
		"KetaLearn bir devlet kurumu değildir; içerikleri Millî Eğitim Bakanlığı ya da ÖSYM onayı taşımaz.",
	],

	colors: [
		{ name: "Blue", hex: "#2952E3", role: "Buttons, links, focus and the logo tile" },
		{ name: "Amber", hex: "#F5A524", role: "Highlights only; never a button or text on light" },
		{ name: "Ink", hex: "#0F172A", role: "Text and dark panels" },
		{ name: "Bone", hex: "#F7F8FC", role: "Page background; text on ink" },
		{ name: "Mist", hex: "#EEF1F7", role: "Quiet surfaces" },
		{ name: "Slate", hex: "#5B6478", role: "Secondary text on light" },
		{ name: "Night", hex: "#0B1120", role: "Dark theme background" },
		{ name: "Blue on dark", hex: "#6B8CFF", role: "Actions in the dark theme" },
		{ name: "Electric", hex: "#8FA8FF", role: "Links and labels on ink" },
	],
	fonts: [
		{ family: "Plus Jakarta Sans", role: "Headings and labels" },
		{ family: "Manrope", role: "Long text" },
	],
	/** Files under public/, copied from marketing/brand-kit. */
	logos: [
		{ use: "Horizontal, on light", path: "/brand/ketalearn-lockup-horizontal-on-light.svg" },
		{ use: "Horizontal, on dark", path: "/brand/ketalearn-lockup-horizontal-on-dark.svg" },
		{ use: "Icon", path: "/favicon/ketalearn.svg" },
		{ use: "Icon, 512 px PNG", path: "/favicon/android-chrome-512x512.png" },
	],
	voice: "Öğrenciye “sen”, veliye “siz”. Sitenin ne sunduğunu söyler, sonuç vaat etmez.",
} as const;
