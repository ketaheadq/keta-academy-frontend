import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { EPOSTA_KODU_DAKIKA } from "@/lib/account";
import { db } from "@/server/db";
import type { Member } from "@/server/http";
import { mailMember } from "@/server/mail";

/**
 * Six-digit codes e-mailed to a member to show that an address is theirs: the account's own, or
 * the one the account is moving to. The newest code is the one that counts. Rows stay for a day
 * (api/cron/temizlik), because the limits below count them.
 */

/** Tries at one code, the right one included. */
const MAX_TRIES = 5;
/** Between two codes for the same member. */
const WAIT_SECONDS = 60;
const PER_MEMBER_PER_HOUR = 5;
/** A school or a home shares one address, so this is far above what one person needs. */
const PER_IP_PER_HOUR = 30;
/** The mail plan sends 300 a day; nobody gets a code once the site is near that. */
const PER_DAY = 280;

export type Refusal = { status: number; message: string };

function keyed(text: string) {
	const secret = process.env.JWT_SECRET;
	if (!secret) throw new Error("JWT_SECRET is not set");
	return createHmac("sha256", secret).update(text).digest();
}

const codeHash = (memberId: number, code: string) => keyed(`eposta-kodu:${memberId}:${code}`);

/** The caller's IP address as the host (Vercel) reports it, or null: then no limit by place. */
export function callerIp(request: Request): string | null {
	return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
}

function message(code: string, moving: boolean) {
	return [
		"Merhaba,",
		"",
		moving
			? "KetaLearn hesabını bu e-posta adresine taşımak için kodun:"
			: "KetaLearn hesabındaki e-posta adresini doğrulamak için kodun:",
		"",
		code,
		"",
		`Kod ${EPOSTA_KODU_DAKIKA} dakika geçerli. Sitede açık olan doğrulama alanına ya da Ayarlar sayfasına yaz.`,
		"",
		moving
			? "Bu isteği sen yapmadıysan bir şey yapmana gerek yok: kod girilmezse hesap bu adrese taşınmaz."
			: "Bu hesabı sen açmadıysan bir şey yapmana gerek yok: kod girilmezse adres doğrulanmaz.",
		"",
		"KetaLearn",
	];
}

/**
 * E-mails a new code to `eposta` (lower case) for the member. Returns why not, or null once the
 * message has left.
 */
export async function sendCode(
	member: Member,
	eposta: string,
	ip: string | null,
): Promise<Refusal | null> {
	const sql = db();
	const ipOzeti = ip ? keyed(`ip:${ip}`).toString("hex") : null;
	const ago = (seconds: number) => new Date(Date.now() - seconds * 1000);
	const [sent] = await sql`select
			count(*) filter (where kullanici_id = ${member.id} and created_at > ${ago(WAIT_SECONDS)})::int as just_now,
			count(*) filter (where kullanici_id = ${member.id} and created_at > ${ago(3600)})::int as member,
			count(*) filter (where ip_ozeti = ${ipOzeti} and created_at > ${ago(3600)})::int as place,
			count(*)::int as day
		from eposta_kodlari where created_at > ${ago(24 * 3600)}`;
	if (sent.just_now) return { status: 429, message: "Yeni bir kod için bir dakika bekle." };
	if (sent.member >= PER_MEMBER_PER_HOUR || sent.place >= PER_IP_PER_HOUR)
		return { status: 429, message: "Çok fazla kod istendi. Bir saat sonra tekrar dene." };
	if (sent.day >= PER_DAY)
		return {
			status: 429,
			message: "Bugün daha fazla doğrulama e-postası gönderemiyoruz. Yarın tekrar dene.",
		};

	const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
	const [row] = await sql`insert into eposta_kodlari ${sql({
		kullanici_id: member.id,
		eposta,
		kod_ozeti: codeHash(member.id, code).toString("hex"),
		ip_ozeti: ipOzeti,
		gecerlilik: new Date(Date.now() + EPOSTA_KODU_DAKIKA * 60 * 1000),
	})} returning id`;
	const moving = eposta !== member.email.toLowerCase();
	try {
		await mailMember(
			eposta,
			moving ? "KetaLearn e-posta değişikliği kodun" : "KetaLearn e-posta doğrulama kodun",
			message(code, moving),
		);
	} catch (cause) {
		// An unsent code must not count against the member's limits.
		await sql`delete from eposta_kodlari where id = ${row.id}`;
		console.error(`[eposta-kodu] The code for member #${member.id} could not be sent`, cause);
		return {
			status: 502,
			message: "Doğrulama e-postası gönderilemedi. Biraz sonra tekrar dene.",
		};
	}
	return null;
}

const taken = { status: 409, message: "Bu e-posta adresiyle başka bir hesap var." };

/**
 * Checks the code the member typed against their newest one. The right code verifies the
 * account's address, or moves the account to the address the code was sent to (verified by that
 * same code). Returns the account's address afterwards, or why not.
 */
export async function confirmCode(
	member: Member,
	value: unknown,
): Promise<Refusal | { email: string }> {
	const code = typeof value === "string" ? value.replace(/\s/g, "") : "";
	if (!/^\d{6}$/.test(code)) return { status: 400, message: "Kod 6 rakamdan oluşur." };
	const sql = db();
	const [newest] =
		await sql`select * from eposta_kodlari where kullanici_id = ${member.id} order by id desc limit 1`;
	if (!newest || new Date(newest.gecerlilik).getTime() < Date.now())
		return { status: 400, message: "Kodun süresi dolmuş. Yeni bir kod iste." };
	// Counted before the comparison, in one statement, so parallel guesses cannot get extra tries.
	const [counted] = await sql`update eposta_kodlari set deneme = deneme + 1
		where id = ${newest.id} and deneme < ${MAX_TRIES} returning id`;
	if (!counted) return { status: 429, message: "Çok fazla yanlış deneme oldu. Yeni bir kod iste." };
	if (!timingSafeEqual(Buffer.from(newest.kod_ozeti, "hex"), codeHash(member.id, code)))
		return { status: 400, message: "Kod hatalı." };

	const email: string = newest.eposta;
	const moving = email !== member.email.toLowerCase();
	try {
		return await sql.begin(async (tx) => {
			if (moving) {
				// Sign-in looks a member up by e-mail or username, so an older username shaped like
				// this address counts as taken too.
				const [other] = await tx`select 1 from users
					where (lower(email) = ${email} or lower(username) = ${email}) and id <> ${member.id}`;
				if (other) return taken;
				await tx`update users set email = ${email}, eposta_dogrulandi_at = now(), updated_at = now()
					where id = ${member.id}`;
			} else {
				await tx`update users set eposta_dogrulandi_at = coalesce(eposta_dogrulandi_at, now()),
					updated_at = now() where id = ${member.id}`;
			}
			// Used up, but still counted by sendCode's limits.
			await tx`update eposta_kodlari set gecerlilik = now() - interval '1 minute'
				where kullanici_id = ${member.id}`;
			return { email: moving ? email : member.email };
		});
	} catch (cause) {
		// 23505: someone took the address between the check and the update (the column is unique).
		if ((cause as { code?: string }).code === "23505") return taken;
		throw cause;
	}
}
