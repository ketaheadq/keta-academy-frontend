import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { issueJwt, publicMember, siteUrl, toMember } from "@/server/http";
import {
	createMember,
	freeUsername,
	onaySurumu,
	provenByGoogle,
	updateConsent,
} from "@/server/members";

type State = { mobile?: boolean; redirect?: string | null; onay?: string | null; davet?: unknown };

function readState(raw: string | null): State {
	try {
		return raw ? (JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as State) : {};
	} catch {
		return {};
	}
}

/** Sends the result to the app (custom scheme) or to the site's /auth/callback page. */
function finish(state: State, params: Record<string, string>) {
	if (state.mobile && state.redirect?.startsWith("ketaakademi://")) {
		return NextResponse.redirect(`${state.redirect}?${new URLSearchParams(params)}`);
	}
	const url = new URL("/auth/callback", siteUrl());
	for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
	return NextResponse.redirect(url);
}

export async function GET(request: Request) {
	const params = new URL(request.url).searchParams;
	const state = readState(params.get("state"));
	try {
		const code = params.get("code");
		if (!code) throw new Error("Authorization code is required");
		const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams({
				code,
				client_id: process.env.GOOGLE_CLIENT_ID ?? "",
				client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
				redirect_uri: process.env.GOOGLE_REDIRECT_URI || `${siteUrl()}/api/auth/google/callback`,
				grant_type: "authorization_code",
			}),
		});
		const tokens = await tokenResponse.json();
		if (!tokenResponse.ok)
			throw new Error(tokens.error_description || tokens.error || "Token exchange failed");
		const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
			headers: { Authorization: `Bearer ${tokens.access_token}` },
		});
		const google = await profileResponse.json();
		if (!google.email) throw new Error("Email not provided by Google");
		// An address Google has not verified could belong to someone else: never sign in or merge on it.
		if (google.email_verified !== true) throw new Error("Google e-mail is not verified");

		const onay = onaySurumu(state.onay);
		const sql = db();
		const [row] =
			await sql`select * from users where lower(email) = ${String(google.email).toLowerCase()}`;
		let member = row ? toMember(row) : null;
		if (!member) {
			member = await createMember({
				username: await freeUsername(String(google.email).split("@")[0]),
				email: google.email,
				provider: "google",
				onaySurumu: onay,
				davet: state.davet,
			});
		} else {
			if (!member.epostaDogrulandi) member = (await provenByGoogle(member.id)) ?? member;
			if (onay && member.onaySurumu !== onay)
				member = (await updateConsent(member.id, onay)) ?? member;
		}
		if (member.blocked) throw new Error("Your account has been blocked by an administrator");

		return finish(state, {
			token: await issueJwt(member.id),
			user: JSON.stringify(publicMember(member)),
			success: "true",
		});
	} catch (e) {
		console.error("Google OAuth error:", e);
		return finish(state, {
			error: "authentication_failed",
			message: (e as Error).message,
			success: "false",
		});
	}
}
