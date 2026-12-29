import { error, json, requireMember } from "@/server/http";
import { puanOzeti } from "@/server/puan";

/** GET /api/puan → the member's points, this week, streak and invitation code. */
export async function GET(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	return json({ data: await puanOzeti(member.id) });
}
