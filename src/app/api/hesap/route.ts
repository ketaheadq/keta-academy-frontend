import { usernameProblem } from "@/lib/account";
import { isEmail } from "@/lib/email";
import { db } from "@/server/db";
import { callerIp, sendCode } from "@/server/eposta-kodu";
import { body, error, json, type Member, requireMember } from "@/server/http";
import { checkPassword, deleteMember, isDemoMember } from "@/server/members";

/** 409, not 403: the app takes 403 as an expired session and signs the member out. */
const demoRefusal = () => error(409, "Demo hesabında bu ayar kapalı.");

/** GET /api/hesap → the account as the settings page shows it. */
export async function GET(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const sql = db();
	const [row] =
		await sql`select password is not null as sifre_var from users where id = ${member.id}`;
	return json({
		username: member.username,
		email: member.email,
		epostaDogrulandi: member.epostaDogrulandi || isDemoMember(member),
		provider: member.provider,
		sifreVar: Boolean(row?.sifre_var),
		demo: isDemoMember(member),
		createdAt: member.createdAt,
		sinif: member.sinif,
		hedef: member.hedef,
	});
}

/**
 * PUT /api/hesap { username } → { username }, or { email, password } → { bekleyen: email }.
 *
 * A new address asks for two things: the current password, so an open session alone cannot move
 * the account, and the code e-mailed to the new address (PUT /api/hesap/eposta-kodu), so the
 * account only ever moves to an address its owner can read.
 */
export async function PUT(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	if (isDemoMember(member)) return demoRefusal();
	const input = await body<{ username?: unknown; email?: unknown; password?: unknown }>(request);
	return "email" in input
		? changeEmail(member, input, callerIp(request))
		: rename(member, input.username);
}

/** 23505: someone took the value between the check and the update (both columns are unique). */
const isDuplicate = (cause: unknown) => (cause as { code?: string }).code === "23505";

async function rename(member: Member, value: unknown) {
	const username = typeof value === "string" ? value.trim() : "";
	const problem = usernameProblem(username);
	if (problem) return error(400, problem);
	const sql = db();
	const taken = () => error(409, "Bu kullanıcı adı alınmış. Başka bir ad dene.");
	const [other] =
		await sql`select 1 from users where lower(username) = ${username.toLowerCase()} and id <> ${member.id}`;
	if (other) return taken();
	try {
		const [row] =
			await sql`update users set username = ${username}, updated_at = now() where id = ${member.id} returning username`;
		return json({ username: row.username });
	} catch (cause) {
		if (isDuplicate(cause)) return taken();
		throw cause;
	}
}

async function changeEmail(
	member: Member,
	input: { email?: unknown; password?: unknown },
	ip: string | null,
) {
	const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
	if (!isEmail(email)) return error(400, "Geçerli bir e-posta adresi yaz.");
	const sql = db();
	const [row] = await sql`select password from users where id = ${member.id}`;
	// Google sign-in finds the account by its Google address: a different one here would make
	// the next sign-in open a new, empty account.
	if (!row?.password)
		return error(409, "Google ile giriş yapılan hesabın e-posta adresi değiştirilemez.");
	const password = typeof input.password === "string" ? input.password : "";
	if (!(await checkPassword(password, row.password))) return error(400, "Şifre hatalı.");
	if (email === member.email.toLowerCase()) return error(400, "Bu zaten hesabının e-posta adresi.");
	// Sign-in looks a member up by e-mail or username, so an older username shaped like this
	// address counts as taken too. Checked again when the code is confirmed.
	const [other] =
		await sql`select 1 from users where (lower(email) = ${email} or lower(username) = ${email}) and id <> ${member.id}`;
	if (other) return error(409, "Bu e-posta adresiyle başka bir hesap var.");
	const refusal = await sendCode(member, email, ip);
	if (refusal) return error(refusal.status, refusal.message);
	return json({ bekleyen: email });
}

/**
 * DELETE /api/hesap { password } or { onay: "<the account's e-mail>" } → deletes the account and
 * everything stored under it (see deleteMember). An account with a password must send it; one
 * made with Google has none, so the member types the account's e-mail address instead.
 */
export async function DELETE(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	if (isDemoMember(member)) return demoRefusal();
	const input = await body<{ password?: unknown; onay?: unknown }>(request);
	const sql = db();
	const [row] = await sql`select password from users where id = ${member.id}`;
	if (row?.password) {
		const password = typeof input.password === "string" ? input.password : "";
		if (!(await checkPassword(password, row.password))) return error(400, "Şifre hatalı.");
	} else {
		const onay = typeof input.onay === "string" ? input.onay.trim().toLowerCase() : "";
		if (onay !== member.email.toLowerCase())
			return error(400, "E-posta adresi hesabınla eşleşmiyor.");
	}
	await deleteMember(member.id);
	console.info(`[üyelik] Member #${member.id} deleted their account`);
	return json({ data: null });
}
