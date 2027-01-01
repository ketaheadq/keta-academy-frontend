import { buildLlmsIndex, TEXT_HEADERS } from "@/lib/llms";

/** /llms.txt: the site's map for AI assistants. */
export const revalidate = 2592000; // as in app/layout.tsx; saving a post refreshes it

export async function GET() {
	return new Response(await buildLlmsIndex(), { headers: TEXT_HEADERS });
}
