import { after } from "next/server";
import { db } from "@/server/db";
import { sendTeacherEmail } from "@/server/deneme/notify";
import { body, currentMember, error, json } from "@/server/http";

/**
 * Public contact form (/iletisim). The message is stored for the admin panel and e-mailed to
 * NOTIFY_EMAIL after the response, with the sender's address as Reply-To. A member's JWT, when
 * one is sent, links the message to their account.
 */

const KATEGORILER = {
	genel: "Genel bilgi",
	teknik_destek: "Teknik destek",
	ozel_ders: "Özel ders",
	is_birligi: "İş birliği",
	geri_bildirim: "Geri bildirim",
} as const;
type Kategori = keyof typeof KATEGORILER;

/** Max new messages per e-mail address in 24 hours (limits abuse). */
const MAX_MESSAGES_PER_EMAIL_PER_DAY = 5;
const MAX_MESAJ_LENGTH = 5000;
const MAX_KONU_LENGTH = 150;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Trimmed text with single spaces, or "" when it isn't a string. */
const text = (value: unknown): string =>
	typeof value === "string" ? value.trim().replace(/[ \t]+/g, " ") : "";

export async function POST(request: Request) {
	const input = await body<Record<string, unknown>>(request);
	// Honeypot: a hidden field people never fill in. A bot gets the usual answer; nothing is stored.
	if (text(input.website)) return json({ data: { gonderildi: true } });

	const kategori: Kategori = (Object.keys(KATEGORILER) as Kategori[]).includes(
		input.kategori as Kategori,
	)
		? (input.kategori as Kategori)
		: "genel";
	const adSoyad = text(input.adSoyad);
	if (adSoyad.length < 3 || adSoyad.length > 100) return error(400, "Adınızı ve soyadınızı girin.");
	const eposta = text(input.eposta).toLowerCase();
	if (!EMAIL_PATTERN.test(eposta) || eposta.length > 254)
		return error(400, "Geçerli bir e-posta adresi girin.");
	const telefon = text(input.telefon);
	if (telefon && !/^[+\d][\d\s()-]{6,19}$/.test(telefon))
		return error(400, "Telefon numarasını kontrol edin ya da boş bırakın.");
	const konu = text(input.konu);
	if (!konu) return error(400, "Mesajınızın konusunu yazın.");
	if (konu.length > MAX_KONU_LENGTH)
		return error(400, `Konu en fazla ${MAX_KONU_LENGTH} karakter olabilir.`);
	const mesaj = typeof input.mesaj === "string" ? input.mesaj.trim() : "";
	if (mesaj.length < 10) return error(400, "Mesajınızı biraz daha ayrıntılı yazın.");
	if (mesaj.length > MAX_MESAJ_LENGTH)
		return error(400, `Mesaj en fazla ${MAX_MESAJ_LENGTH} karakter olabilir.`);
	if (input.kvkkOnayi !== true)
		return error(400, "Devam etmek için aydınlatma metnini okuduğunuzu işaretleyin.");

	const sql = db();
	const [{ n }] = await sql`select count(*)::int as n from iletisim_mesajlari
		where eposta = ${eposta} and created_at >= now() - interval '24 hours'`;
	if (n >= MAX_MESSAGES_PER_EMAIL_PER_DAY)
		return error(429, "Bu adresten bugün yeterince mesaj gönderildi, yarın tekrar deneyin.");

	const kaynak = typeof input.kaynak === "string" ? input.kaynak.slice(0, 100) : "dogrudan";
	const member = await currentMember(request);
	const [kayit] = await sql`insert into iletisim_mesajlari ${sql({
		kategori,
		ad_soyad: adSoyad,
		eposta,
		telefon: telefon || null,
		konu,
		mesaj,
		durum: "Yeni",
		kvkk_onayi: true,
		kaynak,
		kullanici_id: member?.id ?? null,
	})} returning id`;

	after(async () => {
		const lines = [
			`Kategori: ${KATEGORILER[kategori]}`,
			`Ad soyad: ${adSoyad}`,
			`E-posta: ${eposta}`,
			`Telefon: ${telefon || "-"}`,
			`Kaynak: ${kaynak}`,
			"",
			mesaj,
			"",
			`Panelde: /admin → İletişim Mesajı #${kayit.id}`,
		];
		try {
			await sendTeacherEmail(`İletişim formu: ${konu}`, lines.join("\n"), eposta);
		} catch (e) {
			console.error(
				`[iletisim] Notification failed for message #${kayit.id}: ${(e as Error).message}`,
			);
			// Shown in the panel, so a lost e-mail doesn't mean a lost message.
			await sql`update iletisim_mesajlari set bildirim_hatasi = ${String((e as Error).message)} where id = ${kayit.id}`;
		}
	});
	return json({ data: { gonderildi: true } });
}
