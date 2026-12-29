"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { toast } from "sonner";
import MotionProvider from "@/components/motion/motion-provider";
import { EmailVerifyPrompt } from "@/components/onboarding/email-verify-prompt";
import { ProfileSync } from "@/components/onboarding/profile-sync";
import { CourseProgressProvider } from "@/components/shared/course-progress-provider";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { getTrafficSource } from "@/lib/deneme-tracking";
import errors from "../lib/error-messages";

/**
 * Shows the `?error_message=` an auth redirect leaves behind.
 *
 * Kept apart from the page under its own Suspense boundary: on a prerendered
 * page `useSearchParams` makes everything up to the nearest boundary render in
 * the browser only, and when that boundary wrapped the whole app the static
 * HTML held nothing but a loading skeleton.
 */
function ErrorMessageToast() {
	const searchParams = useSearchParams();

	useEffect(() => {
		const errorMessage = searchParams.get("error_message");
		if (errorMessage) {
			toast.error("Hata", {
				description: errors[errorMessage as keyof typeof errors] ?? "Bilinmeyen bir hata oluştu.",
				position: "bottom-right",
				duration: 4000,
			});
		}
	}, [searchParams]);

	return null;
}

/**
 * Remembers where the visit came from (a link's utm_* values, else the referring site) on the
 * first page it lands on, so a tagged link to any page still names its source when the visitor
 * later solves an exam. Kept for the browser tab only (sessionStorage).
 */
function TrafficSourceCapture() {
	useEffect(() => {
		try {
			getTrafficSource();
		} catch {
			// Storage is unavailable (private mode, blocked): the visit counts as direct.
		}
	}, []);
	return null;
}

export function Providers({ children }: Readonly<{ children: React.ReactNode }>) {
	// No Suspense boundary around the page here: NavigationSkeleton covers the wait, and a
	// boundary around the whole app made React stream it out of line, so the first paint was
	// a full-page skeleton and the real page only appeared once an inline script swapped it in.
	return (
		<ThemeProvider>
			<MotionProvider>
				<Toaster position="top-right" richColors />
				<Suspense fallback={null}>
					<ErrorMessageToast />
				</Suspense>
				<CourseProgressProvider>{children}</CourseProgressProvider>
				<ProfileSync />
				<EmailVerifyPrompt />
				<TrafficSourceCapture />
			</MotionProvider>
		</ThemeProvider>
	);
}
