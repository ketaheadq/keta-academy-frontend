import { NextResponse } from "next/server";
import { davetKodu } from "@/lib/davet";
import { siteUrl } from "@/server/http";
import { onaySurumu } from "@/server/members";

/**
 * Starts Google sign-in. `redirect` + `mobile` send the app back to its custom scheme;
 * `onay` is the account-text version the visitor agreed to, `davet` the code of the invitation
 * they came with. They travel in `state`.
 */
export function GET(request: Request) {
	const params = new URL(request.url).searchParams;
	const clientId = process.env.GOOGLE_CLIENT_ID;
	if (!clientId)
		return NextResponse.json(
			{ error: { status: 500, message: "GOOGLE_CLIENT_ID is not set" } },
			{ status: 500 },
		);
	const state = Buffer.from(
		JSON.stringify({
			mobile: params.get("mobile") === "true",
			redirect: params.get("redirect"),
			onay: onaySurumu(params.get("onay")),
			davet: davetKodu(params.get("davet")),
		}),
	).toString("base64url");
	const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
	url.searchParams.set("client_id", clientId);
	url.searchParams.set(
		"redirect_uri",
		process.env.GOOGLE_REDIRECT_URI || `${siteUrl()}/api/auth/google/callback`,
	);
	url.searchParams.set("response_type", "code");
	url.searchParams.set("scope", "openid email profile");
	url.searchParams.set("state", state);
	url.searchParams.set("prompt", "select_account");
	return NextResponse.redirect(url);
}
