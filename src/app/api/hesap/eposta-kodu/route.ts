import { callerIp, confirmCode, sendCode } from "@/server/eposta-kodu";
import { body, error, json, requireMember } from "@/server/http";
import { isDemoMember } from "@/server/members";

/** 409, not 403: the app takes 403 as an expired session and signs the member out. */
const demoRefusal = () => error(409, "Demo hesabında bu ayar kapalı.");

/**
 * POST /api/hesap/eposta-kodu → { eposta }: e-mails a code to the account's own address, to
 * verify it. (A code for a new address is sent by PUT /api/hesap { email, password }.)
 */
export async function POST(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	if (isDemoMember(member)) return demoRefusal();
	if (member.epostaDogrulandi) return error(409, "E-posta adresin zaten doğrulanmış.");
	const refusal = await sendCode(member, member.email.toLowerCase(), callerIp(request));
	if (refusal) return error(refusal.status, refusal.message);
	return json({ eposta: member.email });
}

/**
 * PUT /api/hesap/eposta-kodu { kod } → { email, epostaDogrulandi: true }: the member's newest
 * code. It verifies the account's address, or moves the account to the address it was sent to.
 */
export async function PUT(request: Request) {
	const { member, response } = await requireMember(request);
	if (!member) return response ?? error(401, "Unauthorized");
	if (isDemoMember(member)) return demoRefusal();
	const { kod } = await body<{ kod?: unknown }>(request);
	const result = await confirmCode(member, kod);
	if ("status" in result) return error(result.status, result.message);
	return json({ email: result.email, epostaDogrulandi: true });
}
