import { decodeSlug } from "@/lib/utils";
import { reportError } from "@/server/error-report";
import { error, json } from "@/server/http";
import { mobileContent } from "@/server/mobile-api";

type Params = { params: Promise<{ path: string[] }> };

/** Public content for the mobile app; see src/server/mobile-api.ts. */
export async function GET(request: Request, { params }: Params) {
	const path = (await params).path.map(decodeSlug);
	try {
		const data = await mobileContent(path, new URL(request.url).searchParams);
		if (data === undefined) return error(404, "Not Found");
		// A minute of caching keeps the database quiet; an edit in /admin shows up in the app after it.
		return json(
			{ data },
			{
				headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300" },
			},
		);
	} catch (e) {
		console.error("[mobile]", path.join("/"), e);
		await reportError({ source: "sunucu", error: e, where: `GET /api/mobile/${path[0]}` });
		return error(500, "Internal Server Error");
	}
}
