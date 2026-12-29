import { getRaporOzeti } from "@/lib/deneme-server";
import { error, json } from "@/server/http";

/** Minimal info for the report page and the "add a parent's number" page. */
export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
	const rapor = await getRaporOzeti((await params).key);
	return rapor ? json({ data: rapor }) : error(404, "Not Found");
}
