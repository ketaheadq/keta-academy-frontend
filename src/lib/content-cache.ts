import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";

/**
 * Keeps what a database read returned for an hour, for pages that are rendered on every visit
 * (/dersler reads the address's query) and for what several cached pages share: without it each visit, and each click
 * on a lesson, reads Supabase again and counts toward its egress quota. Saving in /admin or
 * through the content API empties it right away (revalidatePath("/", "layout")). A failed read
 * throws and is not kept, so catch errors outside.
 *
 * The result has to survive JSON. It also outlives a deploy: change `key` when its shape changes.
 */
export function cachedRead<Args extends unknown[], T>(
	key: string,
	read: (...args: Args) => Promise<T>,
): (...args: Args) => Promise<T> {
	// React's cache on top: a page and its metadata ask for the same thing at the same time.
	return cache(unstable_cache(read, [key], { revalidate: 3600 }));
}
