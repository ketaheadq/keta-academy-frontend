import { listDenemeler } from "@/server/deneme/service";
import { json } from "@/server/http";

export async function GET() {
	return json({ data: await listDenemeler() });
}
