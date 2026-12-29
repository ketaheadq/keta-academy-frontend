import { after } from "next/server";
import { maskPath, reportError } from "@/server/error-report";
import { body, error, json } from "@/server/http";

const text = (value: unknown, max: number) =>
	typeof value === "string" ? value.slice(0, max) : "";

/**
 * A page crashed in a visitor's browser (lib/report-client-error.ts). Nothing is stored and
 * nothing about the visitor is asked; the team gets an e-mail, a few an hour at most.
 */
export async function POST(request: Request) {
	const site = request.headers.get("sec-fetch-site");
	if (site && site !== "same-origin") return error(403, "Forbidden");
	const input = await body<Record<string, unknown>>(request);
	const message = text(input.mesaj, 1000);
	if (!message) return error(400, "mesaj gerekli");
	after(() =>
		reportError({
			source: "tarayici",
			error: { name: text(input.ad, 60), message },
			where: maskPath(text(input.sayfa, 500)) || "/",
		}),
	);
	return json({ data: { alindi: true } });
}
