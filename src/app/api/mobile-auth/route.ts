import { type NextRequest, NextResponse } from "next/server";

/** The app opens this page; it forwards to Google sign-in with the app's redirect. */
export function GET(request: NextRequest) {
	const { searchParams } = new URL(request.url);
	const target = new URL("/api/auth/google", request.url);
	const appRedirect = searchParams.get("redirect");
	if (appRedirect) target.searchParams.set("redirect", appRedirect);
	target.searchParams.set("mobile", searchParams.get("mobile") ?? "true");
	return NextResponse.redirect(target);
}
