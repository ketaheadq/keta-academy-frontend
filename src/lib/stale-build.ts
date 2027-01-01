/**
 * After a deploy, a page that was opened before it still runs the old build's scripts. When it
 * then moves to another page, it gets that page from the new build and asks for scripts the old
 * one does not have: the browser says "ChunkLoadError", or with Turbopack "Module … was
 * instantiated … but the module factory is not available". Vercel's Skew Protection would keep
 * such a page on its own build, but the Hobby plan does not have it, so the page loads itself
 * again instead, which is what pressing refresh does.
 */
const STALE_BUILD =
	/ChunkLoadError|Loading (CSS )?chunk \S+ failed|module factory is not available|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i;

/** How long a second failure on the same page counts as the same one: then it is reported. */
const WINDOW_MS = 30_000;
const KEY = "keta:eski-surum-yenileme";

/** Whether the error is a script of another build that the page could not load. */
export function isStaleBuildError(error: unknown): boolean {
	if (typeof error !== "object" || error === null) return STALE_BUILD.test(String(error));
	const { name, message } = error as { name?: unknown; message?: unknown };
	return STALE_BUILD.test(
		`${typeof name === "string" ? name : ""} ${typeof message === "string" ? message : ""}`,
	);
}

type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;

/**
 * Loads the page again when the error comes from a build that is no longer live, once per page
 * within `WINDOW_MS`: if it fails again right after, the fault is somewhere else and the caller
 * should show and report it. Returns whether the page is being loaded again.
 */
export function reloadOnceForStaleBuild(
	error: unknown,
	{
		storage = safeSessionStorage(),
		path = window.location.pathname,
		now = Date.now(),
		reload = () => window.location.reload(),
	}: { storage?: Storage | null; path?: string; now?: number; reload?: () => void } = {},
): boolean {
	if (!isStaleBuildError(error) || !storage) return false;
	try {
		const last = JSON.parse(storage.getItem(KEY) ?? "null") as {
			path?: string;
			at?: number;
		} | null;
		if (last?.path === path && typeof last.at === "number" && now - last.at < WINDOW_MS)
			return false;
		storage.setItem(KEY, JSON.stringify({ path, at: now }));
	} catch {
		// Storage that is full or blocked: reloading without a note could loop, so don't.
		return false;
	}
	reload();
	return true;
}

function safeSessionStorage(): Storage | null {
	try {
		return window.sessionStorage;
	} catch {
		return null;
	}
}
