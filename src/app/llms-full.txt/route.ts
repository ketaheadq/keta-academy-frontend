import { buildLlmsFull, TEXT_HEADERS } from "@/lib/llms";

/** /llms-full.txt: every blog post in full, as one Markdown file. */
export const revalidate = 3600;

export async function GET() {
	return new Response(await buildLlmsFull(), { headers: TEXT_HEADERS });
}
