import { decodeSlug } from "@/lib/utils";
import { denemeDetail } from "@/server/deneme/service";
import { error, json } from "@/server/http";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
	const deneme = await denemeDetail(decodeSlug((await params).slug));
	return deneme ? json({ data: deneme }) : error(404, "Not Found");
}
