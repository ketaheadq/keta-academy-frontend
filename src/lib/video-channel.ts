import "server-only";
import { DAY, refreshWithin } from "@/lib/content-cache";
import { extractYouTubeVideoId } from "@/lib/utils";

/** Who published a lesson video: the channel's name and its page on YouTube. */
export type VideoChannel = { name: string; url: string };

/**
 * The YouTube channel a lesson video belongs to, from YouTube's public oEmbed endpoint. Asked by
 * the server, never the visitor's browser: opening a lesson must not reach YouTube before the
 * visitor presses play. Kept for a month; null when YouTube does not answer or the video is gone.
 */
export async function getVideoChannel(videoUrl?: string | null): Promise<VideoChannel | null> {
	const id = videoUrl ? extractYouTubeVideoId(videoUrl) : null;
	if (!id) return null;
	const watch = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
	try {
		const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${watch}`, {
			next: { revalidate: 30 * DAY },
			signal: AbortSignal.timeout(3000),
		});
		// A removed or private video has no channel to name; a busy YouTube may answer tomorrow.
		if (response.status === 429 || response.status >= 500) throw new Error("YouTube is busy");
		if (!response.ok) return null;
		const { author_name: name, author_url: url } = await response.json();
		if (typeof name !== "string" || !name.trim() || typeof url !== "string") return null;
		return url.startsWith("https://www.youtube.com/") ? { name: name.trim(), url } : null;
	} catch {
		await refreshWithin(DAY);
		return null;
	}
}
