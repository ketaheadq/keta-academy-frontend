import "server-only";
import {
	AI_QUESTIONS,
	AI_RESULTS,
	AI_SOURCE_NAMES,
	AI_TOOLS,
	type AiEntry,
	type AiResult,
	isMonth,
} from "@/lib/ai-visibility";
import { sourceName } from "@/lib/traffic-source";
import { requireAdmin } from "@/server/admin/session";
import { db } from "@/server/db";

/**
 * The AI visibility log: one row per month, assistant and question (table ai_gorunurluk). Like
 * yonetim_belgeleri, the table is created on the first save if it is missing, so a deployment
 * needs no manual step; migrations/2026-12-13-ai-gorunurluk.sql holds the same statement.
 */

const TIME_ZONE = "Europe/Istanbul";

/** "undefined_table": nothing has been saved yet. */
const tableMissing = (error: unknown) => (error as { code?: string })?.code === "42P01";

export function currentMonth() {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: TIME_ZONE,
		year: "numeric",
		month: "2-digit",
	}).formatToParts(new Date());
	const part = (type: string) => parts.find((p) => p.type === type)?.value;
	return `${part("year")}-${part("month")}`;
}

/** Every saved entry, all months. */
export async function aiEntries(): Promise<AiEntry[]> {
	await requireAdmin();
	const sql = db();
	try {
		const rows =
			await sql`select ay, arac, soru, sonuc, ilk_kaynak from ai_gorunurluk order by ay, arac, soru`;
		return rows.map((row) => ({
			ay: row.ay,
			arac: row.arac,
			soru: row.soru,
			sonuc: row.sonuc,
			ilkKaynak: row.ilk_kaynak,
		}));
	} catch (error) {
		if (tableMissing(error)) return [];
		throw error;
	}
}

/** Saves one cell; a cell with neither a result nor a source is removed. */
export async function saveAiEntry(entry: AiEntry) {
	const valid =
		isMonth(entry.ay) &&
		AI_TOOLS.some((tool) => tool.key === entry.arac) &&
		AI_QUESTIONS.some((question) => question.no === entry.soru) &&
		(entry.sonuc === null || AI_RESULTS.some((result) => result.value === entry.sonuc));
	if (!valid) throw new Error("Geçersiz kayıt");
	const sql = db();
	const source = entry.ilkKaynak?.trim().slice(0, 200) || null;
	const sonuc: AiResult | null = entry.sonuc;
	const save = () =>
		sonuc === null && source === null
			? sql`delete from ai_gorunurluk
				where ay = ${entry.ay} and arac = ${entry.arac} and soru = ${entry.soru}`
			: sql`insert into ai_gorunurluk (ay, arac, soru, sonuc, ilk_kaynak, updated_at)
				values (${entry.ay}, ${entry.arac}, ${entry.soru}, ${sonuc}, ${source}, now())
				on conflict (ay, arac, soru) do update
					set sonuc = excluded.sonuc, ilk_kaynak = excluded.ilk_kaynak, updated_at = now()`;
	try {
		await save();
	} catch (error) {
		if (!tableMissing(error)) throw error;
		await sql`create table if not exists ai_gorunurluk (
			ay text not null,
			arac text not null,
			soru integer not null,
			sonuc text,
			ilk_kaynak text,
			updated_at timestamptz not null default now(),
			primary key (ay, arac, soru)
		)`;
		await save();
	}
}

/**
 * Exams solved by visitors who arrived from an AI assistant, per month: the traffic the log is
 * meant to grow. Results whose report request was marked "Test" are left out, as in the funnel.
 */
export async function aiExamsByMonth(): Promise<Map<string, number>> {
	await requireAdmin();
	const sql = db();
	const rows = await sql`
		select to_char(s.created_at at time zone ${TIME_ZONE}, 'YYYY-MM') as ay, s.kaynak,
			count(*)::int as adet
		from sinav_sonuclari s
		where s.kaynak is not null
			and not exists (
				select 1 from rapor_talepleri x where x.sinav_sonucu_id = s.id and x.durum = 'Test'
			)
		group by 1, 2`;
	const months = new Map<string, number>();
	for (const row of rows) {
		if (!AI_SOURCE_NAMES.includes(sourceName(row.kaynak))) continue;
		months.set(row.ay, (months.get(row.ay) ?? 0) + row.adet);
	}
	return months;
}
