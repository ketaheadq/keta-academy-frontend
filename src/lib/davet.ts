// Invitations: the code of /davet/<kod> waits in this browser until the visitor signs up.

const KEY = "keta-davet";
const KEEP_MS = 30 * 24 * 60 * 60 * 1000;

/** The code if it looks like one (see server/puan.ts), else null. */
export function davetKodu(value: unknown): string | null {
	return typeof value === "string" && /^[a-z2-9]{8}$/.test(value) ? value : null;
}

export function saveDavet(kod: string) {
	try {
		localStorage.setItem(KEY, JSON.stringify({ kod, tarih: Date.now() }));
	} catch {
		// Without storage the sign-up simply is not counted as an invitation.
	}
}

export function readDavet(): string | null {
	try {
		const value = JSON.parse(localStorage.getItem(KEY) ?? "null");
		return value && Date.now() - value.tarih < KEEP_MS ? davetKodu(value.kod) : null;
	} catch {
		return null;
	}
}

export function clearDavet() {
	try {
		localStorage.removeItem(KEY);
	} catch {
		// Nothing to clear.
	}
}
