import { error, json, publicMember, requireMember } from "@/server/http";

/** The signed-in member (GET /api/users/me). */
export async function GET(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	return json(publicMember(member));
}
