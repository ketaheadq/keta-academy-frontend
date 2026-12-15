import "server-only";
import { randomInt } from "node:crypto";
import { db } from "@/server/db";

/**
 * Tutor reviews and the purchase behind each one.
 *
 * Lessons are arranged and paid for off the site, so the admin enters each paid lesson as a
 * lesson record (ders_kayitlari: tutor, date, receipt number). The record gets a one-time code
 * for the student or parent; a member's first review of a tutor uses one up. Only reviews with
 * a valid record are shown or counted, everywhere: read them through `provenReviews`.
 */

/**
 * The reviews that a paid lesson stands behind, as a FROM clause: `r` is the review, `k` its
 * lesson record. The record must be for the same tutor, have a receipt and not be cancelled.
 */
export function provenReviews() {
	return db()`tutor_reviews r
		join ders_kayitlari k on k.id = r.ders_kaydi_id
			and k.iptal is not true and trim(coalesce(k.belge_no, '')) <> ''
		join tutoring_profiles o on o.id = k.ogretmen_id and o.document_id = r.tutor_document_id`;
}

/** "ahmet.yilmaz" → "Ah***": usernames can be e-mail prefixes, so never show them in full. */
export function maskName(username?: string | null) {
	const name = (username ?? "").trim();
	return name ? `${name.slice(0, 2)}***` : "Üye";
}

/** No 0/O, 1/I/L: the code is read out or typed from a message. */
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** A new one-time review code, e.g. "K7QF-2MXN-9TRA" (about 59 bits: not guessable). */
export function newReviewCode() {
	const group = () =>
		Array.from({ length: 4 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
	return [group(), group(), group()].join("-");
}

/** The code as stored, however it was typed: small letters, spaces or no dashes. */
function normalizeCode(code: string) {
	const plain = code.toUpperCase().replace(/[^0-9A-Z]/g, "");
	return plain.length === 12 ? (plain.match(/.{4}/g) ?? []).join("-") : null;
}

/** The member's valid lesson record with this tutor, or null: they may then write a review. */
export async function lessonRecordOf(memberId: number, tutorDocumentId: string) {
	const sql = db();
	const [row] = await sql`select k.id from ders_kayitlari k
		join tutoring_profiles o on o.id = k.ogretmen_id and o.document_id = ${tutorDocumentId}
		left join tutor_reviews r on r.ders_kaydi_id = k.id
		where k.kullanici_id = ${memberId} and k.iptal is not true
			and trim(coalesce(k.belge_no, '')) <> ''
			and (r.id is null or r.author_id = ${memberId})
		order by (r.id is not null) desc, k.id limit 1`;
	return (row?.id as number) ?? null;
}

/**
 * Gives the record with this code to the member and returns its id; null when the code is
 * wrong, used, cancelled or another tutor's. One statement, so two people can't use one code.
 */
export async function claimLessonRecord(memberId: number, tutorDocumentId: string, code: string) {
	const kod = normalizeCode(code);
	if (!kod) return null;
	const sql = db();
	const [row] = await sql`update ders_kayitlari k
		set kullanici_id = ${memberId}, kod_kullanim = now(), updated_at = now()
		from tutoring_profiles o
		where o.id = k.ogretmen_id and o.document_id = ${tutorDocumentId} and k.kod = ${kod}
			and k.kullanici_id is null and k.kod_kullanim is null and k.iptal is not true
			and trim(coalesce(k.belge_no, '')) <> ''
		returning k.id`;
	return (row?.id as number) ?? null;
}
