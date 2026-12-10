"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useCerezTercihi } from "@/lib/consent";
import { loadMetaPixel, META_PIXEL_ID, metaTrack } from "@/lib/meta-pixel";

/**
 * Loads the Meta Pixel once the visitor allows marketing cookies, and counts a page view on
 * every client-side navigation. Nothing is requested from Meta before that.
 */
export function MetaPixel() {
	const pazarlama = useCerezTercihi()?.pazarlama === true;
	const pathname = usePathname();

	// biome-ignore lint/correctness/useExhaustiveDependencies: pathname is the trigger, one page view per navigation.
	useEffect(() => {
		if (!META_PIXEL_ID || !pazarlama) return;
		loadMetaPixel();
		metaTrack("PageView");
	}, [pazarlama, pathname]);

	return null;
}

/**
 * Marks a page as one a parent looking for tutoring opened (/ozel-ders and tutor profiles):
 * a "ViewContent" for retargeting people who looked but did not write.
 */
export function MetaViewContent({ name, category }: Readonly<{ name: string; category: string }>) {
	const pazarlama = useCerezTercihi()?.pazarlama === true;

	useEffect(() => {
		if (!META_PIXEL_ID || !pazarlama) return;
		// This page's effect can run before MetaPixel's: loading is idempotent and queues calls.
		loadMetaPixel();
		metaTrack("ViewContent", { content_name: name, content_category: category });
	}, [pazarlama, name, category]);

	return null;
}
