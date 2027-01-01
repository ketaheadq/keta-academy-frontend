/**
 * What a page hands to a component that runs in the browser is written into the HTML a second
 * time, as data. Content from the database carries a lot nothing in the course player reads: each
 * file's storage details, dates, the search-engine texts. Leaving those out roughly halves a
 * course page.
 */
const UNREAD = new Set([
	"hash",
	"mime",
	"provider",
	"provider_metadata",
	"formats",
	"previewUrl",
	"createdAt",
	"updatedAt",
	"publishedAt",
	"SEO",
	"course_lessons", // the lessons themselves are handed over on their own
]);

/** A copy of `value` without the fields no browser component reads, at any depth. */
export function forBrowser<T>(value: T): T {
	if (Array.isArray(value)) return value.map(forBrowser) as T;
	if (value === null || typeof value !== "object") return value;
	return Object.fromEntries(
		Object.entries(value)
			.filter(([key]) => !UNREAD.has(key))
			.map(([key, inner]) => [key, forBrowser(inner)]),
	) as T;
}
