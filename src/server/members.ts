import "server-only";
import bcrypt from "bcryptjs";
import { after } from "next/server";
import { db } from "@/server/db";
import { sendTeacherEmail } from "@/server/deneme/notify";
import { issueJwt, type Member, toMember } from "@/server/http";

/**
 * Member accounts (formerly Strapi's users-permissions). Passwords are bcrypt hashes, the same
 * format Strapi stored, so imported accounts keep their passwords.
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

/** Strapi-compatible sign-in response: { jwt, user }. */
export async function session(member: Member) {
	const { onaySurumu: _v, onayTarihi: _t, ...user } = member;
	return { jwt: await issueJwt(member.id), user };
}

export type NewMember = {
	username: string;
	email: string;
	password?: string | null;
	provider: "local" | "google";
	sinif?: number | null;
	hedef?: string | null;
	onaySurumu?: string | null;
};

export async function createMember(input: NewMember) {
	const sql = db();
	const onay = onaySurumu(input.onaySurumu);
	const [row] = await sql`insert into users ${sql({
		username: input.username,
		email: input.email.toLowerCase(),
		password: input.password ? await hashPassword(input.password) : null,
		provider: input.provider,
		confirmed: true,
		blocked: false,
		sinif: input.sinif ?? null,
		hedef: input.hedef ?? null,
		onay_surumu: onay,
		onay_tarihi: onay ? new Date() : null,
	})} returning *`;
	const member = toMember(row);
	notifyNewMember(member);
	return member;
}

/** Stores a newer account-text version the member agreed to (the time is always set here). */
export async function updateConsent(memberId: number, version: string | null) {
	const sql = db();
	const [row] =
		await sql`update users set onay_surumu = ${version}, onay_tarihi = now(), updated_at = now()
		where id = ${memberId} and onay_surumu is distinct from ${version} returning *`;
	return row ? toMember(row) : null;
}

const SMTP_VARS = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "NOTIFY_EMAIL"];

/** E-mails NOTIFY_EMAIL about a new member after the response; without SMTP settings nothing is sent. */
function notifyNewMember(member: Member) {
	if (SMTP_VARS.some((name) => !process.env[name])) return;
	after(async () => {
		try {
			const sql = db();
			const [{ n }] = await sql`select count(*)::int as n from users`;
			const lines = [
				`E-posta: ${member.email ?? "—"}`,
				`Kullanıcı adı: ${member.username ?? "—"}`,
				`Kayıt yöntemi: ${member.provider === "google" ? "Google" : "E-posta ve şifre"}`,
				`Hesap metni onayı: ${member.onaySurumu || "—"}`,
				`Toplam üye: ${n}`,
			];
			await sendTeacherEmail(`Yeni üye: ${member.email ?? member.username}`, lines.join("\n"));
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
