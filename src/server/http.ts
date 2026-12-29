import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { NextResponse } from "next/server";
import { omit } from "@/lib/utils";
import { db } from "@/server/db";

/**
 * Shared bits for the route handlers under src/app/api: JSON errors as { data: null, error } and the
 * member's session.
 *
 * Members sign in with a JWT (HS256, payload { id }) signed with JWT_SECRET.
 */

/**
 * Whether the request carries `Authorization: Bearer <secret>`. Both sides are hashed first, so
 * the comparison takes the same time whatever was sent.
 */
export function hasBearer(request: Request, secret: string | undefined) {
	if (!secret) return false;
	const digest = (text: string) => createHash("sha256").update(text).digest();
	const sent = request.headers.get("authorization") ?? "";
	return timingSafeEqual(digest(sent), digest(`Bearer ${secret}`));
}

export function json(data: unknown, init?: number | ResponseInit) {
	return NextResponse.json(data, typeof init === "number" ? { status: init } : init);
}

const NAMES: Record<number, string> = {
	400: "ValidationError",
	401: "UnauthorizedError",
	403: "ForbiddenError",
	404: "NotFoundError",
	409: "ConflictError",
	429: "TooManyRequestsError",
	500: "ApplicationError",
};

export function error(status: number, message: string, name = NAMES[status] ?? "ApplicationError") {
	return json({ data: null, error: { status, name, message } }, status);
}

function secret() {
	const value = process.env.JWT_SECRET;
	if (!value) throw new Error("JWT_SECRET is not set");
	return new TextEncoder().encode(value);
}

/** 30 days. */
const SESSION_DAYS = 30;

export async function issueJwt(userId: number) {
	return await new SignJWT({ id: userId })
		.setProtectedHeader({ alg: "HS256", typ: "JWT" })
		.setIssuedAt()
		.setExpirationTime(`${SESSION_DAYS}d`)
		.sign(secret());
}

export type Member = {
	id: number;
	documentId: string;
	username: string;
	email: string;
	provider: string;
	confirmed: boolean;
	/** The member showed the address is theirs: a code sent to it, or a Google sign-in. */
	epostaDogrulandi: boolean;
	blocked: boolean;
	sinif: number | null;
	hedef: string | null;
	onaySurumu: string | null;
	onayTarihi: string | null;
	createdAt: string;
	updatedAt: string;
};

/**
 * The shared demo learner (DEMO_LOGIN_EMAIL, see giris/actions.ts). Every visitor signs in to
 * the same account, so none of them may rename it, change its password or delete it.
 */
export function isDemoMember(member: Member) {
	const demo = process.env.DEMO_LOGIN_EMAIL?.trim().toLowerCase();
	if (!demo) return false;
	return member.email.toLowerCase() === demo || member.username.toLowerCase() === demo;
}

/**
 * The member as the browser may see it: without the record of which terms were accepted, and
 * when. The demo account has no address of its own to verify, so the browser is not asked to.
 */
export const publicMember = (member: Member) => ({
	...omit(member, "onaySurumu", "onayTarihi"),
	epostaDogrulandi: member.epostaDogrulandi || isDemoMember(member),
});

// biome-ignore lint/suspicious/noExplicitAny: database row
export function toMember(row: any): Member {
	return {
		id: row.id,
		documentId: row.document_id,
		username: row.username,
		email: row.email,
		provider: row.provider ?? "local",
		confirmed: Boolean(row.confirmed),
		epostaDogrulandi: Boolean(row.eposta_dogrulandi_at),
		blocked: Boolean(row.blocked),
		sinif: row.sinif ?? null,
		hedef: row.hedef ?? null,
		onaySurumu: row.onay_surumu ?? null,
		onayTarihi: row.onay_tarihi ? new Date(row.onay_tarihi).toISOString() : null,
		createdAt: new Date(row.created_at).toISOString(),
		updatedAt: new Date(row.updated_at).toISOString(),
	};
}

/** The signed-in member (from `Authorization: Bearer <jwt>`), or null. */
export async function currentMember(request: Request): Promise<Member | null> {
	const header = request.headers.get("authorization") ?? "";
	const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
	if (!token) return null;
	try {
		const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
		const id = Number(payload.id);
		if (!Number.isInteger(id)) return null;
		const sql = db();
		const [row] = await sql`select * from users where id = ${id}`;
		if (!row || row.blocked) return null;
		// Sessions opened before this moment were closed (closeSessions in server/members.ts).
		const from = row.oturum_baslangici ? new Date(row.oturum_baslangici).getTime() : 0;
		if (Number(payload.iat) * 1000 < from) return null;
		return toMember(row);
	} catch {
		return null;
	}
}

/** Like currentMember, but a request that sent an invalid token is told so (401). */
export async function requireMember(request: Request) {
	const member = await currentMember(request);
	return member
		? { member, response: null }
		: { member: null, response: error(401, "Missing or invalid credentials") };
}

/** Reads a JSON body; an invalid body is an empty object. */
export async function body<T = Record<string, unknown>>(request: Request): Promise<T> {
	try {
		const value = await request.json();
		return (value && typeof value === "object" ? value : {}) as T;
	} catch {
		return {} as T;
	}
}

export function siteUrl() {
	return (
		process.env.PUBLIC_SITE_URL ||
		process.env.NEXT_PUBLIC_FRONTEND_URL ||
		"http://localhost:3000"
	).replace(/\/$/, "");
}
