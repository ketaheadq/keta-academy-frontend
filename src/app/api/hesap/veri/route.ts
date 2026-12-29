import { error, requireMember } from "@/server/http";
import { exportMember } from "@/server/members";

/** GET /api/hesap/veri → everything stored about the signed-in member, as a JSON file. */
export async function GET(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const data = await exportMember(member);
	return new Response(JSON.stringify(data, null, "\t"), {
		headers: {
			"Content-Type": "application/json; charset=utf-8",
			"Content-Disposition": 'attachment; filename="ketalearn-verilerim.json"',
			"Cache-Control": "no-store",
		},
	});
}
