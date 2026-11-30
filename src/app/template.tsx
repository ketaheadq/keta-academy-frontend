"use client";

import { m } from "motion/react";
import type { ReactNode } from "react";
import { useIsClientNavigation } from "@/hooks/useIsClientNavigation";
import { DURATION, EASE_OUT } from "@/lib/motion";

/**
 * Fades the page in on client-side navigation only. The first load is server
 * HTML that is already painted, so it renders as-is: fading it would hide the
 * LCP element until hydration.
 */
export default function Template({ children }: Readonly<{ children: ReactNode }>) {
	const isNavigation = useIsClientNavigation();
	return (
		<m.div
			initial={isNavigation ? { opacity: 0 } : false}
			animate={{ opacity: 1 }}
			transition={{ duration: DURATION.base, ease: EASE_OUT }}
		>
			{children}
		</m.div>
	);
}
