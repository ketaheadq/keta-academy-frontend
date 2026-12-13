import "server-only";
import { db } from "@/server/db";

/**
 * The marketing funnel, from the site's own tables: an exam result (sinav_sonuclari), the report
 * request made for it (rapor_talepleri.sinav_sonucu_id) and how far the call went (its `durum`).
 * Everything is counted by exam result and dated by when the exam was solved, so a row's steps
 * always belong to the same people. The traffic source and campaign are the exam result's.
 *
 * Left out: results whose request was marked "Test". A trial run that never asked for a report
 * cannot be told apart from a real visitor and stays in.
 */

export const PERIODS = { "7": 7, "30": 30, "90": 90, tum: null } as const;
export type Period = keyof typeof PERIODS;

export type Counts = {
	/** Exams solved. */
	deneme: number;
	/** …of which a report was requested. */
	talep: number;
	/** …of which the family may be called (a parent's number, with consent). */
	aranabilir: number;
	/** …of which a call was made, answered or not. */
	arandi: number;
	/** …of which a meeting took place. */
	gorusme: number;
	/** …of which a package was bought. */
	paket: number;
	/** Requests whose report was opened at least once. */
	acildi: number;
	/** Requests that gave marketing consent. */
	izin: number;
};

export type Group = Counts & { name: string };

const TIME_ZONE = "Europe/Istanbul";

const COUNTS = `
	count(*)::int as deneme,
	count(*) filter (where talep)::int as talep,
	count(*) filter (where talep and durum is distinct from 'Uygun_degil')::int as aranabilir,
	count(*) filter (where durum in ('Arandi', 'Ulasilamadi', 'Gorusme_yapildi', 'Paket_aldi'))::int as arandi,
	count(*) filter (where durum in ('Gorusme_yapildi', 'Paket_aldi'))::int as gorusme,
	count(*) filter (where durum = 'Paket_aldi')::int as paket,
	count(*) filter (where ilk_acilma is not null)::int as acildi,
	count(*) filter (where pazarlama_izni)::int as izin`;

/** One row per exam result with its report request, without the results marked as tests. */
function results(since: Date | null) {
	const sql = db();
	return sql`
		select s.id, s.created_at, s.deneme_baslik,
			coalesce(nullif(trim(s.kaynak), ''), 'dogrudan') as kaynak,
			nullif(trim(s.utm->>'utm_campaign'), '') as kampanya,
			t.id is not null as talep, t.durum, t.ilk_acilma, t.pazarlama_izni
		from sinav_sonuclari s
		left join lateral (
			select r.id, r.durum, r.ilk_acilma, r.pazarlama_izni from rapor_talepleri r
			where r.sinav_sonucu_id = s.id order by r.id limit 1
		) t on true
		where ${since ? sql`s.created_at >= ${since}` : sql`true`}
			and not exists (
				select 1 from rapor_talepleri x where x.sinav_sonucu_id = s.id and x.durum = 'Test'
			)`;
}

/** Referring sites and utm_source values that mean the same place, under one name. */
const SOURCES: [RegExp, string][] = [
	[/^(dogrudan|direct|\(direct\)|none)$/, "Doğrudan"],
	[/chatgpt|openai/, "ChatGPT"],
	[/perplexity/, "Perplexity"],
	[/gemini|bard\.google/, "Gemini"],
	[/copilot/, "Copilot"],
	[/claude\.ai/, "Claude"],
	[/instagram|^ig$/, "Instagram"],
	[/facebook|^fb$|fb\.com|fb\.me/, "Facebook"],
	[/youtube|youtu\.be/, "YouTube"],
	[/google/, "Google"],
	[/bing/, "Bing"],
	[/yandex/, "Yandex"],
	[/duckduckgo/, "DuckDuckGo"],
	[/whatsapp|wa\.me/, "WhatsApp"],
	[/tiktok/, "TikTok"],
	[/telegram|^t\.me$/, "Telegram"],
	[/twitter|^t\.co$|^x\.com$/, "X (Twitter)"],
	[/linkedin|lnkd\.in/, "LinkedIn"],
];

export function sourceName(raw: string) {
	const value = raw.trim().toLowerCase();
	return SOURCES.find(([pattern]) => pattern.test(value))?.[1] ?? raw.trim();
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
