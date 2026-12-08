import { error, json, requireMember } from "@/server/http";

/** The signed-in member (Strapi's GET /api/users/me). */
export async function GET(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const { onaySurumu: _v, onayTarihi: _t, ...user } = member;
	return json(user);
}
