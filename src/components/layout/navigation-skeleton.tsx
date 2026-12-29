"use client";

import { AnimatePresence, m } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { routeSkeleton } from "@/components/shared/route-skeletons";
import { usePendingNavigation } from "@/hooks/usePendingNavigation";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { endNavigation, settleNavigation } from "@/lib/pending-navigation";

/**
 * A skeleton of the next page while it is on its way from the server.
 *
 * It lies over the old page instead of replacing it, so the old page keeps its scroll position for
 * the back button. When the new page arrives this fades out while that page plays its own entrance
 * (template.tsx, FlyingText, CardReveal), so the blocks turn into the content they stood for.
 */
export function NavigationSkeleton() {
	const pathname = usePathname();
	const pending = usePendingNavigation();

	useEffect(() => settleNavigation(pathname), [pathname]);

	useEffect(() => {
		// A page the browser kept in memory comes back as it was left, skeleton included.
		const restored = (event: PageTransitionEvent) => event.persisted && endNavigation();
		globalThis.addEventListener("pageshow", restored);
		return () => globalThis.removeEventListener("pageshow", restored);
	}, []);

	// Compared while rendering, so it goes in the same frame as the new page comes.
	const waiting = pending?.from === pathname && pending.pathname !== pathname;
	const skeleton = waiting ? routeSkeleton(pending.pathname) : null;

	return (
		<AnimatePresence>
			{skeleton && (
				<m.div
					key={pending?.pathname}
					className="bg-background fixed inset-0 z-40 overflow-hidden pt-16"
					initial={{ opacity: 0 }}
					animate={{ opacity: 1, transition: { duration: DURATION.fast, ease: EASE_OUT } }}
					exit={{ opacity: 0, transition: { duration: 0.15 } }}
				>
					<output
						aria-label="Sayfa yükleniyor"
						aria-busy="true"
						className="mx-auto block w-full max-w-[1440px] px-4 pt-6 sm:px-6 sm:pt-8 lg:px-10"
					>
						{skeleton}
					</output>
				</m.div>
			)}
		</AnimatePresence>
	);
}
