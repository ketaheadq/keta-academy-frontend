import sitemap from "@/app/sitemap";
import { submitToIndexNow } from "@/lib/indexnow";
import { error, hasBearer, json } from "@/server/http";

/**
 * Nightly IndexNow ping (vercel.json → crons): sends Bing, Yandex and the other IndexNow
 * engines every sitemap URL that changed in the last 26 hours (a little over a day, so a late
 * run misses nothing). `?tumu=1` sends every URL in the sitemap, for the first run or after a
 * large change.
 *
 * Vercel calls it with `Authorization: Bearer <CRON_SECRET>`; any other caller is refused.
 */
const WINDOW_MS = 26 * 60 * 60 * 1000;

export async function GET(request: Request) {
	if (!hasBearer(request, process.env.CRON_SECRET)) return error(401, "Unauthorized");

	const all = new URL(request.url).searchParams.get("tumu") === "1";
	const since = Date.now() - WINDOW_MS;
	// A failed read stops the sitemap; tried twice, so a brief one does not cost the night's ping.
	const urls = (await sitemap().catch(() => sitemap()))
		.filter(
			(entry) => all || (entry.lastModified && new Date(entry.lastModified).getTime() >= since),
		)
		.map((entry) => entry.url);

	const statuses = urls.length ? await submitToIndexNow(urls) : [];
	// 200 and 202 mean accepted; 403 means the key file could not be read at the time.
	const result = { gonderilen: urls.length, tumu: all, durum: statuses };
	console.info("[indexnow]", result);
	return json({ data: result });
}
