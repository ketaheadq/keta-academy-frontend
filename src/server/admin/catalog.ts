import { COMPONENTS, CONTENT_TYPES } from "@/server/content/model";
import type { ComponentDef, ContentType, FieldDef } from "@/server/content/types";

/**
 * What the admin panel shows: every content type of the model under a short URL key, with a
 * Turkish name, the field used as each document's title, and a menu group.
 */

export type AdminType = {
	key: string;
	uid: string;
	label: string;
	group: string;
	singleType: boolean;
	draftAndPublish: boolean;
	titleField: string | null;
	fields: readonly FieldDef[];
};

const LABELS: Record<string, [label: string, group: string]> = {
	course: ["Kurslar", "Dersler"],
	lesson: ["Dersler (videolar)", "Dersler"],
	"course-lesson": ["Kurs–ders bağlantıları", "Dersler"],
	quiz: ["Quizler", "Dersler"],
	subject: ["Branşlar", "Dersler"],
	grade: ["Sınıflar", "Dersler"],
	konu: ["Konular (MEB)", "Dersler"],
	deneme: ["Deneme sınavları", "Denemeler"],
	"sinav-sonucu": ["Sınav sonuçları", "Denemeler"],
	"rapor-talebi": ["Rapor talepleri", "Denemeler"],
	"iletisim-mesaji": ["İletişim mesajları", "Gelen kutusu"],
	blog: ["Blog yazıları", "Sayfalar"],
	page: ["Sayfalar", "Sayfalar"],
	"page-category": ["Sayfa kategorileri", "Sayfalar"],
	video: ["Videolar", "Sayfalar"],
	"admission-score": ["Taban puanları", "Sayfalar"],
	university: ["Üniversiteler", "Sayfalar"],
	department: ["Bölümler", "Sayfalar"],
	"tutoring-profile": ["Özel ders öğretmenleri", "Özel ders"],
	"ders-kaydi": ["Ders kayıtları (ödenmiş)", "Özel ders"],
	"tutor-review": ["Öğretmen yorumları", "Özel ders"],
	"anasayfa-slayti": ["Anasayfa slaytları", "Site"],
	setting: ["Site ayarları", "Site"],
	"contact-page": ["İletişim bilgileri", "Site"],
	"privacy-policy": ["Gizlilik politikası", "Site"],
	"term-and-condition": ["Hizmet şartları", "Site"],
	user: ["Üyeler", "Üyeler"],
	"lesson-progress": ["Ders ilerlemeleri", "Üyeler"],
	"quiz-progress": ["Quiz denemeleri", "Üyeler"],
	"user-course-progress": ["Kurs ilerlemeleri", "Üyeler"],
};

export const GROUP_ORDER = [
	"Gelen kutusu",
	"Dersler",
	"Denemeler",
	"Sayfalar",
	"Özel ders",
	"Site",
	"Üyeler",
	"Diğer",
];

/** Position of a type in the menu: the order of LABELS above; unlisted types come last. */
export function menuOrder(key: string) {
	const index = Object.keys(LABELS).indexOf(key);
	return index < 0 ? Number.MAX_SAFE_INTEGER : index;
}

const TITLE_CANDIDATES = [
	"title",
	"baslik",
	"name",
	"ad",
	"adSoyad",
	"titile",
	"siteName",
	"username",
	"konu",
	"email",
	"slug",
];

/** Types whose `title` does not tell documents apart: a tutor's is their job, not their name. */
const TITLE_FIELDS: Record<string, string> = { "tutoring-profile": "name" };

function keyOf(uid: string) {
	return uid.split(".").pop() as string;
}

export const ADMIN_TYPES: AdminType[] = Object.entries(
	CONTENT_TYPES as Record<string, ContentType>,
).map(([uid, type]) => {
	const key = keyOf(uid);
	const [label, group] = LABELS[key] ?? [type.displayName, "Diğer"];
	const titleField =
		TITLE_FIELDS[key] ??
		TITLE_CANDIDATES.find((name) =>
			type.fields.some((f) => f.name === name && f.type !== "relation"),
		) ??
		null;
	return {
		key,
		uid,
		label,
		group,
		singleType: type.kind === "singleType",
		draftAndPublish: type.draftAndPublish,
		titleField,
		fields: type.fields,
	};
});

export function adminType(key: string) {
	return ADMIN_TYPES.find((t) => t.key === key) ?? null;
}

export function adminTypeByUid(uid: string) {
	return ADMIN_TYPES.find((t) => t.uid === uid) ?? null;
}

export const COMPONENT_DEFS = COMPONENTS as unknown as Record<string, ComponentDef>;

/** Field names shown more readably in forms. */
export const FIELD_LABELS: Record<string, string> = {
	title: "Başlık",
	titile: "Başlık",
	baslik: "Başlık",
	slug: "Adres (slug)",
	description: "Açıklama",
	aciklama: "Açıklama",
	content: "İçerik",
	SEO: "SEO",
	isPopular: "Popüler",
	image: "Görsel",
	thumbnail: "Kapak görseli",
	videoURL: "YouTube adresi",
	questions: "Sorular",
	sorular: "Sorular",
	options: "Şıklar",
	secenekler: "Şıklar",
	isCorrect: "Doğru cevap",
	explanation: "Açıklama (sonuçta gösterilir)",
	dogruSecenek: "Doğru şık",
	cozum: "Çözüm",
	videoCozum: "Video çözüm linki (tüm deneme tek videodaysa yalnızca 1. soruya yapıştırın)",
	metin: "Metin",
	gorsel: "Görsel",
	order: "Sıra",
	sira: "Sıra",
	aktif: "Aktif",
	text: "Metin",
	name: "Ad",
	ad: "Ad",
	adSoyad: "Ad soyad",
	telefon: "Telefon",
	eposta: "E-posta",
	email: "E-posta",
	durum: "Durum",
	mesaj: "Mesaj",
	konu: "Konu",
	konular: "Konular",
	sinif: "Sınıf",
	ders: "Ders",
	grades: "Sınıflar",
	subject: "Branş",
	subjects: "Branşlar",
	lesson: "Ders",
	course: "Kurs",
	quiz: "Quiz",
	page: "Sayfa",
	pages: "Sayfalar",
	blogs: "Bloglar",
	videos: "Videolar",
	hocaNotu: "Hoca notu (rapora eklenir)",
	aramaNotlari: "Arama notları",
	sureDakika: "Süre (dakika)",
	sinavTuru: "Sınav türü",
	oneCikan: "Öne çıkan",
	password: "Yeni şifre",
	blocked: "Engelli",
	confirmed: "Onaylı",
	username: "Kullanıcı adı",
	metaTitle: "Meta başlık",
	metaDescription: "Meta açıklama",
	keywords: "Anahtar kelimeler",
	metaImage: "Paylaşım görseli",
	attachments: "Ekler",
	dersVideolari: "Ders videoları",
	siniflar: "Sınıflar",
	ogretmen: "Öğretmen",
	dersTarihi: "Ders tarihi",
	belgeNo: "Fatura / makbuz no",
	iptal: "İptal ya da iade edildi (yorumu gizler)",
	kod: "Değerlendirme kodu (boş bırakın, kendiliğinden oluşur)",
	kullanici: "Kodu kullanan üye",
	kodKullanim: "Kodun kullanıldığı zaman",
	dersKaydi: "Ders kaydı (yoksa yorum sitede görünmez)",
};

export const fieldLabel = (name: string) =>
	FIELD_LABELS[name] ?? name.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2");
