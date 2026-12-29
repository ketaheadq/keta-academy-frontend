// Sign-in helpers for the browser: the Google flow, the session token and the member it names.

import { readDavet } from "@/lib/davet";

function isValidApiUser(obj: unknown): obj is ApiUser {
	return (
		typeof obj === "object" &&
		obj !== null &&
		"id" in obj &&
		typeof obj.id === "number" &&
		"username" in obj &&
		typeof obj.username === "string" &&
		"email" in obj &&
		typeof obj.email === "string" &&
		"confirmed" in obj &&
		typeof obj.confirmed === "boolean"
		// Add other key checks if needed
	);
}

interface ApiUser {
	id: number;
	documentId: string;
	username: string;
	email: string;
	provider: string;
	confirmed: boolean;
	/** The address was verified with a code or by Google; missing from an older API answer. */
	epostaDogrulandi?: boolean;
	blocked: boolean;
	createdAt: string;
	updatedAt: string;
	/** Grade 5–12, chosen at signup or on the welcome step; null until then. */
	sinif?: number | null;
	/** Goal: school exams, LGS or YKS. */
	hedef?: Hedef | null;
}

export type Hedef = "okul" | "lgs" | "yks";

export interface AuthResponse {
	jwt: string;
	user: ApiUser;
}

interface AuthError {
	error: {
		status: number;
		name: string;
		message: string;
		details?: unknown;
	};
}

/**
 * The Google sign-in start URL. `onay` is the account-text version the visitor agreed to
 * (`HESAP_METNI_SURUMU`); the API stores it on the account, with its own timestamp.
 */
export function getGoogleAuthUrl(
	redirect?: string | null,
	mobile?: boolean,
	onay?: string,
): string {
	const params = new URLSearchParams();
	if (redirect) params.set("redirect", redirect);
	if (mobile) params.set("mobile", "true");
	if (onay) params.set("onay", onay);
	const davet = mobile ? null : readDavet();
	if (davet) params.set("davet", davet);
	const query = params.toString();
	const search = query ? `?${query}` : "";
	return `/api/auth/google${search}`;
}

// Handle auth result when user is redirected back from your custom implementation
export async function handleAuthRedirect(
	searchParams: URLSearchParams,
): Promise<AuthResponse | AuthError> {
	try {
		// Your custom implementation sends these parameters
		const token = searchParams.get("token");
		const userParam = searchParams.get("user");
		const success = searchParams.get("success");
		const error = searchParams.get("error");
		const message = searchParams.get("message");

		if (error || success === "false") {
			console.error("❌ OAuth error from URL:", error, message);
			return {
				error: {
					status: 400,
					name: "OAuthError",
					message: message || error || "OAuth authentication failed",
				},
			};
		}

		if (!token || success !== "true") {
			console.error("❌ No JWT token found in callback URL or success !== true");
			return {
				error: {
					status: 400,
					name: "AuthError",
					message: "No authentication token received or authentication was not successful",
				},
			};
		}

		// Parse user data from URL parameter
		let user: ApiUser | null = null;
		if (userParam) {
			try {
				const parsed = JSON.parse(decodeURIComponent(userParam));
				if (isValidApiUser(parsed)) {
					user = parsed;
				} else {
					console.error("❌ Parsed user data does not match ApiUser structure");
					return {
						error: {
							status: 0,
							name: "",
							message: "",
						},
					};
				}
			} catch (parseError) {
				console.error("❌ Failed to parse user data from URL:", parseError);
				return {
					error: {
						status: 400,
						name: "ParseError",
						message: "Failed to parse user data from callback URL",
					},
				};
			}
		}

		// If user data is not in URL, fetch it using the token
		if (!user) {
			const response = await fetch("/api/users/me", {
				headers: {
					Authorization: `Bearer ${token}`,
					"Content-Type": "application/json",
				},
			});

			if (!response.ok) {
				const errorData = await response.json();
				console.error("❌ Failed to get user info:", errorData);
				return {
					error: {
						status: response.status,
						name: "AuthError",
						message: "Failed to get user info",
						details: errorData,
					},
				};
			}

			user = await response.json();
		}

		if (!user) {
			return {
				error: {
					status: 400,
					name: "AuthError",
					message: "User information could not be retrieved",
				},
			};
		}

		return {
			jwt: token,
			user,
		};
	} catch (error) {
		console.error("❌ Auth redirect error:", error);
		return {
			error: {
				status: 500,
				name: "NetworkError",
				message: "Network error during authentication",
			},
		};
	}
}

// Keep the old function for backward compatibility, but use the new one
export async function handleTokenCallback(jwt: string): Promise<AuthResponse | AuthError> {
	try {
		// Get user info with the JWT token
		const response = await fetch("/api/users/me", {
			headers: {
				Authorization: `Bearer ${jwt}`,
				"Content-Type": "application/json",
			},
		});

		if (!response.ok) {
			const errorData = await response.json();
			return {
				error: {
					status: response.status,
					name: "AuthError",
					message: "Failed to get user info",
					details: errorData,
				},
			};
		}

		const user = await response.json();

		return {
			jwt,
			user,
		};
	} catch (error) {
		console.error("Auth callback error:", error);
		return {
			error: {
				status: 500,
				name: "NetworkError",
				message: "Network error during authentication",
			},
		};
	}
}

/**
 * The member a JWT belongs to. `null` means the server refused the token (expired or invalid).
 * Any other failure (no connection, a server error) throws, so the caller can tell "signed out"
 * from "could not ask".
 */
export async function getCurrentUser(jwt: string): Promise<ApiUser | null> {
	const response = await fetch("/api/users/me", {
		headers: {
			Authorization: `Bearer ${jwt}`,
			"Content-Type": "application/json",
		},
	});
	if (response.status === 401 || response.status === 403) return null;
	if (!response.ok) throw new Error(`/api/users/me answered ${response.status}`);
	return await response.json();
}

// The API's member as the app's user
export function userFromApi(apiUser: ApiUser): {
	id: string;
	email: string;
	name: string;
	picture?: string;
	verified: boolean;
	epostaDogrulandi?: boolean;
	sinif: number | null;
	hedef: Hedef | null;
} {
	return {
		email: apiUser.email,
		name: apiUser.username,
		verified: apiUser.confirmed,
		epostaDogrulandi: apiUser.epostaDogrulandi,
		id: apiUser.id.toString(),
		// Your custom implementation might include profile picture from Google
		picture: undefined,
		sinif: apiUser.sinif ?? null,
		hedef: apiUser.hedef ?? null,
	};
}

/** Saves the signed-in student's grade and/or goal (PUT /api/profil). Returns the stored values. */
export async function updateProfile(
	jwt: string,
	data: { sinif?: number | null; hedef?: Hedef | null },
): Promise<{ sinif: number | null; hedef: Hedef | null }> {
	const response = await fetch("/api/profil", {
		method: "PUT",
		headers: { Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" },
		body: JSON.stringify(data),
	});
	if (!response.ok) throw new Error(`Profil kaydedilemedi (${response.status})`);
	return response.json();
}
