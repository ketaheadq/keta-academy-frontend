import { body, json } from "@/server/http";

/** Accounts no longer need e-mail confirmation; kept so older clients get a normal answer. */
export async function POST(request: Request) {
	const { email } = await body<{ email?: string }>(request);
	return json({ email: email ?? null, sent: true });
}
