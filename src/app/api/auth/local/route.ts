import { body, error, json, toMember } from "@/server/http";
import { checkPassword, findByIdentifier, session } from "@/server/members";

/** POST /api/auth/local { identifier, password } → { jwt, user } (Strapi-compatible). */
export async function POST(request: Request) {
	const { identifier, password } = await body<{ identifier?: unknown; password?: unknown }>(
		request,
	);
	if (typeof identifier !== "string" || typeof password !== "string" || !identifier || !password) {
		return error(400, "Invalid identifier or password");
	}
	const row = await findByIdentifier(identifier);
	if (!row || !(await checkPassword(password, row.password)))
		return error(400, "Invalid identifier or password");
	if (row.blocked) return error(400, "Your account has been blocked by an administrator");
	return json(await session(toMember(row)));
}
