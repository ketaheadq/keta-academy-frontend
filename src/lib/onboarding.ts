import type { Hedef } from "@/lib/auth";

export const GRADES = [5, 6, 7, 8, 9, 10, 11, 12] as const;

export const HEDEFLER: { value: Hedef; title: string; description: string }[] = [
	{ value: "okul", title: "Okul sınavları", description: "Yazılılara ve derslere destek" },
	{ value: "lgs", title: "LGS", description: "8. sınıf liselere geçiş sınavı" },
	{ value: "yks", title: "YKS", description: "TYT ve AYT, üniversite sınavı" },
];

export function hedefTitle(hedef: Hedef | null | undefined) {
	return HEDEFLER.find((h) => h.value === hedef)?.title ?? null;
}

/** The goal most students of a grade have: preselected, the student can change it. */
export function suggestedHedef(sinif: number): Hedef {
	if (sinif === 8) return "lgs";
	if (sinif >= 11) return "yks";
	return "okul";
}

/**
 * Google sign-up leaves the site, so the grade and goal picked before it are kept in the
 * browser and saved to the account when the student comes back (see ProfileSync).
 */
const PENDING_KEY = "keta-onboarding";

export type PendingProfile = { sinif: number; hedef: Hedef };

export function savePendingProfile(profile: PendingProfile) {
	try {
		localStorage.setItem(PENDING_KEY, JSON.stringify(profile));
	} catch {
		// Without storage the welcome step asks again after sign-up.
	}
}

export function readPendingProfile(): PendingProfile | null {
	try {
		const value = JSON.parse(localStorage.getItem(PENDING_KEY) ?? "null");
		if (value && GRADES.includes(value.sinif) && HEDEFLER.some((h) => h.value === value.hedef)) {
			return value;
		}
	} catch {
		// Corrupt or unavailable: ignore.
	}
	return null;
}

export function clearPendingProfile() {
	try {
		localStorage.removeItem(PENDING_KEY);
	} catch {
		// Nothing to clear.
	}
}
