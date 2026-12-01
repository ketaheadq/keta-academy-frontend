/**
 * Turns a phone number as typed in Strapi ("0555 123 45 67", "+90 555…", "555-123-45-67")
 * into international digits ("905551234567"). Returns null when it isn't a usable number.
 */
export function toInternationalDigits(phone?: string | null): string | null {
	let digits = (phone ?? "").replace(/\D/g, "");
	if (!digits) return null;
	if (digits.startsWith("00")) digits = digits.slice(2);
	// Turkish numbers written nationally: 0 5xx… or 5xx…
	if (digits.length === 11 && digits.startsWith("0")) digits = `90${digits.slice(1)}`;
	if (digits.length === 10 && digits.startsWith("5")) digits = `90${digits}`;
	return digits.length >= 10 ? digits : null;
}

export function whatsappUrl(phone: string | null | undefined, message: string): string | null {
	const digits = toInternationalDigits(phone);
	return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
}

export function telUrl(phone?: string | null): string | null {
	const digits = toInternationalDigits(phone);
	return digits ? `tel:+${digits}` : null;
}

/** Pre-filled first WhatsApp message to a tutor. */
export function tutorWhatsappMessage(tutorName: string) {
	return `Merhaba ${tutorName}, KetaLearn üzerinden ulaşıyorum. Ücretsiz deneme dersi hakkında bilgi almak istiyorum.`;
}

/** GA4 "generate_lead" event for contact clicks; no-op when Analytics isn't loaded. */
export function trackTutorContact(method: "whatsapp" | "phone", tutorName: string) {
	const gtag = (globalThis.window as { gtag?: (...args: unknown[]) => void } | undefined)?.gtag;
	if (typeof gtag === "function") {
		gtag("event", "generate_lead", { method, tutor: tutorName });
	}
}

/** GA4 "generate_lead" event for a program's WhatsApp button on /programlar. */
export function trackProgramContact(programName: string) {
	const gtag = (globalThis.window as { gtag?: (...args: unknown[]) => void } | undefined)?.gtag;
	if (typeof gtag === "function") {
		gtag("event", "generate_lead", { method: "whatsapp", program: programName });
	}
}

/** GA4 "generate_lead" event for an ön kayıt sent from a program's page. */
export function trackProgramOnKayit(programName: string) {
	const gtag = (globalThis.window as { gtag?: (...args: unknown[]) => void } | undefined)?.gtag;
	if (typeof gtag === "function") {
		gtag("event", "generate_lead", { method: "on_kayit", program: programName });
	}
}

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? "";

export type IletisimKategori =
	| "genel"
	| "teknik_destek"
	| "ozel_ders"
	| "is_birligi"
	| "geri_bildirim";

export const ILETISIM_KATEGORILERI: { value: IletisimKategori; label: string }[] = [
	{ value: "genel", label: "Genel Bilgi" },
	{ value: "teknik_destek", label: "Teknik Destek" },
	{ value: "ozel_ders", label: "Özel Ders" },
	{ value: "is_birligi", label: "İş Birliği" },
	{ value: "geri_bildirim", label: "Geri Bildirim" },
];

/** The contact form on /iletisim, as Strapi's iletisim-mesajlari route expects it. */
export type IletisimMesaji = {
	kategori: IletisimKategori;
	adSoyad: string;
	eposta: string;
	telefon: string;
	konu: string;
	mesaj: string;
	kvkkOnayi: boolean;
	kaynak: string;
	/** Honeypot: always empty when a person fills in the form. */
	website: string;
};

export class ContactApiError extends Error {
	constructor(
		message: string,
		readonly status: number,
	) {
		super(message);
	}
}

/**
 * Sends a contact message; Strapi stores it and e-mails the team. With a member's JWT it is
 * linked to their account; an expired token (401) must not block the form, so the call is
 * repeated without it.
 */
export async function sendContactMessage(
	input: IletisimMesaji,
	jwt?: string | null,
): Promise<void> {
	const send = (token?: string | null) =>
		fetch(`${STRAPI_URL}/api/iletisim-mesajlari`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				...(token ? { Authorization: `Bearer ${token}` } : {}),
			},
			body: JSON.stringify(input),
		});
	let response = await send(jwt);
	if (jwt && response.status === 401) response = await send(null);
	if (!response.ok) {
		const json = await response.json().catch(() => null);
		throw new ContactApiError(
			json?.error?.message || "Bir sorun oluştu, lütfen tekrar deneyin.",
			response.status,
		);
	}
}

/** GA4 "generate_lead" event for a message sent from the contact form. */
export function trackContactMessage(kategori: IletisimKategori) {
	const gtag = (globalThis.window as { gtag?: (...args: unknown[]) => void } | undefined)?.gtag;
	if (typeof gtag === "function") {
		gtag("event", "generate_lead", { method: "iletisim_formu", kategori });
	}
}
