import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Admin access: one shared password (ADMIN_PASSWORD). No roles: everyone who knows it can edit
 * all content. A successful sign-in sets an HMAC-signed cookie (ADMIN_SESSION_SECRET) valid for
 * SESSION_DAYS; changing ADMIN_PASSWORD or ADMIN_SESSION_SECRET signs everyone out.
 */

const COOKIE = "keta_admin";
const SESSION_DAYS = 14;

function secret() {
	const value = process.env.ADMIN_SESSION_SECRET || process.env.JWT_SECRET;
	if (!value) throw new Error("ADMIN_SESSION_SECRET is not set");
	// Tied to the password too, so a new password ends every old session.
	return `${value}:${process.env.ADMIN_PASSWORD ?? ""}`;
}

const sign = (payload: string) =>
	createHmac("sha256", secret()).update(payload).digest("base64url");

function safeEqual(a: string, b: string) {
	const x = Buffer.from(a);
	const y = Buffer.from(b);
	return x.length === y.length && timingSafeEqual(x, y);
}

export function passwordMatches(input: string) {
	const expected = process.env.ADMIN_PASSWORD;
	if (!expected || expected.length < 8) return false; // the panel stays closed without a real password
	const hash = (s: string) => createHmac("sha256", "keta-admin").update(s).digest("hex");
	return safeEqual(hash(input), hash(expected));
}

export async function startSession() {
	const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
	const payload = String(expires);
	(await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
		httpOnly: true,
		secure: process.env.NODE_ENV === "production",
		sameSite: "lax",
		path: "/",
		expires: new Date(expires),
	});
}

export async function endSession() {
	(await cookies()).delete(COOKIE);
}

export async function isAdmin() {
	const value = (await cookies()).get(COOKIE)?.value;
	if (!value) return false;
	const [payload, signature] = value.split(".");
	if (!payload || !signature || !safeEqual(signature, sign(payload))) return false;
	return Number(payload) > Date.now();
}

/** For admin pages and server actions: sends signed-out visitors to the sign-in page. */
export async function requireAdmin() {
	if (!(await isAdmin())) redirect("/admin/giris");
}
