"use client";

import { openCerezTercihleri } from "@/lib/consent";

/** Footer link that reopens the cookie preferences, so consent can be withdrawn any time. */
export function CookiePreferencesButton({ className }: Readonly<{ className?: string }>) {
	return (
		<button type="button" onClick={openCerezTercihleri} className={className}>
			Çerez tercihleri
		</button>
	);
}
