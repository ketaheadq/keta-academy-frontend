import "server-only";
import { tutorPath } from "@/lib/cms";
import { getContactPage, getTutoringProfile } from "@/lib/content";
import type { RaporOgretmeni } from "@/lib/deneme";
import { raporOgretmeniSlug, whatsappNumber } from "./config";

const positive = (value: unknown) =>
	typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;

/**
 * The report reviewer's card (see config.raporOgretmeniSlug). Null when the profile is missing or
 * unpublished, or the database can't be read: the report screen then shows its plain offer.
 */
export async function getRaporOgretmeni(): Promise<RaporOgretmeni | null> {
	try {
		const tutor = await getTutoringProfile(raporOgretmeniSlug());
		if (!tutor) return null;

		const contactPhone = tutor.phone ? null : (await getContactPage().catch(() => null))?.phone;

		return {
			name: tutor.name,
			title: tutor.title ?? "",
			path: tutorPath(tutor),
			photo: tutor.profilePicture?.url
				? { url: tutor.profilePicture.url, alt: tutor.profilePicture.alternativeText || tutor.name }
				: null,
			uzmanlik: (tutor.experties ?? "")
				.split(",")
				.map((item) => item.trim())
				.filter(Boolean)
				.slice(0, 4),
			ogrenciSayisi: positive(tutor.studentCount),
			deneyimYili: positive(tutor.exprienceYears),
			// Off until each review can be tied to a paid lesson (see api/tutor-reviews).
			puan: null,
			yorumlar: [],
			phone: tutor.phone || whatsappNumber() || contactPhone || null,
		};
	} catch (error) {
		console.warn(`Report tutor card skipped: ${error instanceof Error ? error.message : error}`);
		return null;
	}
}
