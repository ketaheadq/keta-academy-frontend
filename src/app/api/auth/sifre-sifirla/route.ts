import { PASSWORD_MIN } from "@/lib/account";
import { isEmail } from "@/lib/email";
import { db } from "@/server/db";
import { callerIp, resetPassword, sendCode } from "@/server/eposta-kodu";
import { body, error, isDemoMember, json, toMember } from "@/server/http";
import { session } from "@/server/members";

const address = (value: unknown) => (typeof value === "string" ? value.trim().toLowerCase() : "");

/**
 * POST { email } → { ok: true }: e-mails a code to the account with that address, if there is one.
 * The answer is the same when there is none, or when that member has asked too often, so it does
 * not tell whose address has an account.
 */
export async function POST(request: Request) {
	const email = address((await body<{ email?: unknown }>(request)).email);
	if (!isEmail(email)) return error(400, "Geçerli bir e-posta adresi yaz.");
	const sql = db();
	const [row] = await sql`select * from users where lower(email) = ${email}`;
	// Every visitor shares the demo learner: a new password would lock the others out.
	if (row && !row.blocked && !isDemoMember(toMember(row))) {
		const refused = await sendCode(toMember(row), email, callerIp(request), "sifre");
		if (refused?.general) return error(refused.status, refused.message);
	}
	return json({ ok: true });
}

/** PUT { email, kod, password } → { jwt, user }: sets the new password and signs the member in. */
export async function PUT(request: Request) {
	const input = await body<{ email?: unknown; kod?: unknown; password?: unknown }>(request);
	const email = address(input.email);
	if (!isEmail(email)) return error(400, "Geçerli bir e-posta adresi yaz.");
	if (typeof input.password !== "string" || input.password.length < PASSWORD_MIN)
		return error(400, `Şifre en az ${PASSWORD_MIN} karakter olmalı.`);
	const member = await resetPassword(email, input.kod, input.password);
	if ("status" in member) return error(member.status, member.message);
	return json(await session(member));
}
