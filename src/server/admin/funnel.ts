import "server-only";
import { sourceName, TRIAL_SOURCE } from "@/lib/traffic-source";
import { requireAdmin } from "@/server/admin/session";
import { db } from "@/server/db";

/**
 * The marketing funnel, from the site's own tables: an exam result (sinav_sonuclari), the
 * number left for it (rapor_talepleri.sinav_sonucu_id) and how far the call went (its `durum`).
 * Everything is counted by exam result and dated by when the exam was solved, so a row's steps
 * always belong to the same people. The traffic source and campaign are the exam result's.
 *
 * Left out: results whose request was marked "Test", and trial runs (TRIAL_SOURCE).
 */

export const PERIODS = { "7": 7, "30": 30, "90": 90, tum: null } as const;
export type Period = keyof typeof PERIODS;

export type Counts = {
	/** Exams solved. */
	deneme: number;
	/** …of which a phone number was left. */
	talep: number;
	/** …of which the family may be called (a parent's number, with consent). */
	aranabilir: number;
	/** …of which a call was made, answered or not. */
	arandi: number;
	/** …of which a meeting took place. */
	gorusme: number;
	/** …of which a package was bought. */
	paket: number;
	/** …of which the PDF report was opened at least once. */
	acildi: number;
	/** Requests that gave marketing consent. */
	izin: number;
};

export type Group = Counts & { name: string };

const TIME_ZONE = "Europe/Istanbul";

const COUNTS = `
	count(*)::int as deneme,
	count(*) filter (where talep)::int as talep,
	count(*) filter (where aranabilir)::int as aranabilir,
	count(*) filter (where arandi)::int as arandi,
	count(*) filter (where gorusme)::int as gorusme,
	count(*) filter (where paket)::int as paket,
	count(*) filter (where acildi)::int as acildi,
	count(*) filter (where izin)::int as izin`;

/** One row per exam result with its report request, without the results marked as tests. */
function results(since: Date | null) {
	const sql = db();
	const inPeriod = since ? sql`s.created_at >= ${since}` : sql`true`;
	return sql`
		select s.id, s.created_at, s.deneme_baslik,
			coalesce(nullif(trim(s.kaynak), ''), 'dogrudan') as kaynak,
			nullif(trim(s.utm->>'utm_campaign'), '') as kampanya,
			coalesce(t.talep, false) as talep, coalesce(t.aranabilir, false) as aranabilir,
			coalesce(t.arandi, false) as arandi, coalesce(t.gorusme, false) as gorusme,
			coalesce(t.paket, false) as paket,
			coalesce(t.acildi, false) or p.ilk_acilma is not null as acildi,
			coalesce(t.izin, false) as izin
		from sinav_sonuclari s
		left join lateral (
			-- A result can have several requests (the student's own number, then a parent's):
			-- it reaches a step when any of them does.
			select true as talep,
				bool_or(r.durum is distinct from 'Uygun_degil') as aranabilir,
				bool_or(r.durum in ('Arandi', 'Ulasilamadi', 'Gorusme_yapildi', 'Paket_aldi')) as arandi,
				bool_or(r.durum in ('Gorusme_yapildi', 'Paket_aldi')) as gorusme,
				bool_or(r.durum = 'Paket_aldi') as paket,
				bool_or(r.ilk_acilma is not null) as acildi,
				bool_or(coalesce(r.pazarlama_izni, false)) as izin
			from rapor_talepleri r where r.sinav_sonucu_id = s.id
			having count(*) > 0
		) t on true
		left join sinav_raporlari p on p.sonuc_id = s.id
		where ${inPeriod}
			and lower(trim(coalesce(s.kaynak, ''))) <> ${TRIAL_SOURCE}
			and not exists (
				select 1 from rapor_talepleri x where x.sinav_sonucu_id = s.id and x.durum = 'Test'
			)`;
}

const EMPTY: Counts = {
	deneme: 0,
	talep: 0,
	aranabilir: 0,
	arandi: 0,
	gorusme: 0,
	paket: 0,
	acildi: 0,
	izin: 0,
};
const KEYS = Object.keys(EMPTY) as (keyof Counts)[];

/** Sums rows that share a name, largest first; past `limit` the tail becomes one "Diğer" row. */
function grouped(rows: Group[], limit: number): Group[] {
	const byName = new Map<string, Group>();
	for (const row of rows) {
		const sum = byName.get(row.name) ?? { ...EMPTY, name: row.name };
		for (const key of KEYS) sum[key] += row[key];
		byName.set(row.name, sum);
	}
	const sorted = [...byName.values()].sort((a, b) => b.deneme - a.deneme || b.talep - a.talep);
	if (sorted.length <= limit) return sorted;
	const other: Group = { ...EMPTY, name: "Diğer" };
	for (const row of sorted.slice(limit - 1)) for (const key of KEYS) other[key] += row[key];
	return [...sorted.slice(0, limit - 1), other];
}

export async function funnel(period: Period) {
	await requireAdmin();
	const sql = db();
	const days = PERIODS[period];
	const since = days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;
	const [rows, weeks] = await Promise.all([
		// One pass: the total, then the same counts per source, per campaign and per exam.
		sql`with sonuc as (${results(since)})
			select grouping(kaynak, kampanya, deneme_baslik)::int as grup,
				kaynak, kampanya, deneme_baslik, ${sql.unsafe(COUNTS)}
			from sonuc
			group by grouping sets ((), (kaynak), (kampanya), (deneme_baslik))`,
		sql`with sonuc as (${results(new Date(Date.now() - 13 * 7 * 24 * 60 * 60 * 1000))})
			select to_char(h.hafta, 'YYYY-MM-DD') as hafta,
				count(s.id)::int as deneme, count(s.id) filter (where s.talep)::int as talep
			from generate_series(
				date_trunc('week', now() at time zone ${TIME_ZONE}) - interval '11 weeks',
				date_trunc('week', now() at time zone ${TIME_ZONE}),
				interval '1 week'
			) as h(hafta)
			left join sonuc s on date_trunc('week', s.created_at at time zone ${TIME_ZONE}) = h.hafta
			group by h.hafta order by h.hafta`,
	]);
	const counts = (row: Record<string, unknown>) =>
		Object.fromEntries(KEYS.map((key) => [key, Number(row[key] ?? 0)])) as Counts;
	// grouping() is a bit mask of the columns that are NOT part of the row's group.
	const of = (mask: number) => rows.filter((row) => row.grup === mask);
	const total = of(7)[0];
	return {
		total: total ? counts(total) : EMPTY,
		sources: grouped(
			of(3).map((row) => ({ ...counts(row), name: sourceName(row.kaynak) })),
			10,
		),
		campaigns: grouped(
			of(5)
				.filter((row) => row.kampanya)
				.map((row) => ({ ...counts(row), name: row.kampanya })),
			10,
		),
		exams: grouped(
			of(6).map((row) => ({ ...counts(row), name: row.deneme_baslik ?? "(adsız deneme)" })),
			10,
		),
		weeks: weeks.map((row) => ({
			start: row.hafta as string,
			deneme: row.deneme as number,
			talep: row.talep as number,
		})),
	};
}
