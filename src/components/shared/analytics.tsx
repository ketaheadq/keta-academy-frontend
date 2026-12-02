"use client";

import { GoogleAnalytics, GoogleTagManager } from "@next/third-parties/google";
import { useEffect, useState } from "react";
import { gtag, useCerezTercihi } from "@/lib/consent";

/**
 * Google Tag Manager and Analytics, loaded only after the visitor allows analytics cookies
 * (KVKK cookie guide: off by default). Nothing from Google is requested before that.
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
		</>
	);
}
