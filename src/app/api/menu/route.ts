import { getBlogMenu } from "@/lib/menu";

/** The blog menu as it is now, for a page cached before the newest post came out (use-blog-menu.ts). */
export const revalidate = 2592000; // as in app/layout.tsx; saving a post refreshes it

export async function GET() {
	return Response.json(await getBlogMenu());
}
