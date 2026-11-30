import { fetchStrapiData, getContactPage } from "@/lib/strapi";

/**
 * Group lessons, packages and camps ("programlar"): types, API calls and display helpers.
 *
 * Programs are edited in Strapi ("Program") and are the only source of prices. The page texts
 * come from "Programlar Sayfası"; an empty field there falls back to the defaults below.
 * Terms follow GLOSSARY.md: Program, Kamp, Grup, Ders planı, Ön kayıt, Sınıf.
 */

const STRAPI_URL =
	(typeof window === "undefined" ? process.env.STRAPI_INTERNAL_URL : undefined) ||
	process.env.NEXT_PUBLIC_STRAPI_URL;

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

export type Program = {
	id: string | number;
	ad: string;
	slug: string;
	kademe: Kademe;
	sinav: Sinav;
	tur: ProgramTuru;
	aciklama: string | null;
	/** Ders planı: lessons per week, by subject. */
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
	/** Grades the program is open to. Empty fields fall back to the whole level (kademe). */
	minSinif: number | null;
	maxSinif: number | null;
	/** Camps only, "YYYY-MM-DD". A camp without a start date shows "Tarih yakında". */
	baslangicTarihi: string | null;
	sonKayitTarihi: string | null;
	updatedAt: string | null;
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

/** Version of the consent texts on the ön kayıt form, stored with every ön kayıt. */
export const ON_KAYIT_ONAY_SURUMU = "2026-12";

/** A month is counted as 4 weeks everywhere on the page. */
export const AYDAKI_HAFTA = 4;

export function haftalikToplamSaat(program: Pick<Program, "dersler">): number {
	return program.dersler.reduce((sum, d) => sum + (d.haftalikSaat || 0), 0);
}

/** Lessons the price pays for: the whole camp, or one month of a monthly program. */
export function toplamDersSayisi(program: Pick<Program, "dersler" | "sureHafta">): number {
	return haftalikToplamSaat(program) * (program.sureHafta ?? AYDAKI_HAFTA);
}

export function dersBasiFiyat(program: Program): number | null {
	const dersSayisi = toplamDersSayisi(program);
	return dersSayisi > 0 ? Math.round(program.fiyat / dersSayisi) : null;
}

export function formatTL(value: number): string {
	return `${new Intl.NumberFormat("tr-TR").format(value)} TL`;
}

export function programPath(program: Pick<Program, "slug">): string {
	return `/programlar/${program.slug}`;
}

export function programWhatsappMessage(program: Pick<Program, "ad">) {
	return `Merhaba, KetaLearn'deki "${program.ad}" programı hakkında bir sorum var.`;
}

/** "4–6 kişi", or "6 kişi" when only one bound is set. */
export function grupBuyuklugu(program: Pick<Program, "minKisi" | "maxKisi">): string | null {
	const { minKisi, maxKisi } = program;
	if (minKisi && maxKisi && minKisi !== maxKisi) return `${minKisi}–${maxKisi} kişi`;
	const tek = maxKisi ?? minKisi;
	return tek ? `${tek} kişi` : null;
}

// ─── Sınıf ───────────────────────────────────────────────────────────────────

const KADEME_SINIFLARI: Record<Kademe, [number, number]> = {
	ortaokul: [5, 8],
	lise: [9, 12],
};

/** The grades a program is open to, lowest first. */
export function programSiniflari(
	program: Pick<Program, "kademe" | "minSinif" | "maxSinif">,
): number[] {
	const [kademeMin, kademeMax] = KADEME_SINIFLARI[program.kademe];
	const a = program.minSinif ?? kademeMin;
	const b = program.maxSinif ?? kademeMax;
	const min = Math.min(a, b);
	const max = Math.max(a, b);
	return Array.from({ length: max - min + 1 }, (_, i) => min + i);
}

/** "8. sınıf" or "5–7. sınıf". */
export function sinifEtiketi(program: Pick<Program, "kademe" | "minSinif" | "maxSinif">): string {
	const siniflar = programSiniflari(program);
	const ilk = siniflar[0];
	const son = siniflar[siniflar.length - 1];
	return ilk === son ? `${ilk}. sınıf` : `${ilk}–${son}. sınıf`;
}

// ─── Kamp tarihleri ──────────────────────────────────────────────────────────

/** Today as "YYYY-MM-DD" in Turkey, comparable with the panel's date fields as plain strings. */
export function bugun(): string {
	return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
}

function utcDate(tarih: string): Date {
	const [yil, ay, gun] = tarih.split("-").map(Number);
	return new Date(Date.UTC(yil, ay - 1, gun));
}

/** The camp's last day: start + N weeks, minus a day. Null without a start date or a length. */
export function bitisTarihi(
	program: Pick<Program, "baslangicTarihi" | "sureHafta">,
): string | null {
	if (!program.baslangicTarihi || !program.sureHafta) return null;
	const son = utcDate(program.baslangicTarihi);
	son.setUTCDate(son.getUTCDate() + program.sureHafta * 7 - 1);
	return son.toISOString().slice(0, 10);
}

/** "18 Ocak", or "18 Ocak 2027" with `yil`. */
export function formatTarih(tarih: string, yil = false): string {
	return new Intl.DateTimeFormat("tr-TR", {
		day: "numeric",
		month: "long",
		...(yil ? { year: "numeric" } : {}),
		timeZone: "UTC",
	}).format(utcDate(tarih));
}

/** "18 Ocak – 14 Şubat 2027"; "Tarih yakında" until the panel has a start date. */
export function kampTarihMetni(program: Pick<Program, "baslangicTarihi" | "sureHafta">): string {
	if (!program.baslangicTarihi) return "Tarih yakında";
	const bitis = bitisTarihi(program);
	return bitis
		? `${formatTarih(program.baslangicTarihi)} – ${formatTarih(bitis, true)}`
		: `${formatTarih(program.baslangicTarihi, true)}'de başlıyor`;
}

export type KayitDurumu = "acik" | "kapandi" | "bitti";

/**
 * Whether a program takes ön kayıt on `tarih`. Only camps close: after their last registration
 * day ("kapandi"), and they leave the lists once they are over ("bitti"). The server applies
 * the same last-registration rule when the form is sent.
 */
export function kayitDurumu(
	program: Pick<Program, "tur" | "baslangicTarihi" | "sonKayitTarihi" | "sureHafta">,
	tarih: string = bugun(),
): KayitDurumu {
	if (program.tur !== "kamp") return "acik";
	const bitis = bitisTarihi(program);
	if (bitis && tarih > bitis) return "bitti";
	if (program.sonKayitTarihi && tarih > program.sonKayitTarihi) return "kapandi";
	return "acik";
}

/** Camps that take ön kayıt on `tarih`, soonest start first (undated camps last). */
export function acikKamplar(programlar: Program[], tarih: string = bugun()): Program[] {
	return programlar
		.filter((p) => p.tur === "kamp" && kayitDurumu(p, tarih) === "acik")
		.sort((a, b) => (a.baslangicTarihi ?? "9999").localeCompare(b.baslangicTarihi ?? "9999"));
}

// ─── Page text defaults (shown for every field the panel leaves empty) ───────

export const VARSAYILAN_SAYFA: ProgramlarSayfasi = {
	baslik: "Küçük gruplarla, uygun fiyatla sınava hazırlık",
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
			soru: "Nasıl ön kayıt yaptırırım?",
			cevap:
				"Programın sayfasındaki ön kayıt formunu doldurun. Bir iş günü içinde veliyi arayıp uygun gün ve saatleri, grubun ne zaman başlayacağını konuşuruz. Sorularınız için WhatsApp düğmesini de kullanabilirsiniz.",
		},
		{
			soru: "Ön kayıt ücretli mi?",
			cevap:
				"Hayır. Ön kayıt yalnızca yer ayırtma talebidir; ödeme, sizi arayıp grubu netleştirdikten sonra alınır.",
		},
	],
};

// ─── Strapi ──────────────────────────────────────────────────────────────────

type StrapiProgram = Omit<Program, "ozellikler" | "dersler" | "id" | "updatedAt"> & {
	id: number;
	documentId: string;
	ozellikler: string | null;
	dersler: DersSaati[] | null;
	updatedAt?: string | null;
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

/** Every active program, including camps that are over. Empty when Strapi isn't reachable. */
async function fetchProgramlar(): Promise<Program[]> {
	try {
		const response = await fetchStrapiData<{ data: StrapiProgram[] }>(
			"programlar?filters[aktif][$eq]=true&sort[0]=sira:asc&sort[1]=fiyat:desc&populate[dersler]=true&pagination[pageSize]=100",
			{ revalidate: 300, quiet: true },
		);
		return (response.data ?? [])
			.filter((p) => p.slug)
			.map((p) => ({
				...p,
				id: p.documentId ?? p.id,
				dersler: p.dersler ?? [],
				ozellikler: satirlar(p.ozellikler),
				minSinif: p.minSinif ?? null,
				maxSinif: p.maxSinif ?? null,
				baslangicTarihi: p.baslangicTarihi ?? null,
				sonKayitTarihi: p.sonKayitTarihi ?? null,
				updatedAt: p.updatedAt ?? null,
			}));
	} catch {
		return [];
	}
}

/** Programs for the lists: active ones, without camps that are already over. */
export async function getProgramlar(): Promise<Program[]> {
	const tarih = bugun();
	return (await fetchProgramlar()).filter((p) => kayitDurumu(p, tarih) !== "bitti");
}

/** One program by slug; a finished camp is still returned, so its link says why it is closed. */
export async function getProgram(slug: string): Promise<Program | null> {
	return (await fetchProgramlar()).find((p) => p.slug === slug) ?? null;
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

// ─── Ön kayıt ────────────────────────────────────────────────────────────────

export type OnKayitInput = {
	ogrenciAdSoyad: string;
	sinif: number;
	veliAdSoyad: string;
	/** Always the parent's mobile number. */
	telefon: string;
	mesaj: string;
	kvkkOnayi: boolean;
	aramaOnayi: boolean;
	onaySurumu: string;
	/** The newest deneme report saved on this device, so the teacher can see the level. */
	raporAnahtari?: string;
	kaynak: string;
	/** Honeypot: people never fill it. */
	website: string;
};

export type OnKayitSonucu = { telefon: string; denemeEklendi: boolean };

export class ProgramApiError extends Error {
	constructor(
		message: string,
		readonly status: number,
	) {
		super(message);
	}
}

/**
 * Sends an ön kayıt. With a member's JWT it is linked to their account; an expired token (401)
 * must not block the form, so the call is repeated without it.
 */
export async function onKayitYap(
	slug: string,
	input: OnKayitInput,
	jwt?: string | null,
): Promise<OnKayitSonucu> {
	const send = (token?: string | null) =>
		fetch(`${STRAPI_URL}/api/programlar/${encodeURIComponent(slug)}/on-kayit`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				...(token ? { Authorization: `Bearer ${token}` } : {}),
			},
			body: JSON.stringify(input),
		});
	let response = await send(jwt);
	if (jwt && response.status === 401) response = await send(null);
	const json = await response.json().catch(() => null);
	if (!response.ok) {
		throw new ProgramApiError(
			json?.error?.message || "Bir sorun oluştu, lütfen tekrar deneyin.",
			response.status,
		);
	}
	return json.data as OnKayitSonucu;
}
