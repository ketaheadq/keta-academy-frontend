import { db } from "@/server/db";
import { body, error, json, requireMember } from "@/server/http";

type Parsed<T> = { value: T } | { error: string };

const HEDEFLER = new Set(["okul", "lgs", "yks"]);

function parseSinif(raw: unknown): Parsed<number | null> {
	if (raw === null) return { value: null };
	const sinif = Number(raw);
	const valid = Number.isInteger(sinif) && sinif >= 5 && sinif <= 12;
	return valid ? { value: sinif } : { error: "Sınıf 5 ile 12 arasında olmalı" };
}

/** Anything but null or one of the three goals is refused, a value that is not text included. */
function parseHedef(raw: unknown): Parsed<string | null> {
	if (raw === null) return { value: null };
	const valid = typeof raw === "string" && HEDEFLER.has(raw);
	return valid ? { value: raw } : { error: "Hedef okul, lgs ya da yks olmalı" };
}

/**
 * PUT /api/profil { sinif?: 5–12 | null, hedef?: "okul" | "lgs" | "yks" | null }
 * Sets the signed-in student's grade and goal (signup step, Google sign-ups, later changes).
 */
export async function PUT(request: Request) {
	const { member } = await requireMember(request);
	if (!member) return error(401, "Giriş yapmanız gerekiyor");
	const input = await body<{ sinif?: unknown; hedef?: unknown }>(request);
	const data: { sinif?: number | null; hedef?: string | null } = {};
	if ("sinif" in input) {
		const sinif = parseSinif(input.sinif);
		if ("error" in sinif) return error(400, sinif.error);
		data.sinif = sinif.value;
	}
	if ("hedef" in input) {
		const hedef = parseHedef(input.hedef);
		if ("error" in hedef) return error(400, hedef.error);
		data.hedef = hedef.value;
	}
	if (!Object.keys(data).length) return error(400, "Güncellenecek alan yok");
	const sql = db();
	const [row] =
		await sql`update users set ${sql({ ...data, updated_at: new Date() })} where id = ${member.id} returning sinif, hedef`;
	return json({ sinif: row.sinif ?? null, hedef: row.hedef ?? null });
}
