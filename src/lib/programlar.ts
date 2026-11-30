import { fetchStrapiData, getContactPage } from "@/lib/strapi";

/**
 * Group lessons, packages and camps shown on /programlar.
 *
 * Everything on the page is edited in Strapi: "Ders Programı" (one entry per program)
 * and "Programlar Sayfası" (headings, deneme box, FAQ). When the panel is empty or
 * unreachable the page falls back to the defaults below, so it never renders blank.
 */

export type Kademe = "ortaokul" | "lise";
export type Sinav =
	| "lgs"
	| "ortaokul"
	| "tyt"
	| "ayt_sayisal"
	| "ayt_esit_agirlik"
	| "ayt_sozel"
	| "genel";
export type ProgramTuru = "tek_ders" | "paket" | "kamp";

export type DersSaati = { ders: string; haftalikSaat: number };

export type DersProgrami = {
	id: string | number;
	ad: string;
	slug: string | null;
	kademe: Kademe;
	sinav: Sinav;
	tur: ProgramTuru;
	aciklama: string | null;
	dersler: DersSaati[];
	/** Set for camps (a one-off price for N weeks); empty means a monthly price. */
	sureHafta: number | null;
	fiyat: number;
	eskiFiyat: number | null;
	minKisi: number | null;
	maxKisi: number | null;
	/** One item per line in the panel. */
	ozellikler: string[];
	etiket: string | null;
	oneCikan: boolean;
};

export type Sss = { soru: string; cevap: string };

export type ProgramlarSayfasi = {
	baslik: string;
	aciklama: string;
	denemeBaslik: string;
	denemeMetni: string;
	denemeButonYazisi: string;
	denemeLinki: string;
	ozelDersBaslik: string;
	ozelDersMetni: string;
	/** Program WhatsApp buttons use this number, else the contact page's phone. */
	telefon: string | null;
	sss: Sss[];
};

export const SINAV_ADI: Record<Sinav, string> = {
	lgs: "LGS",
	ortaokul: "Ortaokul",
	tyt: "TYT",
	ayt_sayisal: "AYT Sayısal",
	ayt_esit_agirlik: "AYT Eşit Ağırlık",
	ayt_sozel: "AYT Sözel",
	genel: "Genel",
};

export const TUR_ADI: Record<ProgramTuru, string> = {
	tek_ders: "Tek ders",
	paket: "Paket",
	kamp: "Kamp",
};

/** A month is counted as 4 weeks everywhere on the page. */
export const AYDAKI_HAFTA = 4;

export function haftalikToplamSaat(program: Pick<DersProgrami, "dersler">): number {
	return program.dersler.reduce((sum, d) => sum + (d.haftalikSaat || 0), 0);
}

/** Lessons the price pays for: the whole camp, or one month of a monthly program. */
export function toplamDersSayisi(program: Pick<DersProgrami, "dersler" | "sureHafta">): number {
	return haftalikToplamSaat(program) * (program.sureHafta ?? AYDAKI_HAFTA);
}

export function dersBasiFiyat(program: DersProgrami): number | null {
	const dersSayisi = toplamDersSayisi(program);
	return dersSayisi > 0 ? Math.round(program.fiyat / dersSayisi) : null;
}

export function formatTL(value: number): string {
	return `${new Intl.NumberFormat("tr-TR").format(value)} TL`;
}

export function programWhatsappMessage(program: Pick<DersProgrami, "ad">) {
	return `Merhaba, KetaLearn'deki "${program.ad}" programı hakkında bilgi almak istiyorum.`;
}

// ─── Defaults (shown until the panel has entries) ─────────────────────────────

const LISE_PAKET_OZELLIK = [
	"4–6 kişilik sınıflar",
	"Ayda 1 deneme ve konu bazlı rapor",
	"Veliye aylık gelişim özeti",
];
const ORTAOKUL_PAKET_OZELLIK = [
	"4–6 kişilik sınıflar",
	"Ayda 1 LGS denemesi ve konu bazlı rapor",
	"Veliye aylık gelişim özeti",
];

export const VARSAYILAN_PROGRAMLAR: DersProgrami[] = [
	{
		id: "ayt-sayisal-paketi",
		ad: "AYT Sayısal Paketi",
		slug: "ayt-sayisal-paketi",
		kademe: "lise",
		sinav: "ayt_sayisal",
		tur: "paket",
		aciklama: "Sayısal öğrencisi için matematik, fizik, kimya ve biyoloji bir arada.",
		dersler: [
			{ ders: "Matematik", haftalikSaat: 2 },
			{ ders: "Fizik", haftalikSaat: 1 },
			{ ders: "Kimya", haftalikSaat: 1 },
			{ ders: "Biyoloji", haftalikSaat: 1 },
		],
		sureHafta: null,
		fiyat: 6750,
		eskiFiyat: 7500,
		minKisi: 5,
		maxKisi: 6,
		ozellikler: LISE_PAKET_OZELLIK,
		etiket: "En çok tercih edilen",
		oneCikan: true,
	},
	{
		id: "ayt-ea-paketi",
		ad: "AYT Eşit Ağırlık Paketi",
		slug: "ayt-ea-paketi",
		kademe: "lise",
		sinav: "ayt_esit_agirlik",
		tur: "paket",
		aciklama: "Matematik ve edebiyat-sosyal dersleri tek programda.",
		dersler: [
			{ ders: "Matematik", haftalikSaat: 2 },
			{ ders: "Edebiyat", haftalikSaat: 1 },
			{ ders: "Tarih", haftalikSaat: 1 },
			{ ders: "Coğrafya", haftalikSaat: 1 },
		],
		sureHafta: null,
		fiyat: 6750,
		eskiFiyat: 7500,
		minKisi: 5,
		maxKisi: 6,
		ozellikler: LISE_PAKET_OZELLIK,
		etiket: null,
		oneCikan: false,
	},
	{
		id: "tyt-paketi",
		ad: "TYT Paketi",
		slug: "tyt-paketi",
		kademe: "lise",
		sinav: "tyt",
		tur: "paket",
		aciklama: "TYT'nin temeli: matematik, Türkçe ve fen.",
		dersler: [
			{ ders: "Matematik", haftalikSaat: 2 },
			{ ders: "Türkçe", haftalikSaat: 1 },
			{ ders: "Fen Bilimleri", haftalikSaat: 1 },
		],
		sureHafta: null,
		fiyat: 5400,
		eskiFiyat: 6000,
		minKisi: 5,
		maxKisi: 6,
		ozellikler: LISE_PAKET_OZELLIK,
		etiket: null,
		oneCikan: false,
	},
	{
		id: "lise-matematik",
		ad: "Matematik (TYT-AYT)",
		slug: "lise-matematik",
		kademe: "lise",
		sinav: "genel",
		tur: "tek_ders",
		aciklama: "Sadece matematiğe ağırlık vermek isteyenler için haftada 2 ders.",
		dersler: [{ ders: "Matematik", haftalikSaat: 2 }],
		sureHafta: null,
		fiyat: 3000,
		eskiFiyat: null,
		minKisi: 4,
		maxKisi: 6,
		ozellikler: ["4–6 kişilik sınıflar", "Konu sonu mini testler"],
		etiket: null,
		oneCikan: false,
	},
	{
		id: "lise-tek-ders",
		ad: "Tek Ders (Fizik, Kimya, Biyoloji…)",
		slug: "lise-tek-ders",
		kademe: "lise",
		sinav: "genel",
		tur: "tek_ders",
		aciklama: "Eksik olduğunuz tek derse haftada 1 saat.",
		dersler: [{ ders: "Seçtiğiniz ders", haftalikSaat: 1 }],
		sureHafta: null,
		fiyat: 1500,
		eskiFiyat: null,
		minKisi: 4,
		maxKisi: 6,
		ozellikler: ["4–6 kişilik sınıflar", "Dilediğiniz ay bırakabilirsiniz"],
		etiket: null,
		oneCikan: false,
	},
	{
		id: "lise-matematik-kampi",
		ad: "Matematik Kampı",
		slug: "lise-matematik-kampi",
		kademe: "lise",
		sinav: "genel",
		tur: "kamp",
		aciklama: "4 haftada yoğun tekrar: haftada 3 ders, en çok çıkan konular.",
		dersler: [{ ders: "Matematik", haftalikSaat: 3 }],
		sureHafta: 4,
		fiyat: 4500,
		eskiFiyat: null,
		minKisi: 4,
		maxKisi: 6,
		ozellikler: ["Kamp başında ve sonunda deneme", "Önce/sonra net karşılaştırması"],
		etiket: "Tatil dönemi",
		oneCikan: false,
	},
	{
		id: "lgs-paketi",
		ad: "LGS Paketi",
		slug: "lgs-paketi",
		kademe: "ortaokul",
		sinav: "lgs",
		tur: "paket",
		aciklama: "8. sınıf için LGS'nin bütün sayısal ve sözel dersleri.",
		dersler: [
			{ ders: "Matematik", haftalikSaat: 2 },
			{ ders: "Fen Bilimleri", haftalikSaat: 2 },
			{ ders: "Türkçe", haftalikSaat: 1 },
			{ ders: "İnkılap / İngilizce", haftalikSaat: 1 },
		],
		sureHafta: null,
		fiyat: 5400,
		eskiFiyat: 6000,
		minKisi: 5,
		maxKisi: 6,
		ozellikler: ORTAOKUL_PAKET_OZELLIK,
		etiket: "LGS 2027",
		oneCikan: true,
	},
	{
		id: "ortaokul-mat-fen",
		ad: "Matematik + Fen (5–7. sınıf)",
		slug: "ortaokul-mat-fen",
		kademe: "ortaokul",
		sinav: "ortaokul",
		tur: "paket",
		aciklama: "Okulda geride kalmamak ve LGS'ye erken temel atmak için.",
		dersler: [
			{ ders: "Matematik", haftalikSaat: 2 },
			{ ders: "Fen Bilimleri", haftalikSaat: 1 },
		],
		sureHafta: null,
		fiyat: 2700,
		eskiFiyat: 3000,
		minKisi: 5,
		maxKisi: 6,
		ozellikler: ["4–6 kişilik sınıflar", "Okul sınavlarına hazırlık"],
		etiket: null,
		oneCikan: false,
	},
	{
		id: "ortaokul-tek-ders",
		ad: "Tek Ders (Ortaokul)",
		slug: "ortaokul-tek-ders",
		kademe: "ortaokul",
		sinav: "ortaokul",
		tur: "tek_ders",
		aciklama: "Matematik, fen ya da Türkçe; haftada 1 saat.",
		dersler: [{ ders: "Seçtiğiniz ders", haftalikSaat: 1 }],
		sureHafta: null,
		fiyat: 1000,
		eskiFiyat: null,
		minKisi: 4,
		maxKisi: 6,
		ozellikler: ["4–6 kişilik sınıflar", "Dilediğiniz ay bırakabilirsiniz"],
		etiket: null,
		oneCikan: false,
	},
	{
		id: "lgs-matematik-kampi",
		ad: "LGS Matematik Kampı",
		slug: "lgs-matematik-kampi",
		kademe: "ortaokul",
		sinav: "lgs",
		tur: "kamp",
		aciklama: "4 haftada LGS matematiğinin en çok çıkan konuları.",
		dersler: [{ ders: "Matematik", haftalikSaat: 3 }],
		sureHafta: 4,
		fiyat: 3000,
		eskiFiyat: null,
		minKisi: 4,
		maxKisi: 6,
		ozellikler: ["Kamp başında ve sonunda deneme", "Önce/sonra net karşılaştırması"],
		etiket: null,
		oneCikan: false,
	},
];

export const VARSAYILAN_SAYFA: ProgramlarSayfasi = {
	baslik: "Küçük sınıflarda, uygun fiyatla sınava hazırlık",
	aciklama:
		"4–6 kişilik gruplar: özel dersin ilgisi, grup dersinin fiyatı. Önce ücretsiz denemeyi çözün, size uygun programı birlikte seçelim.",
	denemeBaslik: "Hangi program size uygun? Önce ücretsiz denemeyi çözün.",
	denemeMetni:
		"Evden çözülen deneme sınavı ve konu konu eksikleri gösteren ücretsiz rapor. Raporu inceleyip sizi aynı seviyedeki bir gruba yerleştiriyoruz.",
	denemeButonYazisi: "Ücretsiz denemeyi çöz",
	denemeLinki: "/deneme-sinavlari",
	ozelDersBaslik: "Birebir çalışmak mı istiyorsunuz?",
	ozelDersMetni:
		"Uzman öğretmenlerimizle birebir özel ders: lisede ders başı 1.500 TL'den, ortaokulda 1.000 TL'den başlayan fiyatlarla.",
	telefon: null,
	sss: [
		{
			soru: "Gruplar kaç kişilik?",
			cevap:
				"En az 4, en fazla 6 öğrenci. Paket programlar 5 öğrenciye ulaşınca başlar; başlamadan önce size haber veririz.",
		},
		{
			soru: "Öğrenciler gruplara nasıl yerleşiyor?",
			cevap:
				"Ücretsiz deneme sınavının raporuna bakarak aynı seviyedeki öğrencileri aynı gruba alıyoruz. Böylece ders kimse için çok hızlı ya da çok yavaş ilerlemiyor.",
		},
		{
			soru: "Fiyatlar aylık mı?",
			cevap:
				"Tek ders ve paketler aylıktır, bir ay 4 hafta sayılır. Kamplar ise belirtilen süre için tek seferlik ücrettir.",
		},
		{
			soru: "İstediğim zaman bırakabilir miyim?",
			cevap: "Evet. Ödeme aylık; bir sonraki aya devam etmek istemezseniz yenilemezsiniz.",
		},
		{
			soru: "Nasıl kayıt oluyorum?",
			cevap:
				"Programın altındaki WhatsApp düğmesine basın. Uygun gün-saatleri ve grubun ne zaman başlayacağını oradan konuşuruz.",
		},
	],
};

// ─── Strapi ──────────────────────────────────────────────────────────────────

type StrapiDersProgrami = Omit<DersProgrami, "ozellikler" | "dersler" | "id"> & {
	id: number;
	documentId: string;
	ozellikler: string | null;
	dersler: DersSaati[] | null;
};

type StrapiProgramlarSayfasi = Partial<
	Record<Exclude<keyof ProgramlarSayfasi, "sss" | "telefon">, string | null>
> & {
	whatsappTelefonu?: string | null;
	sss?: Sss[] | null;
};

function satirlar(text: string | null | undefined): string[] {
	return (text ?? "")
		.split("\n")
		.map((line) => line.replace(/^[-•*]\s*/, "").trim())
		.filter(Boolean);
}

export async function getProgramlar(): Promise<DersProgrami[]> {
	try {
		const response = await fetchStrapiData<{ data: StrapiDersProgrami[] }>(
			"ders-programlari?filters[aktif][$eq]=true&sort[0]=sira:asc&sort[1]=fiyat:desc&populate[dersler]=true&pagination[pageSize]=100",
			{ revalidate: 300, quiet: true },
		);
		const programlar = (response.data ?? []).map((p) => ({
			...p,
			id: p.documentId ?? p.id,
			dersler: p.dersler ?? [],
			ozellikler: satirlar(p.ozellikler),
		}));
		return programlar.length ? programlar : VARSAYILAN_PROGRAMLAR;
	} catch {
		return VARSAYILAN_PROGRAMLAR;
	}
}

/** Page texts from the panel, each empty field filled from the defaults. */
export async function getProgramlarSayfasi(): Promise<ProgramlarSayfasi> {
	const [panel, contactPage] = await Promise.all([
		fetchStrapiData<{ data: StrapiProgramlarSayfasi | null }>(
			"programlar-sayfasi?populate[sss]=true",
			{ revalidate: 300, quiet: true },
		)
			.then((r) => r.data)
			.catch(() => null),
		getContactPage().catch(() => null),
	]);

	const metin = (key: Exclude<keyof ProgramlarSayfasi, "sss" | "telefon">) =>
		panel?.[key]?.trim() || VARSAYILAN_SAYFA[key];

	return {
		baslik: metin("baslik"),
		aciklama: metin("aciklama"),
		denemeBaslik: metin("denemeBaslik"),
		denemeMetni: metin("denemeMetni"),
		denemeButonYazisi: metin("denemeButonYazisi"),
		denemeLinki: metin("denemeLinki"),
		ozelDersBaslik: metin("ozelDersBaslik"),
		ozelDersMetni: metin("ozelDersMetni"),
		telefon: panel?.whatsappTelefonu?.trim() || contactPage?.phone || null,
		sss: panel?.sss?.length ? panel.sss : VARSAYILAN_SAYFA.sss,
	};
}
