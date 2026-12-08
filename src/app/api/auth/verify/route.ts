import { error, json, requireMember } from "@/server/http";

export async function GET(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Invalid token");
	return json({
		message: "JWT Authentication successful",
		user: { ...member, role: "authenticated" },
		timestamp: new Date().toISOString(),
	});
}
