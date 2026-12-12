import { INDEXNOW_KEY } from "@/lib/indexnow";

/** The IndexNow key file: the engines fetch it to verify our submissions (see lib/indexnow.ts). */
export function GET() {
	return new Response(INDEXNOW_KEY, {
		headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" },
	});
}
