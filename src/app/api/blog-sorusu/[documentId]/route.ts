import { body, currentMember, error, json, requireMember } from "@/server/http";
import { blogCevapla, blogSorusu } from "@/server/puan";

type Params = { params: Promise<{ documentId: string }> };

/** GET → the surprise question at the end of a post; null when it has none. Guests don't get its text. */
export async function GET(request: Request, { params }: Params) {
	const member = await currentMember(request);
	const data = await blogSorusu((await params).documentId, member?.id ?? null);
	return json({ data }, { headers: { "Cache-Control": "no-store" } });
}

/** POST { secenek: <option id> } → whether it was right, and the points. One answer per member. */
export async function POST(request: Request, { params }: Params) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	const { secenek } = await body<{ secenek?: unknown }>(request);
	const answer = await blogCevapla((await params).documentId, member.id, secenek);
	if (answer === "yok") return error(404, "Not Found");
	if (answer === "gecersiz") return error(400, "secenek geçersiz");
	if (answer === "kapali") return error(409, "Bu soru bugün cevaplanamaz");
	return json({ data: answer });
}
