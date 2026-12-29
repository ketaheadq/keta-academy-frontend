"use client";

import { metaTrack, metaTrackCustom } from "./meta-pixel";

/**
 * Traffic source and GA4 events for the mock exam funnel.
 * Every event carries the exam name and the source (Instagram, ads, Google…), per the plan's
 * "Ölçüm" table.
 */

const SOURCE_KEY = "keta-deneme-kaynak";
const SESSION_KEY = "keta-deneme-oturum";

type Source = { kaynak: string; utm: Record<string, string> | null };

/** First landing of the visit wins: UTM parameters, else the referring site, else "dogrudan". */
export function getTrafficSource(): Source {
	if (typeof window === "undefined") return { kaynak: "dogrudan", utm: null };
	const stored = sessionStorage.getItem(SOURCE_KEY);
	if (stored) {
		try {
			return JSON.parse(stored) as Source;
		} catch {
			// fall through and recompute
		}
	}
	const params = new URLSearchParams(window.location.search);
	const utm: Record<string, string> = {};
	for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
		const value = params.get(key);
		if (value) utm[key] = value.slice(0, 100);
	}
	let kaynak = utm.utm_source ?? "";
	if (!kaynak && document.referrer) {
		try {
			const host = new URL(document.referrer).hostname.replace(/^www\./, "");
			if (host !== window.location.hostname) kaynak = host;
		} catch {
			// invalid referrer
		}
	}
	const source: Source = {
		kaynak: kaynak || "dogrudan",
		utm: Object.keys(utm).length ? utm : null,
	};
	sessionStorage.setItem(SOURCE_KEY, JSON.stringify(source));
	return source;
}

/** Anonymous id for this browser tab's visit; no sign-up needed. */
export function getSessionId(): string {
	let id = sessionStorage.getItem(SESSION_KEY);
	if (!id) {
		id = crypto.randomUUID();
		sessionStorage.setItem(SESSION_KEY, id);
	}
	return id;
}

type DenemeEvent =
	| "deneme_sayfasi_goruntuleme"
	| "deneme_baslat"
	| "deneme_bitir"
	/** A parent's number was left for a call about the report. */
	| "rapor_talebi"
	| "rapor_ac_tiklama"
	| "rapor_paylas"
	| "pdf_indir"
	| "video_cozum"
	| "soru_hata_bildirimi"
	/** WhatsApp click on the free 15-minute report review call. */
	| "rapor_gorusme_tiklama";

export function trackDeneme(
	event: DenemeEvent,
	deneme: string,
	extra: Record<string, unknown> = {},
) {
	trackDenemeMeta(event, deneme);
	const gtag = (window as { gtag?: (...args: unknown[]) => void }).gtag;
	if (typeof gtag !== "function") return;
	gtag("event", event, { deneme, kaynak: getTrafficSource().kaynak, ...extra });
}

/** The funnel steps Meta sees: no-op unless the Pixel is loaded (marketing cookies allowed). */
function trackDenemeMeta(event: DenemeEvent, deneme: string) {
	const params = { content_name: deneme, content_category: "deneme" };
	if (event === "deneme_baslat") metaTrackCustom("DenemeBasladi", params);
	else if (event === "deneme_bitir") metaTrackCustom("DenemeBitti", params);
	else if (event === "rapor_talebi") metaTrack("Lead", params);
	else if (event === "rapor_gorusme_tiklama") metaTrack("Contact", params);
}
