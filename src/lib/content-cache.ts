import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";

/** One day in seconds. */
export const DAY = 24 * 60 * 60;

/** As long as the pages themselves (`revalidate` in app/layout.tsx): the shortest on a page wins. */
const LIFETIME = 30 * DAY;

/** How soon a page that had to leave a part out is built again, in seconds. */
const RETRY = 5 * 60;

/** On every page that reads the list of all exams. */
export const EXAMS_TAG = "exams";

/** On every page that reads the list of all courses, which has how many lessons each one has. */
export const COURSES_TAG = "courses";

/** On the pages of one course: what they show of its lessons, and of the exams about them. */
export const courseTag = (courseId: number) => `course-${courseId}`;

/**
 * Keeps what a database read returned, for pages that are rendered on every visit (a filtered
 * /dersler) and for what many cached pages share: without it each visit, and each click on a
 * lesson, reads Supabase again and counts toward its egress quota. Saving in /admin or through
 * the content API empties what it changed (server/content/refresh.ts), and every build starts
 * empty. A `tags` entry can be emptied on its own, together with the pages that read it.
 *
 * A failed read throws and is not kept (see `readOr`). The result has to survive JSON.
 */
export function cachedRead<Args extends unknown[], T>(
	key: string,
	read: (...args: Args) => Promise<T>,
	{ tags, seconds = LIFETIME }: { tags?: (...args: Args) => string[]; seconds?: number } = {},
): (...args: Args) => Promise<T> {
	// React's cache on top: a page and its metadata ask for the same thing at the same time.
	return cache((...args: Args) =>
		unstable_cache(read, [process.env.BUILD_KEY ?? "", key], {
			revalidate: seconds,
			tags: tags?.(...args),
		})(...args),
	);
}

/**
 * Has the page being rendered built again within `seconds`, before its own time is up. Next.js
 * has no call for that, but a page lives only as long as the shortest-lived thing it reads.
 */
export async function refreshWithin(seconds: number) {
	if (seconds >= LIFETIME) return;
	try {
		await unstable_cache(() => Promise.resolve(null), ["refresh-within"], {
			revalidate: Math.max(1, Math.ceil(seconds)),
		})();
	} catch {
		// Outside Next.js (a test, a script) there is no page to build again.
	}
}

/**
 * For a part the page can do without: `fallback` when it can't be read, and the page is built
 * again in a few minutes. Never catch a page's main content like this: thrown, the error keeps
 * the last good copy, while a fallback would take its place.
 */
export async function readOr<T>(read: Promise<T>, fallback: T): Promise<T> {
	try {
		return await read;
	} catch (error) {
		console.error("Left out of a page:", error);
		await refreshWithin(RETRY);
		return fallback;
	}
}
