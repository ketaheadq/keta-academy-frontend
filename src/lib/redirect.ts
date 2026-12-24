// Where a visitor goes back to after signing in: the `?redirect=` of /giris and /kayit-ol.

/** Signing in from these has no page to go back to. */
const NO_RETURN = ["/giris", "/kayit-ol", "/auth"];

/** Only paths on this site, so a crafted `?redirect=` cannot send someone elsewhere. */
export function safeRedirect(redirect: string | null | undefined): string {
	if (!redirect?.startsWith("/")) return "/";
	// Parsed as the browser would: `//host`, `/\host` and tabs or newlines can all leave the site.
	const url = new URL(redirect, "http://site.invalid");
	if (url.origin !== "http://site.invalid" || url.pathname.startsWith("//")) return "/";
	return url.pathname + url.search + url.hash;
}

/** `/giris` or `/kayit-ol`, carrying the page to return to. */
export function authHref(page: "/giris" | "/kayit-ol", from: string | null | undefined): string {
	const target = safeRedirect(from);
	const stays = NO_RETURN.some((path) => target === path || target.startsWith(`${path}/`));
	return target === "/" || stays ? page : `${page}?redirect=${encodeURIComponent(target)}`;
}
