import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { EPOSTA_KODU_DAKIKA } from "@/lib/account";
import { db } from "@/server/db";
import { codeEmail } from "@/server/eposta-kodu-iletisi";
import { type Member, toMember } from "@/server/http";
import { mailMember } from "@/server/mail";
import { hashPassword } from "@/server/members";

/**
 * Six-digit codes e-mailed to a member to show that an address is theirs: the account's own, or
 * the one the account is moving to ("dogrulama"), or the account's own again before a forgotten
 * password is replaced ("sifre"). A code does only what it was sent for, and of each kind the
 * newest is the one that counts. Rows stay for a day (api/cron/temizlik), because the limits
 * below count them.
 */

export type Amac = "dogrulama" | "sifre";

/** Tries at one code, the right one included. */
const MAX_TRIES = 5;
/** Between two codes for the same member. */
const WAIT_SECONDS = 60;
const PER_MEMBER_PER_HOUR = 5;
/** A school or a home shares one address, so this is far above what one person needs. */
const PER_IP_PER_HOUR = 30;
/** The mail plan sends 300 a day; nobody gets a code once the site is near that. */
const PER_DAY = 280;

/** `general`: not about this member (the site's daily limit, a failed send). */
export type Refusal = { status: number; message: string; general?: true };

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

/**
 * E-mails a new code to `eposta` (lower case) for the member. Returns why not, or null once the
 * message has left.
 */
export async function sendCode(
	member: Member,
	eposta: string,
	ip: string | null,
	amac: Amac = "dogrulama",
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
			general: true,
		};

	const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
	const [row] = await sql`insert into eposta_kodlari ${sql({
		kullanici_id: member.id,
		eposta,
		kod_ozeti: codeHash(member.id, code).toString("hex"),
		ip_ozeti: ipOzeti,
		amac,
		gecerlilik: new Date(Date.now() + EPOSTA_KODU_DAKIKA * 60 * 1000),
	})} returning id`;
	const moving = eposta !== member.email.toLowerCase();
	const addressUse = moving ? "move" : "verify";
	const use = amac === "sifre" ? "reset" : addressUse;
	try {
		await mailMember(eposta, codeEmail(code, use));
	} catch (cause) {
		// An unsent code must not count against the member's limits.
		await sql`delete from eposta_kodlari where id = ${row.id}`;
		console.error(`[eposta-kodu] The code for member #${member.id} could not be sent`, cause);
		return {
			status: 502,
			message: "Doğrulama e-postası gönderilemedi. Biraz sonra tekrar dene.",
			general: true,
		};
	}
	return null;
}

/** What is used of a row of eposta_kodlari. */
type CodeRow = { id: number; eposta: string; kod_ozeti: string; gecerlilik: Date };

const taken = { status: 409, message: "Bu e-posta adresiyle başka bir hesap var." };

/**
 * Checks what was typed against the member's newest code of that kind, counting the try. Returns
 * that code's row, or why not.
 */
async function matchCode(memberId: number, value: unknown, amac: Amac): Promise<Refusal | CodeRow> {
	const code = typeof value === "string" ? value.replace(/\s/g, "") : "";
	if (!/^\d{6}$/.test(code)) return { status: 400, message: "Kod 6 rakamdan oluşur." };
	const sql = db();
	const [newest] = await sql<CodeRow[]>`select * from eposta_kodlari
		where kullanici_id = ${memberId} and amac = ${amac} order by id desc limit 1`;
	if (!newest || new Date(newest.gecerlilik).getTime() < Date.now())
		return { status: 400, message: "Kodun süresi dolmuş. Yeni bir kod iste." };
	// Counted before the comparison, in one statement, so parallel guesses cannot get extra tries.
	const [counted] = await sql`update eposta_kodlari set deneme = deneme + 1
		where id = ${newest.id} and deneme < ${MAX_TRIES} returning id`;
	if (!counted) return { status: 429, message: "Çok fazla yanlış deneme oldu. Yeni bir kod iste." };
	if (!timingSafeEqual(Buffer.from(newest.kod_ozeti, "hex"), codeHash(memberId, code)))
		return { status: 400, message: "Kod hatalı." };
	return newest;
}

/**
 * Checks the code the member typed against their newest one. The right code verifies the
 * account's address, or moves the account to the address the code was sent to (verified by that
 * same code). Returns the account's address afterwards, or why not.
 */
export async function confirmCode(
	member: Member,
	value: unknown,
): Promise<Refusal | { email: string }> {
	const newest = await matchCode(member.id, value, "dogrulama");
	if ("status" in newest) return newest;
	const sql = db();

	const email = newest.eposta;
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
				where kullanici_id = ${member.id} and amac = 'dogrulama'`;
			return { email: moving ? email : member.email };
		});
	} catch (cause) {
		// 23505: someone took the address between the check and the update (the column is unique).
		if ((cause as { code?: string }).code === "23505") return taken;
		throw cause;
	}
}

/**
 * Replaces a forgotten password: `email` is the account's address and the code is the newest one
 * sent there for this. The code also shows the address is the member's, so it counts as verified,
 * and every session opened before now is closed. Returns the member, or why not.
 */
export async function resetPassword(
	email: string,
	value: unknown,
	password: string,
): Promise<Refusal | Member> {
	const sql = db();
	const [account] = await sql`select id, blocked from users where lower(email) = ${email}`;
	// The same answer as for a wrong code, so this does not tell whose address has an account.
	if (!account || account.blocked) return { status: 400, message: "Kod hatalı." };
	const newest = await matchCode(account.id, value, "sifre");
	if ("status" in newest) return newest;
	const hash = await hashPassword(password);
	return sql.begin(async (tx) => {
		// Whole seconds: a token's issue time has no finer grain, and the new session must count.
		const [row] = await tx`update users set password = ${hash},
				eposta_dogrulandi_at = coalesce(eposta_dogrulandi_at, now()),
				oturum_baslangici = date_trunc('second', now()), updated_at = now()
			where id = ${account.id} returning *`;
		await tx`update eposta_kodlari set gecerlilik = now() - interval '1 minute'
			where kullanici_id = ${account.id} and amac = 'sifre'`;
		return toMember(row);
	});
}
