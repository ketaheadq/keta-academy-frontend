"use server";

import type { StrapiAuthResponse } from "@/lib/auth";
import { toMember } from "@/server/http";
import { checkPassword, findByIdentifier, session } from "@/server/members";

/**
 * Signs in to the demo learner account on the server, so its password stays in the server's
 * environment (DEMO_LOGIN_EMAIL, DEMO_LOGIN_PASSWORD) and never reaches the browser bundle.
 * Returns null when the demo login is turned off, not configured, or the credentials don't match.
 */
export async function demoSignIn(): Promise<StrapiAuthResponse | null> {
	if (process.env.NEXT_PUBLIC_KETA_DEMO_LOGIN !== "true") return null;
	const identifier = process.env.DEMO_LOGIN_EMAIL;
	const password = process.env.DEMO_LOGIN_PASSWORD;
	if (!identifier || !password) return null;
	try {
		const row = await findByIdentifier(identifier);
		if (!row || row.blocked || !(await checkPassword(password, row.password))) return null;
		return (await session(toMember(row))) as unknown as StrapiAuthResponse;
	} catch {
		return null;
	}
}
