/** Settings for the free mock exams ("deneme sınavları"). See README → Alınan kararlar. */

/** The "X öğrenci çözdü" counter appears only from this many results on. */
export const SOLVED_COUNTER_THRESHOLD = 50;
/** The student's rank among participants appears only from this many results on. */
export const RANK_THRESHOLD = 30;
/** How many weakest topics the report lists. */
export const WEAK_TOPIC_COUNT = 3;
/** Videos suggested per weak topic. */
export const VIDEOS_PER_TOPIC = 2;
/** Max report requests per phone number in 24 hours (limits abuse). */
export const MAX_REQUESTS_PER_PHONE_PER_DAY = 3;

/** An exam handed in with fewer answers gets a report without the AI comment. */
export const MIN_ANSWERS_FOR_COMMENT = 5;
/** AI comments for one browser visit in 24 hours; further reports open without one. */
export const MAX_COMMENTS_PER_VISIT_PER_DAY = 5;
/** AI comments for the whole site in 24 hours: the ceiling of what a flood of exams can cost. */
export const maxCommentsPerDay = () => {
	const limit = Number.parseInt(process.env.YORUM_GUNLUK_SINIRI || "", 10);
	return Number.isFinite(limit) && limit >= 0 ? limit : 300;
};

export const siteUrl = () =>
	(
		process.env.PUBLIC_SITE_URL ||
		process.env.NEXT_PUBLIC_FRONTEND_URL ||
		process.env.FRONTEND_URL ||
		"http://localhost:3000"
	).replace(/\/$/, "");

export const whatsappNumber = () => (process.env.WHATSAPP_NUMBER || "").trim();

/**
 * The tutor who reviews reports with families in the free 15-minute call (/ozel-ders/<slug>).
 * The report screen shows their profile card, real rating and reviews next to the offer.
 */
export const raporOgretmeniSlug = () => (process.env.RAPOR_OGRETMENI_SLUG || "caglar-hoca").trim();

/** Days to keep report requests and exam results before the daily cleanup deletes them. */
export const retentionDays = () => {
	const days = Number.parseInt(process.env.DENEME_RETENTION_DAYS || "", 10);
	return Number.isFinite(days) && days >= 90 ? days : 365;
};

export const UIDS = {
	deneme: "api::deneme.deneme",
	konu: "api::konu.konu",
	sonuc: "api::sinav-sonucu.sinav-sonucu",
	talep: "api::rapor-talebi.rapor-talebi",
	lesson: "api::lesson.lesson",
	courseLesson: "api::course-lesson.course-lesson",
} as const;
