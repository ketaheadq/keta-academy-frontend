import { db } from "@/server/db";
import { body, error, json, requireMember } from "@/server/http";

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
		const sinif = input.sinif === null ? null : Number(input.sinif);
		if (sinif !== null && !(Number.isInteger(sinif) && sinif >= 5 && sinif <= 12))
			return error(400, "Sınıf 5 ile 12 arasında olmalı");
		data.sinif = sinif;
	}
	if ("hedef" in input) {
		// Anything but a string becomes "", which is not a valid hedef and is rejected below.
		const hedefText = typeof input.hedef === "string" ? input.hedef : "";
		const hedef = input.hedef === null ? null : hedefText;
		if (hedef !== null && !["okul", "lgs", "yks"].includes(hedef))
			return error(400, "Hedef okul, lgs ya da yks olmalı");
		data.hedef = hedef;
	}
	if (!Object.keys(data).length) return error(400, "Güncellenecek alan yok");
	const sql = db();
	const [row] =
		await sql`update users set ${sql({ ...data, updated_at: new Date() })} where id = ${member.id} returning sinif, hedef`;
	return json({ sinif: row.sinif ?? null, hedef: row.hedef ?? null });
}
