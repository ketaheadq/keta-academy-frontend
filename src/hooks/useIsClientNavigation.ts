"use client";

import { useEffect, useSyncExternalStore } from "react";

let appHydrated = false;
const subscribe = () => () => {};
const getSnapshot = () => appHydrated;
const getServerSnapshot = () => false;

/**
 * False while server HTML hydrates, true for components mounted fresh on the
 * client afterwards (client-side navigations).
 *
 * Entrance animations use it to skip the first paint: content that arrived as
 * server HTML is already on screen, and hiding it again at hydration would
 * flash it and push back Largest Contentful Paint.
 *
 * `useSyncExternalStore` is what makes this hydration-safe: React renders every
 * hydrating component with the server snapshot, even when another boundary
 * hydrated (and ran this effect) first. Motion reads `initial` only on mount,
 * so the re-render React schedules after hydration changes nothing on screen.
 */
export function useIsClientNavigation() {
	const isNavigation = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
	useEffect(() => {
		appHydrated = true;
	}, []);
	return isNavigation;
}
