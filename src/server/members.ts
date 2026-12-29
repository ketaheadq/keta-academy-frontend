import "server-only";
import bcrypt from "bcryptjs";
import { after } from "next/server";
import { db } from "@/server/db";
import { notifyTeam } from "@/server/deneme/notify";
import { issueJwt, type Member, publicMember, toMember } from "@/server/http";
import { davetEden } from "@/server/puan";

/**
 * Member accounts. Passwords are bcrypt hashes.
 */

const VERSION = /^[\w.-]{1,20}$/;

/** The account-text version ("2026-12") if it looks like one, else null. */
export function onaySurumu(value: unknown): string | null {
	return typeof value === "string" && VERSION.test(value) ? value : null;
}

export async function findByIdentifier(identifier: string) {
	const sql = db();
	const value = identifier.trim().toLowerCase();
	const [row] =
		await sql`select * from users where lower(email) = ${value} or lower(username) = ${value} limit 1`;
	return row ?? null;
}

export const checkPassword = (password: string, hash: string | null) =>
	hash ? bcrypt.compare(password, hash) : Promise.resolve(false);

export const hashPassword = (password: string) => bcrypt.hash(password, 10);

/** The sign-in response: { jwt, user }. */
export async function session(member: Member) {
	return { jwt: await issueJwt(member.id), user: publicMember(member) };
}

export type NewMember = {
	username: string;
	email: string;
	password?: string | null;
	provider: "local" | "google";
	sinif?: number | null;
	hedef?: string | null;
	onaySurumu?: string | null;
	/** The code of the invitation they came with (/davet/<kod>); an unknown one is ignored. */
	davet?: unknown;
};

export async function createMember(input: NewMember) {
	const sql = db();
	const onay = onaySurumu(input.onaySurumu);
	const inviter = await davetEden(input.davet);
	const [row] = await sql`insert into users ${sql({
		username: input.username,
		email: input.email.toLowerCase(),
		password: input.password ? await hashPassword(input.password) : null,
		provider: input.provider,
		confirmed: true,
		// Google has already shown who owns the address; a password account shows it with a code.
		eposta_dogrulandi_at: input.provider === "google" ? new Date() : null,
		blocked: false,
		sinif: input.sinif ?? null,
		hedef: input.hedef ?? null,
		onay_surumu: onay,
		onay_tarihi: onay ? new Date() : null,
		davet_eden_id: inviter,
	})} returning *`;
	const member = toMember(row);
	notifyNewMember(member);
	return member;
}

/**
 * A Google sign-in has just shown who owns this account's address, which no code had verified.
 * The account may have been opened by someone else with that address and a password of their
 * own, so the password goes and every open session is closed: from here on the account is
 * entered with Google only. Returns the member, or null when the address was already verified.
 */
export async function provenByGoogle(memberId: number) {
	const sql = db();
	// Every right-hand side reads the row as it was before this statement.
	const [row] = await sql`update users set
			eposta_dogrulandi_at = now(),
			oturum_baslangici = case when password is null then oturum_baslangici
				else date_trunc('second', now()) end,
			provider = case when password is null then provider else 'google' end,
			password = null,
			updated_at = now()
		where id = ${memberId} and eposta_dogrulandi_at is null returning *`;
	return row ? toMember(row) : null;
}

/** Stores a newer account-text version the member agreed to (the time is always set here). */
export async function updateConsent(memberId: number, version: string | null) {
	const sql = db();
	const [row] =
		await sql`update users set onay_surumu = ${version}, onay_tarihi = now(), updated_at = now()
		where id = ${memberId} and onay_surumu is distinct from ${version} returning *`;
	return row ? toMember(row) : null;
}

export { isDemoMember } from "@/server/http";

/**
 * Deletes the member and what is stored under the account: lesson, course and quiz progress,
 * points, tutor reviews, exam results with their reports, and contact-form messages. The foreign keys
 * alone would only unlink the results and the messages (`on delete set null`) and leave the
 * answers and the name in them; older progress rows carry the member only in their key
 * ("<user>_<lesson>"), so those go by key.
 *
 * Report requests stay, unlinked by their foreign keys: each holds the record of a consent to be
 * called, which the privacy notice says is kept as proof. The nightly cleanup removes them
 * within a year (api/cron/temizlik).
 */
export async function deleteMember(memberId: number) {
	const key = `${memberId}_`;
	await db().begin(async (tx) => {
		await tx`delete from sinav_sonuclari where kullanici_id = ${memberId}`;
		await tx`delete from iletisim_mesajlari where kullanici_id = ${memberId}`;
		await tx`delete from lesson_progresses
			where learner_id = ${memberId} or starts_with(user_plus_lesson_id, ${key})`;
		await tx`delete from quiz_progresses
			where learner_id = ${memberId} or starts_with(user_plus_quiz_id, ${key})`;
		await tx`delete from user_course_progresses
			where learner_id = ${memberId} or starts_with(user_plus_course_id, ${key})`;
		await tx`delete from tutor_reviews
			where author_id = ${memberId} or starts_with(user_plus_tutor_id, ${key})`;
		await tx`delete from puanlar where kullanici_id = ${memberId}`;
		await tx`delete from users where id = ${memberId}`;
	});
}

const iso = (value: unknown) => (value ? new Date(value as string).toISOString() : null);

/**
 * Everything stored about the member, for the "verilerimi indir" file: the account, what they
 * studied, their exam results, and what they wrote in the report and contact forms. Notes the
 * team keeps on a request (call notes, status) are the team's, not the member's, and stay out.
 */
export async function exportMember(member: Member) {
	const sql = db();
	const key = `${member.id}_`;
	const [
		dersler,
		konular,
		quizler,
		denemeler,
		raporTalepleri,
		mesajlar,
		degerlendirmeler,
		puanlar,
		davetler,
	] = await Promise.all([
		sql`select c.title, p.course_status, p.completed_at, p.created_at
				from user_course_progresses p left join courses c on c.id = p.course_id
				where p.learner_id = ${member.id} order by p.created_at`,
		sql`select l.title, p.is_completed, p.completed_at, p.created_at
				from lesson_progresses p left join lessons l on l.id = p.lesson_id
				where p.learner_id = ${member.id} or starts_with(p.user_plus_lesson_id, ${key})
				order by p.created_at`,
		sql`select q.title, p.quiz_status, p.score, p.result, p.completed_at, p.created_at
				from quiz_progresses p left join quizzes q on q.id = p.quiz_id
				where p.learner_id = ${member.id} order by p.created_at`,
		sql`select deneme_baslik, dogru, yanlis, bos, net, sure_saniye, cevaplar, created_at
				from sinav_sonuclari where kullanici_id = ${member.id} order by created_at`,
		sql`select ad_soyad, telefon, yakinlik, deneme_baslik, rapor_izni, arama_izni,
					pazarlama_izni, onay_surumu, created_at
				from rapor_talepleri where kullanici_id = ${member.id}
					or sinav_sonucu_id in (select id from sinav_sonuclari where kullanici_id = ${member.id})
				order by created_at`,
		sql`select kategori, ad_soyad, eposta, telefon, konu, mesaj, created_at
				from iletisim_mesajlari where kullanici_id = ${member.id} order by created_at`,
		sql`select rating, comment, created_at from tutor_reviews
				where author_id = ${member.id} order by created_at`,
		sql`select tur, puan, created_at from puanlar
				where kullanici_id = ${member.id} order by id`,
		sql`select u.davet_kodu, u.davet_eden_id is not null as davetle_geldi,
					(select count(*)::int from users f where f.davet_eden_id = u.id) as davet_ettigi
				from users u where u.id = ${member.id}`,
	]);
	return {
		hazirlanma: new Date().toISOString(),
		hesap: {
			kullaniciAdi: member.username,
			eposta: member.email,
			epostaDogrulandi: member.epostaDogrulandi,
			girisYontemi: member.provider,
			sinif: member.sinif,
			hedef: member.hedef,
			onaylananMetinSurumu: member.onaySurumu,
			onayTarihi: member.onayTarihi,
			uyelikTarihi: member.createdAt,
		},
		dersler: dersler.map((r) => ({
			ders: r.title,
			durum: r.course_status,
			baslama: iso(r.created_at),
			bitirme: iso(r.completed_at),
		})),
		konular: konular.map((r) => ({
			konu: r.title,
			tamamlandi: Boolean(r.is_completed),
			tarih: iso(r.completed_at ?? r.created_at),
		})),
		quizler: quizler.map((r) => ({
			quiz: r.title,
			durum: r.quiz_status,
			puan: r.score,
			sonuc: r.result,
			tarih: iso(r.completed_at ?? r.created_at),
		})),
		denemeler: denemeler.map((r) => ({
			deneme: r.deneme_baslik,
			dogru: r.dogru,
			yanlis: r.yanlis,
			bos: r.bos,
			net: r.net,
			sureSaniye: r.sure_saniye,
			cevaplar: r.cevaplar,
			tarih: iso(r.created_at),
		})),
		raporTalepleri: raporTalepleri.map((r) => ({
			adSoyad: r.ad_soyad,
			telefon: r.telefon,
			yakinlik: r.yakinlik,
			deneme: r.deneme_baslik,
			raporIzni: Boolean(r.rapor_izni),
			aramaIzni: Boolean(r.arama_izni),
			pazarlamaIzni: Boolean(r.pazarlama_izni),
			onaylananMetinSurumu: r.onay_surumu,
			tarih: iso(r.created_at),
		})),
		iletisimMesajlari: mesajlar.map((r) => ({
			kategori: r.kategori,
			adSoyad: r.ad_soyad,
			eposta: r.eposta,
			telefon: r.telefon,
			konu: r.konu,
			mesaj: r.mesaj,
			tarih: iso(r.created_at),
		})),
		ogretmenDegerlendirmeleri: degerlendirmeler.map((r) => ({
			puan: r.rating,
			yorum: r.comment,
			tarih: iso(r.created_at),
		})),
		puanlar: puanlar.map((r) => ({ neden: r.tur, puan: r.puan, tarih: iso(r.created_at) })),
		davet: {
			kod: davetler[0]?.davet_kodu ?? null,
			davetleGeldi: Boolean(davetler[0]?.davetle_geldi),
			davetEttigiKisiSayisi: davetler[0]?.davet_ettigi ?? 0,
		},
	};
}

const SMTP_VARS = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "NOTIFY_EMAIL"];

/** E-mails NOTIFY_EMAIL about a new member after the response; without SMTP settings nothing is sent. */
function notifyNewMember(member: Member) {
	if (SMTP_VARS.some((name) => !process.env[name])) return;
	after(async () => {
		try {
			await notifyTeam("user", member.id);
		} catch (error) {
			console.error(
				`[üyelik] Notification failed for user #${member.id}: ${(error as Error).message}`,
			);
		}
	});
}

/** A username that isn't taken yet, based on `base` (Google sign-ups use the e-mail prefix). */
export async function freeUsername(base: string) {
	const sql = db();
	const clean = base.replace(/[^\w.-]/g, "").slice(0, 30) || "uye";
	for (let i = 0; i < 50; i++) {
		const candidate = i === 0 ? clean : `${clean}${i + 1}`;
		const [taken] =
			await sql`select 1 from users where lower(username) = ${candidate.toLowerCase()}`;
		if (!taken) return candidate;
	}
	return `${clean}${Date.now()}`;
}
