"use server";

import type { StrapiAuthResponse } from "@/lib/auth";

/**
 * Signs in to the demo learner account on the server, so its password stays in the server's
 * environment (DEMO_LOGIN_EMAIL, DEMO_LOGIN_PASSWORD) and never reaches the browser bundle.
 * Returns null when the demo login is turned off, not configured, or Strapi refuses it.
 */
export async function demoSignIn(): Promise<StrapiAuthResponse | null> {
	if (process.env.NEXT_PUBLIC_KETA_DEMO_LOGIN !== "true") return null;

	const identifier = process.env.DEMO_LOGIN_EMAIL;
	const password = process.env.DEMO_LOGIN_PASSWORD;
	const strapiUrl = process.env.STRAPI_INTERNAL_URL || process.env.NEXT_PUBLIC_STRAPI_URL;
	if (!identifier || !password || !strapiUrl) return null;

	try {
		const response = await fetch(`${strapiUrl}/api/auth/local`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ identifier, password }),
			cache: "no-store",
		});
		if (!response.ok) return null;
		const { jwt, user }: StrapiAuthResponse = await response.json();
		return { jwt, user };
	} catch {
		return null;
	}
}
