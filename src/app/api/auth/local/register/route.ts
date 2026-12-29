import { isEmail } from "@/lib/email";
import { db } from "@/server/db";
import { body, error, json } from "@/server/http";
import { createMember, session } from "@/server/members";

/**
 * POST /api/auth/local/register { username, email, password, sinif?, hedef?, onaySurumu?, davet? }
 * → { jwt, user }. Accounts are active right away (no e-mail confirmation step).
 */
export async function POST(request: Request) {
	const input = await body<Record<string, unknown>>(request);
	const username = typeof input.username === "string" ? input.username.trim() : "";
	const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
	const password = typeof input.password === "string" ? input.password : "";
	if (username.length < 3) return error(400, "username must be at least 3 characters");
	if (!isEmail(email)) return error(400, "email must be a valid email");
	if (password.length < 6) return error(400, "password must be at least 6 characters");
	const sinif = input.sinif == null ? null : Number(input.sinif);
	if (sinif !== null && !(Number.isInteger(sinif) && sinif >= 5 && sinif <= 12))
		return error(400, "Invalid sinif");
	// Anything but a string becomes "", which is not a valid hedef and is rejected below.
	const hedefText = typeof input.hedef === "string" ? input.hedef : "";
	const hedef = input.hedef == null ? null : hedefText;
	if (hedef !== null && !["okul", "lgs", "yks"].includes(hedef)) return error(400, "Invalid hedef");

	const sql = db();
	const [taken] =
		await sql`select 1 from users where lower(email) = ${email} or lower(username) = ${username.toLowerCase()}`;
	if (taken) return error(400, "Email or Username are already taken");
	const member = await createMember({
		username,
		email,
		password,
		provider: "local",
		sinif,
		hedef,
		onaySurumu: input.onaySurumu as string | null,
		davet: input.davet,
	});
	return json(await session(member));
}
