"use client";

import { AnimatePresence, m } from "motion/react";
import { usePathname, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { CatalogResultsSkeleton } from "@/components/shared/loading-skeletons";
import { usePendingNavigation } from "@/hooks/usePendingNavigation";
import { DURATION, EASE_OUT } from "@/lib/motion";

/**
 * The catalog's results, covered by a skeleton while another grade or subject loads. The filters
 * beside them stay as they are. The page behind NavigationSkeleton changes; here only its query does.
 */
export function CatalogResults({ children }: Readonly<{ children: ReactNode }>) {
	const pathname = usePathname();
	const search = useSearchParams().toString();
	const pending = usePendingNavigation();
	const waiting =
		pending?.pathname === pathname && new URLSearchParams(pending.search).toString() !== search;

	return (
		<div className="relative flex min-w-0 grow flex-col gap-12">
			{children}
			<AnimatePresence>
				{waiting && (
					<m.output
						key="skeleton"
						aria-label="Dersler yükleniyor"
						aria-busy="true"
						className="bg-background absolute -inset-x-2 inset-y-0 z-10 block overflow-hidden px-2"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1, transition: { duration: DURATION.fast, ease: EASE_OUT } }}
						exit={{ opacity: 0, transition: { duration: 0.15 } }}
					>
						<CatalogResultsSkeleton />
					</m.output>
				)}
			</AnimatePresence>
		</div>
	);
}
