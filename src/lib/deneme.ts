import type { CmsBlock } from "@/lib/cms";

/** Free mock exams ("deneme sınavları"): types and API calls. */

/** Browser calls go to this site's own API; server components use `deneme-server.ts`. */
const API = "/api";

export type Media = { url: string; alt: string; width?: number; height?: number } | null;

export type DenemeSummary = {
	documentId: string;
	baslik: string;
	slug: string;
	aciklama: string;
	sinavTuru: "LGS" | "TYT" | "AYT" | "Okul";
	sinif: { title: string; slug: string } | null;
	ders: { title: string; slug: string } | null;
	konular: { ad: string; slug: string }[];
	sureDakika: number;
	soruSayisi: number;
	oneCikan: boolean;
	cozenSayisi: number | null;
	SEO: {
		metaTitle: string;
		metaDescription: string;
		keywords: string | null;
		metaImage: Media;
	} | null;
	publishedAt: string;
};

/** What an exam's card and the list's filters read; the list sends no more than this to the browser. */
export type DenemeCardData = Pick<
	DenemeSummary,
	| "documentId"
	| "baslik"
	| "slug"
	| "aciklama"
	| "sinavTuru"
	| "sinif"
	| "ders"
	| "sureDakika"
	| "soruSayisi"
	| "cozenSayisi"
>;

export function toDenemeCard(deneme: DenemeSummary): DenemeCardData {
	const { documentId, baslik, slug, aciklama, sinavTuru, sinif, ders } = deneme;
	const { sureDakika, soruSayisi, cozenSayisi } = deneme;
	return {
		documentId,
		baslik,
		slug,
		aciklama,
		sinavTuru,
		sinif,
		ders,
		sureDakika,
		soruSayisi,
		cozenSayisi,
	};
}

type Soru = {
	no: number;
	metin: CmsBlock[];
	gorsel: Media;
	secenekler: { harf: string; metin: string; gorsel: Media }[];
};

/** A dated note about a question corrected after the exam was published. */
export type Duzeltme = { tarih: string; soruNo: number | null; aciklama: string };

export type DenemeDetail = DenemeSummary & { sorular: Soru[]; duzeltmeler: Duzeltme[] };

export type SonucOzeti = {
	sonucAnahtari: string;
	dogru: number;
	yanlis: number;
	bos: number;
	net: number;
	soruSayisi: number;
	/** Points the sitting earned a signed-in member; null for a guest. */
	puan?: number | null;
	konular: string[];
	/** Each question's given and right answer. Missing in a result kept from before 2026-12-29. */
	cevaplar?: { no: number; verilen: string | null; dogru: string }[];
	/** Success per topic. Missing, like the solutions, in a result kept from before 2026-12-29. */
	konuSonuclari?: { slug: string; ad: string; toplam: number; dogru: number; oran: number }[];
	/** The written solutions, for the questions that have one. */
	cozumler?: { no: number; cozum: CmsBlock[] }[];
	/** Video solutions: one for the whole exam, or one per question. */
	videoCozumler?: { deneme: string | null; sorular: { no: number; url: string }[] };
};

export type Yakinlik = "Veli" | "Ogrenci" | "Diger";

/** What the report's screens need; the report itself is a PDF (`/rapor/<key>`). */
export type RaporOzeti = {
	hazir: boolean;
	ad: string;
	yakinlik: Yakinlik;
	denemeBaslik: string;
	veliNumarasiIstenir: boolean;
};

export const SINAV_TURU_LABEL: Record<DenemeSummary["sinavTuru"], string> = {
	LGS: "LGS",
	TYT: "TYT",
	AYT: "AYT",
	Okul: "Okul sınavı",
};

export class DenemeApiError extends Error {
	constructor(
		message: string,
		readonly status: number,
	) {
		super(message);
	}
}

/**
 * POSTs to the deneme API. With a member's JWT the result is saved to their account; an expired
 * or invalid token (401) must not cost the student their exam, so the call is repeated without it.
 */
async function post<T>(path: string, body: unknown, jwt?: string | null): Promise<T> {
	const send = (token?: string | null) =>
		fetch(`${API}/${path}`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				...(token ? { Authorization: `Bearer ${token}` } : {}),
			},
			body: JSON.stringify(body),
		});
	let response = await send(jwt);
	if (jwt && response.status === 401) response = await send(null);
	const json = await response.json().catch(() => null);
	if (!response.ok) {
		throw new DenemeApiError(
			json?.error?.message || "Bir sorun oluştu, lütfen tekrar deneyin.",
			response.status,
		);
	}
	return json.data as T;
}

export function submitDeneme(
	slug: string,
	body: {
		cevaplar: Record<number, string | null>;
		oturumId: string;
		sureSaniye: number;
		kaynak: string;
		utm: Record<string, string> | null;
	},
	jwt?: string | null,
) {
	return post<SonucOzeti>(`denemeler/${encodeURIComponent(slug)}/sonuc`, body, jwt);
}

/** What can be wrong with a question ("Bu soruda hata var"). */
export const HATA_NEDENLERI = [
	{ value: "yanlis_cevap", label: "Doğru cevap yanlış ya da yok" },
	{ value: "soru_metni", label: "Soruda yazım ya da bilgi hatası var" },
	{ value: "gorsel", label: "Şekil eksik ya da yanlış" },
	{ value: "diger", label: "Başka bir sorun" },
] as const;
export type HataNedeni = (typeof HATA_NEDENLERI)[number]["value"];
export const HATA_ACIKLAMA_SINIRI = 500;

export function reportQuestion(
	slug: string,
	input: { soruNo: number; neden: HataNedeni; aciklama: string },
) {
	return post<{ gonderildi: true }>(`denemeler/${encodeURIComponent(slug)}/hata-bildirimi`, input);
}

/**
 * What a parent's number is asked for, and the marketing consent, kept apart (Ticari İleti
 * Yönetmeliği: marketing consent is separate, optional and never pre-ticked). The version is
 * stored with each request and also covers the form's privacy-notice box ("okudum ve anladım",
 * KVKK ilke kararı 2026/347); bump it whenever any of these texts changes, and keep the old text
 * in git history.
 */
export const ILETISIM_ONAY_SURUMU = "2026-12-29";
export const GORUSME_METNI =
	"Velinin numarasını yazarsan Çağlar Hoca velini arar ve raporu 15 dakikada ücretsiz birlikte değerlendirirler. Numarayı yalnızca bu görüşme için istiyoruz.";
export const PAZARLAMA_IZNI_METNI =
	"İsteğe bağlı: Özel ders önerileri ve kampanyalar için de bu numaradan aranmak, SMS ve WhatsApp mesajı almak istiyorum.";

/** One of the signed-in member's exam results (GET /denemeler/benim). */
export type MyDenemeResult = {
	denemeBaslik: string;
	denemeSlug: string | null;
	dogru: number;
	yanlis: number;
	bos: number;
	net: number;
	soruSayisi: number;
	tarih: string;
	rapor: { raporAnahtari: string; hazir: boolean } | null;
};

/** The member's own exam results, newest first. Throws on network or auth errors. */
export async function getMyDenemeResults(jwt: string): Promise<MyDenemeResult[]> {
	const response = await fetch(`${API}/denemeler/benim`, {
		headers: { Authorization: `Bearer ${jwt}` },
		cache: "no-store",
	});
	if (!response.ok) throw new DenemeApiError("Deneme sonuçları alınamadı", response.status);
	const json = await response.json();
	return (json.data ?? []) as MyDenemeResult[];
}

/** Leaves a parent's number for a call about the report: asking for the call is the consent. */
export function addParentNumber(
	raporAnahtari: string,
	input: { telefon: string; raporIzni: boolean; pazarlamaIzni: boolean; kaynak: string },
) {
	return post<{ telefon: string }>(`raporlar/${encodeURIComponent(raporAnahtari)}/veli`, {
		...input,
		aramaIzni: true,
		onaySurumu: ILETISIM_ONAY_SURUMU,
	});
}

export async function getRaporOzeti(key: string): Promise<RaporOzeti | null> {
	const response = await fetch(`${API}/raporlar/${encodeURIComponent(key)}`, {
		cache: "no-store",
	});
	if (response.status === 404) return null;
	if (!response.ok) throw new Error(`Rapor yüklenemedi (${response.status})`);
	return (await response.json()).data;
}

/**
 * The tutor who reviews the report in the free 15-minute call, as the report screen shows them:
 * public profile facts and real member reviews only.
 */
export type RaporOgretmeni = {
	name: string;
	title: string;
	/** /ozel-ders/<slug> */
	path: string;
	photo: { url: string; alt: string } | null;
	/** "Matematik", "LGS", … at most four. */
	uzmanlik: string[];
	ogrenciSayisi: number | null;
	deneyimYili: number | null;
	/** Null until the tutor has at least one review. */
	puan: { count: number; average: number } | null;
	/** Up to two recent reviews with a comment and four stars or more. */
	yorumlar: { comment: string; author: string; rating: number }[];
	/** WhatsApp number for the call: the tutor's own, else the site's. */
	phone: string | null;
};

/** The first WhatsApp message of the free report review call. */
export function raporGorusmeMesaji(ogretmen: Pick<RaporOgretmeni, "name">, denemeBaslik: string) {
	return `Merhaba ${ogretmen.name}, KetaLearn'de "${denemeBaslik}" raporumu aldım. Eksik konuları 15 dakikalık ücretsiz görüşmede birlikte değerlendirmek istiyorum. Hangi gün ve saat uygun?`;
}
