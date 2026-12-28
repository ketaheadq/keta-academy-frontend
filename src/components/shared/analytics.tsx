"use client";

import { GoogleAnalytics, GoogleTagManager } from "@next/third-parties/google";
import { Analytics as VercelAnalytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { useEffect, useState } from "react";
import { gtag, useCerezTercihi } from "@/lib/consent";

/** Report links are private keys, sign-in callbacks carry tokens, and staff visits are not traffic. */
const PRIVATE_PATHS = /^\/(rapor|auth|admin)(\/|$)/;

/** What Vercel may see of an address: public pages only, with no query except the utm_ tags. */
function withoutPrivateData<Event extends { url: string }>(event: Event): Event | null {
	const url = new URL(event.url, window.location.origin);
	if (PRIVATE_PATHS.test(url.pathname)) return null;
	const utmTags = [...url.searchParams].filter(([name]) => name.startsWith("utm_"));
	url.search = new URLSearchParams(utmTags).toString();
	url.hash = "";
	return { ...event, url: url.toString() };
}

/**
 * Google Tag Manager, Google Analytics, Vercel Web Analytics and Vercel Speed Insights (page
 * speed), loaded only after the visitor allows analytics (KVKK cookie guide: off by default).
 * Nothing is requested from them before that. Vercel sets no cookies, but it is still
 * measurement hosted abroad, so it waits too.
 */
export function Analytics({ gtmId, gaId }: Readonly<{ gtmId: string; gaId?: string }>) {
	const analitik = useCerezTercihi()?.analitik === true;
	const [ready, setReady] = useState(false);

	useEffect(() => {
		if (!analitik) return;
		// Consent Mode default, queued before the first tag: measurement only, never ads.
		gtag("consent", "default", {
			analytics_storage: "granted",
			ad_storage: "denied",
			ad_user_data: "denied",
			ad_personalization: "denied",
		});
		setReady(true);
	}, [analitik]);

	if (!analitik || !ready) return null;
	return (
		<>
			<GoogleTagManager gtmId={gtmId} />
			{gaId && <GoogleAnalytics gaId={gaId} />}
			<VercelAnalytics beforeSend={withoutPrivateData} />
			<SpeedInsights beforeSend={withoutPrivateData} />
		</>
	);
}
