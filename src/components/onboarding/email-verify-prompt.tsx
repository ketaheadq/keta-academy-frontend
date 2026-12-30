"use client";

import { MailCheck, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuthStore } from "@/stores/auth-store";

const DISMISS_KEY = "keta-eposta-dogrulama-kapatildi";
/** Pages where the card would be in the way, or that already ask. */
const QUIET_PATHS = ["/hosgeldin", "/kayit-ol", "/giris", "/sifremi-unuttum", "/auth", "/ayarlar"];

/**
 * A small card for a signed-in member whose e-mail address is not verified yet, linking to the
 * step in the settings. Closing it hides it on this device for good. A member without a grade
 * sees the grade card first (ProfileSync), in the same corner.
 */
export function EmailVerifyPrompt() {
	const pathname = usePathname();
	const jwt = useAuthStore((state) => state.jwt);
	const user = useAuthStore((state) => state.user);
	const [dismissed, setDismissed] = useState(true);

	useEffect(() => {
		try {
			setDismissed(localStorage.getItem(DISMISS_KEY) === "1");
		} catch {
			setDismissed(false);
		}
	}, []);

	const show =
		Boolean(jwt) &&
		user?.epostaDogrulandi === false &&
		user.sinif != null &&
		!dismissed &&
		!QUIET_PATHS.some((path) => pathname?.startsWith(path));
	if (!show) return null;

	const dismiss = () => {
		setDismissed(true);
		try {
			localStorage.setItem(DISMISS_KEY, "1");
		} catch {
			// Hidden for this page view only.
		}
	};

	return (
		<aside
			aria-label="E-posta adresini doğrula"
			className="bg-card fixed right-4 bottom-4 left-4 z-40 flex items-center gap-4 rounded-2xl border p-4 shadow-[0_24px_60px_-24px_rgb(15_23_42/0.45)] sm:left-auto sm:max-w-sm"
		>
			<span className="bg-secondary text-primary flex size-11 shrink-0 items-center justify-center rounded-xl">
				<MailCheck className="size-5" aria-hidden="true" />
			</span>
			<div className="flex min-w-0 grow flex-col gap-1">
				<p className="font-semibold">E-posta adresin doğrulanmadı</p>
				<Link
					href="/ayarlar#ayar-eposta-dogrulama"
					className="text-primary text-sm font-semibold hover:underline"
				>
					Ayarlar'da bir kodla doğrula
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
