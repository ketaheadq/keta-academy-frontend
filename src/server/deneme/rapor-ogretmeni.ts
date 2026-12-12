import "server-only";
import { getContactPage, getTutoringProfile } from "@/lib/content";
import type { RaporOgretmeni } from "@/lib/deneme";
import { tutorPath } from "@/lib/strapi";
import { db } from "@/server/db";
import { raporOgretmeniSlug, whatsappNumber } from "./config";

/** "ahmet.yilmaz" → "Ah***", as the tutor page shows reviewers. */
function maskName(username?: string | null) {
	const name = (username ?? "").trim();
	return name ? `${name.slice(0, 2)}***` : "Üye";
}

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

		const sql = db();
		const [summary] = await sql`select count(*)::int as count, avg(rating)::float as average
			from tutor_reviews where tutor_document_id = ${tutor.documentId}`;
		const reviews = await sql`select r.rating, r.comment, u.username from tutor_reviews r
			left join users u on u.id = r.author_id
			where r.tutor_document_id = ${tutor.documentId} and r.rating >= 4
				and length(trim(coalesce(r.comment, ''))) >= 20
			order by r.updated_at desc, r.id desc limit 2`;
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
			puan: summary?.count > 0 ? { count: summary.count, average: summary.average } : null,
			yorumlar: reviews.map((r) => ({
				comment: String(r.comment).trim(),
				author: maskName(r.username),
				rating: r.rating as number,
			})),
			phone: tutor.phone || whatsappNumber() || contactPhone || null,
		};
	} catch (error) {
		console.warn(`Report tutor card skipped: ${error instanceof Error ? error.message : error}`);
		return null;
	}
}
