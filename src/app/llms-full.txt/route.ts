import { buildLlmsFull, TEXT_HEADERS } from "@/lib/llms";

/** /llms-full.txt: every blog post in full, as one Markdown file. */
export const revalidate = 2592000; // as in app/layout.tsx; saving a post refreshes it

export async function GET() {
	return new Response(await buildLlmsFull(), { headers: TEXT_HEADERS });
}
