import { SITE_ORIGIN } from "./seo";

/**
 * IndexNow (indexnow.org): tells Bing, Yandex and the other participating engines that pages
 * were added or changed, so they crawl them within minutes instead of days. Bing's index also
 * feeds ChatGPT search and Copilot. Google does not take part; it reads the sitemap.
 *
 * The key is public by design: the engines fetch it from KEY_PATH to check that a submission
 * comes from the site's owner. It only has to stay the same once it is in use.
 */
export const INDEXNOW_KEY = "f161bb38e94fca63147fb2b4ea25a905";

/** At the site root, so the key covers every URL on the host. */
export const INDEXNOW_KEY_PATH = "/indexnow-key.txt";

/** Overridable only to test against a local server. */
const ENDPOINT = process.env.INDEXNOW_ENDPOINT || "https://api.indexnow.org/indexnow";
/** The protocol's limit per request. */
const BATCH = 10_000;

/** Submits absolute URLs of this site; returns the HTTP status of each batch. */
export async function submitToIndexNow(urls: string[]): Promise<number[]> {
	const host = new URL(SITE_ORIGIN).host;
	const own = [...new Set(urls)].filter((url) => {
		try {
			return new URL(url).host === host;
		} catch {
			return false;
		}
	});
	const statuses: number[] = [];
	for (let i = 0; i < own.length; i += BATCH) {
		const response = await fetch(ENDPOINT, {
			method: "POST",
			headers: { "Content-Type": "application/json; charset=utf-8" },
			body: JSON.stringify({
				host,
				key: INDEXNOW_KEY,
				keyLocation: `${SITE_ORIGIN}${INDEXNOW_KEY_PATH}`,
				urlList: own.slice(i, i + BATCH),
			}),
		});
		statuses.push(response.status);
	}
	return statuses;
}
