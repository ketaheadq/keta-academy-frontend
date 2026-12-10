/**
 * Meta (Facebook/Instagram) Pixel: tells Meta which ad visits turned into a deneme, a report
 * request or a message to a tutor, so ads can be optimised for those and not for clicks.
 *
 * Off unless NEXT_PUBLIC_META_PIXEL_ID is set, and then loaded only after the visitor allows
 * marketing cookies (components/shared/meta-pixel.tsx). Every helper here is a no-op until then.
 * No personal data (name, phone, email) is ever passed to Meta.
 */

export const META_PIXEL_ID = (process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "").trim();

type Fbq = ((...args: unknown[]) => void) & {
	callMethod?: (...args: unknown[]) => void;
	queue?: unknown[];
	push?: Fbq;
	loaded?: boolean;
	version?: string;
};
type PixelWindow = Window & { fbq?: Fbq; _fbq?: Fbq };

/** Meta's standard events used on this site (ads can optimise for these). */
type StandardEvent = "PageView" | "ViewContent" | "Lead" | "Contact";

function fbq(): Fbq | undefined {
	if (typeof window === "undefined") return undefined;
	return (window as PixelWindow).fbq;
}

export function metaTrack(event: StandardEvent, params?: Record<string, unknown>) {
	fbq()?.("track", event, params);
}

/** Events of our own (deneme started / finished): usable for audiences and custom conversions. */
export function metaTrackCustom(event: string, params?: Record<string, unknown>) {
	fbq()?.("trackCustom", event, params);
}

/** Meta's loader snippet, as a function: queues calls until fbevents.js arrives. Runs once. */
export function loadMetaPixel() {
	const win = window as PixelWindow;
	if (!META_PIXEL_ID || win.fbq) return;
	const queue: Fbq = (...args: unknown[]) => {
		if (queue.callMethod) queue.callMethod(...args);
		else queue.queue?.push(args);
	};
	queue.push = queue;
	queue.loaded = true;
	queue.version = "2.0";
	queue.queue = [];
	win.fbq = queue;
	win._fbq = queue;
	const script = document.createElement("script");
	script.async = true;
	script.src = "https://connect.facebook.net/en_US/fbevents.js";
	document.head.appendChild(script);
	queue("init", META_PIXEL_ID);
}
