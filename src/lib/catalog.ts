import { GRADE_CHOICES } from "@/lib/subject-style";

export type CatalogFilters = {
	/** Grade number, 5–12. */
	sinif: number | null;
	/** Subject slug. */
	ders: string | null;
	/** Free-text search over title and description. */
	q: string;
};

export const isGrade = (grade: number) => (GRADE_CHOICES as readonly number[]).includes(grade);

/** Reads the catalog's filters from the URL, ignoring anything malformed. */
export function parseCatalogFilters(
	params: Record<string, string | string[] | undefined>,
): CatalogFilters {
	const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
	const grade = Number(first(params.sinif));
	return {
		sinif: isGrade(grade) ? grade : null,
		ders: first(params.ders)?.trim() || null,
		q: (first(params.q) ?? "").trim().slice(0, 80),
	};
}

/**
 * The catalog's address for a set of filters. A grade, and a grade with a subject, are pages of
 * their own (`/dersler/9-sinif`, `/dersler/9-sinif/matematik`) that a search engine can list.
 * A search, or a subject without a grade, stays a query on `/dersler`.
 */
export function catalogPath(filters: Partial<CatalogFilters>): string {
	const { sinif, ders, q } = filters;
	if (sinif && !q) return `/dersler/${sinif}-sinif${ders ? `/${encodeURIComponent(ders)}` : ""}`;
	const query = new URLSearchParams();
	if (sinif) query.set("sinif", String(sinif));
	if (ders) query.set("ders", ders);
	if (q) query.set("q", q);
	const text = query.toString();
	return text ? `/dersler?${text}` : "/dersler";
}

/** A lesson's own address, under its course: `/dersler/9-sinif-fizik/vektorler`. */
export function lessonPath(courseSlug: string, lessonSlug: string): string {
	return `/dersler/${courseSlug}/${encodeURIComponent(lessonSlug)}`;
}

/** Whether two paths are the same course's pages (the course itself, or any of its lessons). */
export function sameCourse(from: string, to: string): boolean {
	const course = (path: string) => /^\/dersler\/(?!\d{1,2}-sinif(?:\/|$))([^/]+)/.exec(path)?.[1];
	return course(from) !== undefined && course(from) === course(to);
}
