// The settings page's calls to /api/hesap, and the username rule the page and the API share.

import type { AuthResponse, Hedef } from "@/lib/auth";

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;

/**
 * What is wrong with a new username, in Turkish, or null. No "@": sign-in looks a member up by
 * e-mail or username, so a name shaped like an address could stand in for someone else's.
 */
export function usernameProblem(value: string): string | null {
	const name = value.trim();
	if (name.length < USERNAME_MIN) return `Kullanıcı adı en az ${USERNAME_MIN} karakter olmalı.`;
	if (name.length > USERNAME_MAX)
		return `Kullanıcı adı en fazla ${USERNAME_MAX} karakter olabilir.`;
	if (name.includes("@")) return "Kullanıcı adında @ işareti olamaz.";
	return null;
}

export const PASSWORD_MIN = 6;

/** How long an e-mailed verification code can be used. */
export const EPOSTA_KODU_DAKIKA = 15;

/** GET /api/hesap. */
export type AccountSummary = {
	username: string;
	email: string;
	/** The member showed the address is theirs: a code sent to it, or a Google sign-in. */
	epostaDogrulandi: boolean;
	provider: string;
	/** False for accounts made with Google: there is no password to ask for or change. */
	sifreVar: boolean;
	/** The shared demo learner: its name, password and the account itself cannot be changed. */
	demo: boolean;
	createdAt: string;
	sinif: number | null;
	hedef: Hedef | null;
};

/** A refused request, with the API's own message when it sent one. */
export class AccountError extends Error {
	constructor(
		readonly status: number,
		message: string,
	) {
		super(message);
		this.name = "AccountError";
	}
}

async function call(jwt: string, path: string, init?: RequestInit): Promise<Response> {
	const response = await fetch(path, {
		...init,
		headers: { Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" },
	});
	if (!response.ok) {
		const body = (await response.json().catch(() => null)) as {
			error?: { message?: string };
		} | null;
		throw new AccountError(response.status, body?.error?.message ?? "");
	}
	return response;
}

export async function getAccount(jwt: string): Promise<AccountSummary> {
	return (await call(jwt, "/api/hesap")).json();
}

/** Returns the stored username. */
export async function renameAccount(jwt: string, username: string): Promise<string> {
	const response = await call(jwt, "/api/hesap", {
		method: "PUT",
		body: JSON.stringify({ username }),
	});
	return ((await response.json()) as { username: string }).username;
}

/**
 * First step of moving the account to another e-mail address: the current password is checked
 * and a code goes to the new address. Returns that address; `confirmEmailCode` finishes the move.
 */
export async function requestEmailChange(
	jwt: string,
	email: string,
	password: string,
): Promise<string> {
	const response = await call(jwt, "/api/hesap", {
		method: "PUT",
		body: JSON.stringify({ email, password }),
	});
	return ((await response.json()) as { bekleyen: string }).bekleyen;
}

/** E-mails a code to the account's own address, to verify it. */
export async function sendEmailCode(jwt: string): Promise<void> {
	await call(jwt, "/api/hesap/eposta-kodu", { method: "POST" });
}

/** Confirms the newest code. Returns the account's (now verified) address. */
export async function confirmEmailCode(jwt: string, kod: string): Promise<string> {
	const response = await call(jwt, "/api/hesap/eposta-kodu", {
		method: "PUT",
		body: JSON.stringify({ kod }),
	});
	return ((await response.json()) as { email: string }).email;
}

/** A request without a session; throws the API's refusal like `call`. */
async function post(path: string, method: "POST" | "PUT", data: unknown): Promise<Response> {
	const response = await fetch(path, {
		method,
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(data),
	});
	if (!response.ok) {
		const body = (await response.json().catch(() => null)) as {
			error?: { message?: string };
		} | null;
		throw new AccountError(response.status, body?.error?.message ?? "");
	}
	return response;
}

/**
 * Forgotten password, first step: a code goes to `email` if an account has that address. It
 * succeeds either way, so it does not tell whose address has an account.
 */
export async function requestPasswordReset(email: string): Promise<void> {
	await post("/api/auth/sifre-sifirla", "POST", { email });
}

/** Forgotten password, second step: the code sets the new password and signs the member in. */
export async function resetPassword(
	email: string,
	kod: string,
	password: string,
): Promise<AuthResponse> {
	return (await post("/api/auth/sifre-sifirla", "PUT", { email, kod, password })).json();
}

/** Changes the password; the answer carries a new session token. */
export async function changePassword(
	jwt: string,
	currentPassword: string,
	password: string,
): Promise<AuthResponse> {
	const response = await call(jwt, "/api/auth/change-password", {
		method: "POST",
		body: JSON.stringify({ currentPassword, password, passwordConfirmation: password }),
	});
	return response.json();
}

/**
 * Deletes the account for good. The proof is the password, or for an account without one the
 * account's e-mail address typed out.
 */
export async function deleteAccount(
	jwt: string,
	proof: { password: string } | { onay: string },
): Promise<void> {
	await call(jwt, "/api/hesap", { method: "DELETE", body: JSON.stringify(proof) });
}

/** Everything stored about the member, as a JSON file. */
export async function downloadAccountData(jwt: string): Promise<Blob> {
	return (await call(jwt, "/api/hesap/veri")).blob();
}
