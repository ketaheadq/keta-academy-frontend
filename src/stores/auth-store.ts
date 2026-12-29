import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
	getCurrentUser,
	getGoogleAuthUrl,
	type Hedef,
	handleAuthRedirect,
	handleTokenCallback,
	userFromApi,
} from "@/lib/auth";
import { clearDavet } from "@/lib/davet";
import { safeRedirect } from "@/lib/redirect";

interface User {
	id: string;
	email: string;
	name: string;
	picture?: string;
	verified: boolean;
	/** False until the address is verified; undefined for a session saved before this field existed. */
	epostaDogrulandi?: boolean;
	/** Grade 5–12; null when not chosen yet, undefined for a session saved before this field existed. */
	sinif?: number | null;
	hedef?: Hedef | null;
}

interface AuthState {
	user: User | null;
	jwt: string | null;
	isLoading: boolean;
	isAuthenticated: boolean;
	error: string | null;
}

interface AuthActions {
	signInWithGoogle: (redirect?: string | null, mobile?: boolean, onay?: string) => void;
	signOut: () => void;
	clearError: () => void;
	setLoading: (loading: boolean) => void;
	handleAuthRedirect: (searchParams: URLSearchParams) => Promise<void>;
	refreshUser: () => Promise<void>;
}

type AuthStore = AuthState & AuthActions;

export const useAuthStore = create<AuthStore>()(
	persist(
		(set, get) => ({
			// State
			user: null,
			jwt: null,
			isLoading: false,
			isAuthenticated: false,
			error: null,

			// Actions
			signInWithGoogle: (redirect?: string | null, mobile?: boolean, onay?: string) => {
				try {
					set({ isLoading: true, error: null });

					// Google leaves the site: remember the page to return to (an app has its own).
					if (!mobile) sessionStorage.setItem("auth_redirect", safeRedirect(redirect));

					// Redirect to the Google sign-in start
					const googleAuthUrl = getGoogleAuthUrl(redirect, mobile, onay);

					globalThis.window.location.href = googleAuthUrl;
				} catch (error) {
					console.error("Failed to initiate Google sign-in:", error);
					set({
						error: "Failed to start Google sign-in. Please try again.",
						isLoading: false,
					});
				}
			},

			handleAuthRedirect: async (searchParams: URLSearchParams) => {
				set({ isLoading: true, error: null });

				try {
					const authResult = await handleAuthRedirect(searchParams);

					if ("error" in authResult) {
						throw new Error(authResult.error.message);
					}

					const convertedUser = userFromApi(authResult.user);

					set({
						user: convertedUser,
						jwt: authResult.jwt,
						isAuthenticated: true,
						isLoading: false,
						error: null,
					});

					// Redirect to dashboard or previous page
					const redirectUrl = safeRedirect(sessionStorage.getItem("auth_redirect"));
					sessionStorage.removeItem("auth_redirect");
					clearDavet();
					globalThis.window.location.href = redirectUrl;
				} catch (error) {
					console.error("Authentication redirect failed:", error);
					set({
						error:
							error instanceof Error ? error.message : "Authentication failed. Please try again.",
						isLoading: false,
					});
				}
			},

			// Keep the old callback method for backward compatibility
			handleAuthCallback: async (jwt: string) => {
				set({ isLoading: true, error: null });

				try {
					const authResult = await handleTokenCallback(jwt);

					if ("error" in authResult) {
						throw new Error(authResult.error.message);
					}

					const convertedUser = userFromApi(authResult.user);

					set({
						user: convertedUser,
						jwt: authResult.jwt,
						isAuthenticated: true,
						isLoading: false,
						error: null,
					});

					// Redirect to dashboard or previous page
					const redirectUrl = safeRedirect(sessionStorage.getItem("auth_redirect"));
					sessionStorage.removeItem("auth_redirect");
					globalThis.window.location.href = redirectUrl;
				} catch (error) {
					console.error("Authentication callback failed:", error);
					set({
						error:
							error instanceof Error ? error.message : "Authentication failed. Please try again.",
						isLoading: false,
					});
				}
			},

			refreshUser: async () => {
				const { jwt } = get();

				if (!jwt) {
					set({ user: null, isAuthenticated: false });
					return;
				}

				try {
					const apiUser = await getCurrentUser(jwt);

					if (!apiUser) {
						// The token was refused: forget the session, but leave the visitor on the page
						// they opened (public pages work signed out).
						set({ user: null, jwt: null, isAuthenticated: false });
						return;
					}

					const convertedUser = userFromApi(apiUser);
					set({ user: convertedUser, isAuthenticated: true });
				} catch (error) {
					console.error("Failed to refresh user:", error);
					// Don't sign out on network errors, just keep current state
				}
			},

			signOut: () => {
				set({ isLoading: true, error: null });

				try {
					// Clear auth state immediately (a JWT session needs no server-side sign-out)
					set({
						user: null,
						jwt: null,
						isAuthenticated: false,
						isLoading: false,
						error: null,
					});

					// Redirect to home page
					globalThis.window.location.href = "/";
				} catch (error) {
					console.error("Sign-out failed:", error);
					set({
						error: "Failed to sign out. Please try again.",
						isLoading: false,
					});
				}
			},

			clearError: () => set({ error: null }),

			setLoading: (loading: boolean) => set({ isLoading: loading }),
		}),
		{
			name: "auth-storage",
			partialize: (state) => ({
				user: state.user,
				jwt: state.jwt,
				isAuthenticated: state.isAuthenticated,
			}),
		},
	),
);

// Signing in or out in another tab changes the stored session: follow it, so this tab does not
// later write its old session back.
if ("window" in globalThis) {
	globalThis.window.addEventListener("storage", (event) => {
		if (event.key === "auth-storage") void useAuthStore.persist.rehydrate();
	});
}

// Computed selectors (keeping the same interface)
export const useIsAuthenticated = () => useAuthStore((state) => state.isAuthenticated);
export const useAuthLoading = () => useAuthStore((state) => state.isLoading);
export const useAuthError = () => useAuthStore((state) => state.error);

// Additional selectors for JWT access
export const useJWT = () => useAuthStore((state) => state.jwt);
