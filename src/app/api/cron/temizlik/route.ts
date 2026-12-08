import { db } from "@/server/db";
import { retentionDays } from "@/server/deneme/config";
import { error, json } from "@/server/http";

/**
 * Nightly cleanup (vercel.json → crons): deletes report requests, exam results and contact-form
 * messages older than the retention period (DENEME_RETENTION_DAYS, default 365, minimum 90 so
 * report links stay open at least 90 days).
 *
 * Vercel calls it with `Authorization: Bearer <CRON_SECRET>`; any other caller is refused.
 */
export async function GET(request: Request) {
	const secret = process.env.CRON_SECRET;
	if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`)
		return error(401, "Unauthorized");
	const before = new Date(Date.now() - retentionDays() * 24 * 60 * 60 * 1000);
	const sql = db();
	const talepler = await sql`delete from rapor_talepleri where created_at < ${before}`;
	const sonuclar = await sql`delete from sinav_sonuclari where created_at < ${before}`;
	const mesajlar = await sql`delete from iletisim_mesajlari where created_at < ${before}`;
	const result = {
		talepler: talepler.count,
		sonuclar: sonuclar.count,
		mesajlar: mesajlar.count,
		before: before.toISOString(),
	};
	console.info("[temizlik] Retention cleanup", result);
	return json({ data: result });
}
