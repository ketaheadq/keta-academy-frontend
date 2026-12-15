import "server-only";
import { tutorPath } from "@/lib/cms";
import { getContactPage, getTutoringProfile } from "@/lib/content";
import type { RaporOgretmeni } from "@/lib/deneme";
import { db } from "@/server/db";
import { maskName, provenReviews } from "@/server/tutor-reviews";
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

		const sql = db();
		const [summary] = await sql`select count(*)::int as count, avg(r.rating)::float as average
			from ${provenReviews()} where r.tutor_document_id = ${tutor.documentId}`;
		// The newest ones whatever their rating: picking only the good ones would mislead parents.
		const reviews = await sql`select r.rating, r.comment, u.username from ${provenReviews()}
			left join users u on u.id = r.author_id
			where r.tutor_document_id = ${tutor.documentId}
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
