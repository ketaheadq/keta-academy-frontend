import { buildLlmsIndex, TEXT_HEADERS } from "@/lib/llms";

/** /llms.txt: the site's map for AI assistants. Rebuilt from the CMS at most every five minutes. */
export const revalidate = 300;

export async function GET() {
	return new Response(await buildLlmsIndex(), { headers: TEXT_HEADERS });
}
