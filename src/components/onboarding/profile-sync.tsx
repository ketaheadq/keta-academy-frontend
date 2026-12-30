"use client";

import { GraduationCap, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { updateProfile } from "@/lib/auth";
import { clearPendingProfile, readPendingProfile } from "@/lib/onboarding";
import { useAuthStore } from "@/stores/auth-store";

const DISMISS_KEY = "keta-grade-prompt-dismissed";
/** Pages where asking for the grade would be in the way. */
const QUIET_PATHS = ["/hosgeldin", "/kayit-ol", "/giris", "/sifremi-unuttum", "/auth", "/ayarlar"];

/**
 * Keeps the signed-in student's grade and goal in step with the account:
 * - refreshes the user once per visit, so sessions saved before these fields existed get them;
 * - saves the grade and goal picked on the sign-up page before a Google sign-up;
 * - otherwise, a student with no grade gets a small, dismissible card linking to the welcome step.
 */
export function ProfileSync() {
	const pathname = usePathname();
	const jwt = useAuthStore((state) => state.jwt);
	const user = useAuthStore((state) => state.user);
	const refreshUser = useAuthStore((state) => state.refreshUser);
	const refreshed = useRef(false);
	const [dismissed, setDismissed] = useState(true);

	useEffect(() => {
		try {
			setDismissed(sessionStorage.getItem(DISMISS_KEY) === "1");
		} catch {
			setDismissed(false);
		}
	}, []);

	useEffect(() => {
		if (!jwt || refreshed.current) return;
		refreshed.current = true;
		void refreshUser();
	}, [jwt, refreshUser]);

	useEffect(() => {
		if (!jwt || user?.sinif === undefined) return;
		const pending = readPendingProfile();
		if (!pending) return;
		clearPendingProfile();
		if (user.sinif !== null) return; // The account already has a grade: keep it.
		updateProfile(jwt, pending)
			.then((saved) =>
				useAuthStore.setState((state) => ({
					user: state.user ? { ...state.user, ...saved } : null,
				})),
			)
			.catch(() => {
				// The card below asks again.
			});
	}, [jwt, user]);

	const show =
		Boolean(jwt) &&
		user?.sinif === null &&
		!dismissed &&
		!QUIET_PATHS.some((path) => pathname?.startsWith(path));
	if (!show) return null;

	const dismiss = () => {
		setDismissed(true);
		try {
			sessionStorage.setItem(DISMISS_KEY, "1");
		} catch {
			// Hidden for this page view only.
		}
	};

	return (
		<aside
			aria-label="Sınıfını seç"
			className="bg-card fixed right-4 bottom-4 left-4 z-40 flex items-center gap-4 rounded-2xl border p-4 shadow-[0_24px_60px_-24px_rgb(15_23_42/0.45)] sm:left-auto sm:max-w-sm"
		>
			<span className="bg-secondary text-primary flex size-11 shrink-0 items-center justify-center rounded-xl">
				<GraduationCap className="size-5" aria-hidden="true" />
			</span>
			<div className="flex min-w-0 grow flex-col gap-1">
				<p className="font-semibold">Kaçıncı sınıftasın?</p>
				<Link href="/hosgeldin" className="text-primary text-sm font-semibold hover:underline">
					Sınıfını seç, sana uygun dersleri gösterelim
				</Link>
			</div>
			<button
				type="button"
				onClick={dismiss}
				aria-label="Kapat"
				className="hover:bg-secondary flex size-11 shrink-0 items-center justify-center rounded-xl"
			>
				<X className="size-4" aria-hidden="true" />
			</button>
		</aside>
	);
}
