import { db } from "@/server/db";
import { body, error, json, requireMember } from "@/server/http";
import { checkPassword, hashPassword, isDemoMember, session } from "@/server/members";

/** POST { currentPassword, password, passwordConfirmation } → { jwt, user }. */
export async function POST(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	// Every visitor shares the demo learner: a new password would lock the others out.
	if (isDemoMember(member)) return error(409, "Demo hesabında bu ayar kapalı.");
	const input = await body<{
		currentPassword?: string;
		password?: string;
		passwordConfirmation?: string;
	}>(request);
	if (!input.password || input.password.length < 6)
		return error(400, "password must be at least 6 characters");
	if (input.password !== input.passwordConfirmation) return error(400, "Passwords do not match");
	const sql = db();
	const [row] = await sql`select password from users where id = ${member.id}`;
	if (!(await checkPassword(input.currentPassword ?? "", row?.password)))
		return error(400, "The provided current password is invalid");
	await sql`update users set password = ${await hashPassword(input.password)}, updated_at = now() where id = ${member.id}`;
	return json(await session(member));
}
