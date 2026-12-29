import { usernameProblem } from "@/lib/account";
import { db } from "@/server/db";
import { body, error, json, requireMember } from "@/server/http";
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
		provider: member.provider,
		sifreVar: Boolean(row?.sifre_var),
		demo: isDemoMember(member),
		createdAt: member.createdAt,
		sinif: member.sinif,
		hedef: member.hedef,
	});
}

/** PUT /api/hesap { username } → { username }. */
export async function PUT(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	if (isDemoMember(member)) return demoRefusal();
	const input = await body<{ username?: unknown }>(request);
	const username = typeof input.username === "string" ? input.username.trim() : "";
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
		// Someone took the name between the check and the update (the column is unique).
		if ((cause as { code?: string }).code === "23505") return taken();
		throw cause;
	}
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
