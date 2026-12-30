/**
 * The in-site navigation the visitor is waiting for, so a skeleton of the next page can be shown
 * (components/layout/navigation-skeleton.tsx).
 *
 * Public routes have no loading.tsx on purpose: it would put a skeleton in the HTML and the page's
 * text in a hidden block, which crawlers that run no scripts never read. This lives in the browser
 * only, so the HTML stays as it is. The router reports each start through instrumentation-client.ts.
 */
import { sameCourse } from "./catalog";

type PendingNavigation = Readonly<{
	/** Where the visitor is going. */
	pathname: string;
	search: string;
	/** The page still on screen. A redirect may lead elsewhere, so leaving this one ends the wait. */
	from: string;
}>;

/** Prefetched pages open faster than this and never show a skeleton. */
const SHOW_AFTER_MS = 120;
/** A navigation that never finishes gives the old page back. */
const GIVE_UP_AFTER_MS = 10_000;

let started: PendingNavigation | null = null;
/** `started`, once the wait is long enough to show. */
let shown: PendingNavigation | null = null;
let showTimer: ReturnType<typeof setTimeout> | undefined;
let giveUpTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function show(next: PendingNavigation | null) {
	if (shown === next) return;
	shown = next;
	for (const listener of listeners) listener();
}

export function endNavigation() {
	clearTimeout(showTimer);
	clearTimeout(giveUpTimer);
	started = null;
	show(null);
}

export function startNavigation(url: string, type: "push" | "replace" | "traverse") {
	// Back and forward come from the router's cache, and the browser restores their scroll itself.
	if (type === "traverse") return endNavigation();
	const target = new URL(url, globalThis.location.href);
	// Another lesson of the course on screen: the player swaps it in place, nothing to cover.
	if (sameCourse(globalThis.location.pathname, target.pathname)) return endNavigation();
	const next = {
		pathname: target.pathname,
		search: target.search,
		from: globalThis.location.pathname,
	};
	clearTimeout(showTimer);
	clearTimeout(giveUpTimer);
	started = next;
	giveUpTimer = setTimeout(endNavigation, GIVE_UP_AFTER_MS);
	// A second click while a skeleton is up changes it at once instead of flashing the old page.
	if (shown) show(next);
	else showTimer = setTimeout(() => show(next), SHOW_AFTER_MS);
}

/** Called with the page now on screen: ends the wait when the visitor has left the old one. */
export function settleNavigation(pathname: string) {
	if (started && started.from !== pathname) endNavigation();
}

export function subscribeNavigation(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export const getPendingNavigation = () => shown;
export const getServerPendingNavigation = () => null;
