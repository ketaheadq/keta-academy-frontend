import { lessonPath } from "@/lib/catalog";
import "server-only";
import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { TRIAL_SOURCE } from "@/lib/traffic-source";
import { db } from "@/server/db";
import { reportError } from "@/server/error-report";
import { type CommentInput, type ReportComment, writeComment } from "./ai";
import {
	MAX_COMMENTS_PER_VISIT_PER_DAY,
	MAX_REQUESTS_PER_PHONE_PER_DAY,
	MIN_ANSWERS_FOR_COMMENT,
	maxCommentsPerDay,
	RANK_THRESHOLD,
	SOLVED_COUNTER_THRESHOLD,
	siteUrl,
	VIDEOS_PER_TOPIC,
	WEAK_TOPIC_COUNT,
} from "./config";
import { notifyTeam } from "./notify";
import { maskMobile, normalizeMobile } from "./phone";
import { LETTERS, type QuestionForScoring, type TopicStat, weakestTopics } from "./scoring";
import { blocksToText } from "./text";
import { videoSolutions } from "./video";

/**
 * Free mock exams (deneme sınavları): the answer key and the solutions leave the server only with
 * the result of a finished exam.
 * Questions live in `denemeler.sorular` (JSON); each question's topic is a konu documentId.
 */

export const newKey = () => randomBytes(24).toString("base64url");

type Media = {
	url?: string;
	alternativeText?: string | null;
	width?: number;
	height?: number;
} | null;
export type Soru = {
	metin: unknown;
	gorsel?: Media;
	secenekler?: { metin?: string | null; gorsel?: Media }[];
	dogruSecenek: (typeof LETTERS)[number];
	zorluk?: string;
	/** documentId of the konu, resolved to { id, ad, slug } on load. */
	konu?: string | { id: number; ad: string; slug: string } | null;
	cozum?: unknown;
	/** Link to the question's video solution. Never sent before the exam is finished. */
	videoCozum?: string | null;
};
type Konu = { id: number; ad: string; slug: string; documentId: string };

const media = (m: Media | undefined) =>
	m?.url ? { url: m.url, alt: m.alternativeText ?? "", width: m.width, height: m.height } : null;

/** Local uploads are relative ("/uploads/…"); make them absolute so the PDF can fetch them. */
function absoluteMedia(m: Media | undefined) {
	if (!m?.url) return null;
	return /^https?:\/\//.test(m.url) ? m.url : `${siteUrl()}${m.url}`;
}

async function konularById(documentIds: string[]): Promise<Map<string, Konu>> {
	if (!documentIds.length) return new Map();
	const sql = db();
	const rows =
		await sql`select id, document_id, ad, slug from konular where document_id in ${sql(documentIds)}`;
	return new Map(
		rows.map((r) => [
			r.document_id as string,
			{ id: r.id, ad: r.ad, slug: r.slug, documentId: r.document_id },
		]),
	);
}

/** Questions with their konu resolved. */
async function withTopics(
	sorular: Soru[],
): Promise<(Soru & { konu: { id: number; ad: string; slug: string } | null })[]> {
	const ids = [
		...new Set(sorular.map((s) => (typeof s.konu === "string" ? s.konu : null)).filter(Boolean)),
	] as string[];
	const konular = await konularById(ids);
	return sorular.map((s) => {
		const konu = typeof s.konu === "string" ? (konular.get(s.konu) ?? null) : (s.konu ?? null);
		return { ...s, konu: konu ? { id: konu.id, ad: konu.ad, slug: konu.slug } : null };
	});
}

// biome-ignore lint/suspicious/noExplicitAny: database row
type Row = Record<string, any>;

/**
 * Published exams with their class, subject, topics and solver count. Lists pass
 * `withQuestions: false`: they show only how many questions an exam has, so the database
 * counts them instead of sending every exam's questions (on the home page, the sitemap and
 * each written-exam page). Every byte read from Supabase counts toward its egress quota.
 */
async function publishedDenemeRows(
	where: { slug?: string; documentId?: string; courseId?: number } = {},
	{ withQuestions = true } = {},
) {
	const sql = db();
	const slugFilter = where.slug ? sql`and d.slug = ${where.slug}` : sql``;
	const documentFilter = where.documentId ? sql`and d.document_id = ${where.documentId}` : sql``;
	const courseFilter = where.courseId
		? sql`and exists (select 1 from courses c join courses_grades cg on cg.source_id = c.id
			where c.id = ${where.courseId} and c.subject_id = d.ders_id and cg.target_id = d.sinif_id)`
		: sql``;
	const columns = withQuestions
		? sql`d.*`
		: sql`d.id, d.document_id, d.baslik, d.slug, d.aciklama, d.sinav_turu, d.sinif_id, d.ders_id,
			d.sure_dakika, d.one_cikan, d.seo, d.created_at, d.updated_at, d.published_at,
			case jsonb_typeof(d.sorular) when 'array' then jsonb_array_length(d.sorular) else 0 end
				as soru_sayisi`;
	return await sql`
		select ${columns}, g.title as sinif_title, g.slug as sinif_slug, s.title as ders_title, s.slug as ders_slug,
			coalesce((select json_agg(json_build_object('ad', k.ad, 'slug', k.slug) order by j.position)
				from denemeler_konular j join konular k on k.id = j.target_id where j.source_id = d.id), '[]') as konular,
			(select count(*)::int from sinav_sonuclari r where r.deneme_id = d.id) as cozen
		from denemeler d
		left join grades g on g.id = d.sinif_id
		left join subjects s on s.id = d.ders_id
		where d.published_at is not null
		${slugFilter}
		${documentFilter}
		${courseFilter}`;
}

function summary(d: Row) {
	const seo = d.seo as Row | null;
	return {
		documentId: d.document_id,
		baslik: d.baslik,
		slug: d.slug,
		aciklama: d.aciklama ?? "",
		sinavTuru: d.sinav_turu,
		sinif: d.sinif_title ? { title: d.sinif_title, slug: d.sinif_slug } : null,
		ders: d.ders_title ? { title: d.ders_title, slug: d.ders_slug } : null,
		konular: d.konular ?? [],
		sureDakika: d.sure_dakika,
		soruSayisi: d.soru_sayisi ?? (d.sorular ?? []).length,
		oneCikan: Boolean(d.one_cikan),
		// Shown only once real numbers are meaningful.
		cozenSayisi: d.cozen >= SOLVED_COUNTER_THRESHOLD ? d.cozen : null,
		SEO: seo
			? {
					metaTitle: seo.metaTitle,
					metaDescription: seo.metaDescription,
					keywords: seo.keywords ?? null,
					metaImage: media(seo.metaImage),
				}
			: null,
		publishedAt: d.published_at ? new Date(d.published_at).toISOString() : null,
	};
}

/** Every published exam, or those of a course's subject and grades; the featured ones first. */
export async function listDenemeler(courseId?: number) {
	const rows = await publishedDenemeRows({ courseId }, { withQuestions: false });
	return rows
		.map(summary)
		.sort(
			(a, b) =>
				Number(b.oneCikan) - Number(a.oneCikan) ||
				String(b.publishedAt).localeCompare(String(a.publishedAt)),
		);
}

/** Questions as the exam page shows them: no answer key, no solutions. */
export function examQuestions(sorular: Soru[]) {
	return sorular.map((soru, index) => ({
		no: index + 1,
		metin: soru.metin,
		gorsel: media(soru.gorsel),
		secenekler: (soru.secenekler ?? []).slice(0, LETTERS.length).map((s, i) => ({
			harf: LETTERS[i],
			metin: s.metin ?? "",
			gorsel: media(s.gorsel),
		})),
	}));
}

/** The exam with its questions, without the answer key and solutions. */
export async function denemeDetail(slug: string) {
	const [row] = await publishedDenemeRows({ slug });
	if (!row) return null;
	return {
		...summary(row),
		duzeltmeler: ((row.duzeltmeler ?? []) as Row[])
			.map((d) => ({ tarih: d.tarih, soruNo: d.soruNo ?? null, aciklama: d.aciklama ?? "" }))
			.sort((a, b) => String(b.tarih).localeCompare(String(a.tarih))),
		sorular: examQuestions((row.sorular ?? []) as Soru[]),
	};
}

/** How many questions the given exams ask on each topic, most first. Sends no question text. */
export async function topicCounts(denemeSlugs: string[]) {
	if (!denemeSlugs.length) return [];
	const sql = db();
	const rows = await sql`
		select k.ad, k.slug, count(*)::int as soru
		from denemeler d
		cross join lateral jsonb_array_elements(
			case jsonb_typeof(d.sorular) when 'array' then d.sorular else '[]'::jsonb end) s
		join konular k on k.document_id = s->>'konu'
		where d.slug in ${sql(denemeSlugs)} and d.published_at is not null
		group by k.ad, k.slug
		order by soru desc, k.ad`;
	return rows.map((r) => ({ ad: r.ad as string, slug: r.slug as string, soru: r.soru as number }));
}

/** A course's published lessons in order, each with the slugs of the topics it is tagged with. */
export async function courseLessonTopics(courseId: number) {
	const sql = db();
	const rows = await sql`
		select l.title, l.slug, coalesce(array_agg(k.slug) filter (where k.slug is not null), '{}') as konular
		from course_lessons cl
		join lessons l on l.id = cl.lesson_id and l.published_at is not null
		left join konular_ders_videolari j on j.target_id = l.id
		left join konular k on k.id = j.source_id
		where cl.course_id = ${courseId}
		group by l.id, l.title, l.slug
		order by min(cl."order")`;
	return rows.map((r) => ({
		title: r.title as string,
		slug: r.slug as string,
		konular: r.konular as string[],
	}));
}

export async function publishedDeneme(where: { slug?: string; documentId?: string }) {
	const [row] = await publishedDenemeRows(where);
	if (!row) return null;
	return { ...row, sorular: await withTopics((row.sorular ?? []) as Soru[]) };
}

/**
 * The key of the same sitting handed in a moment ago (same exam, same browser session, same
 * answers). A retry after a lost response gets that result back instead of a second row.
 */
export async function repeatedResult(
	denemeId: number,
	oturumId: string,
	cevaplar: unknown,
): Promise<string | null> {
	const sql = db();
	const [row] = await sql`select sonuc_anahtari from sinav_sonuclari
		where deneme_id = ${denemeId} and oturum_id = ${oturumId}
			and cevaplar = ${sql.json(cevaplar as never)}::jsonb
			and created_at > now() - interval '10 minutes'
		order by id desc limit 1`;
	return row?.sonuc_anahtari ?? null;
}

export async function saveResult(
	deneme: Row,
	score: { dogru: number; yanlis: number; bos: number; net: number; konular: TopicStat[] },
	extra: {
		cevaplar: unknown;
		kaynak: string;
		utm: unknown;
		oturumId: string | null;
		sureSaniye: number | null;
		kullanici: number | null;
	},
) {
	const sql = db();
	const sonucAnahtari = newKey();
	const [row] = await sql`insert into sinav_sonuclari ${sql({
		deneme_id: deneme.id,
		deneme_baslik: deneme.baslik,
		cevaplar: sql.json(extra.cevaplar as never),
		dogru: score.dogru,
		yanlis: score.yanlis,
		bos: score.bos,
		net: score.net,
		konu_oranlari: sql.json(score.konular as never),
		kaynak: extra.kaynak,
		utm: extra.utm ? sql.json(extra.utm as never) : null,
		oturum_id: extra.oturumId,
		sure_saniye: extra.sureSaniye,
		sonuc_anahtari: sonucAnahtari,
		kullanici_id: extra.kullanici,
	})} returning id`;
	return { id: row.id as number, sonucAnahtari };
}

export type QuestionForScoringResolved = QuestionForScoring;

// ─── The report of an exam result ─────────────────────────────────────────────────────────

type Video = { baslik: string; url: string };

/** The written solutions, for the result screen: questions without one are left out. */
export function examSolutions(sorular: Soru[]) {
	return sorular.flatMap((soru, index) =>
		blocksToText(soru.cozum).trim() ? [{ no: index + 1, cozum: soru.cozum }] : [],
	);
}

/** One wrong or blank question, with everything the PDF shows about it. */
export type QuestionReview = {
	no: number;
	konu: string;
	konuSlug: string;
	durum: "yanlis" | "bos";
	soru: string;
	gorselUrl: string | null;
	secenekler: { harf: string; metin: string; gorselUrl: string | null }[];
	ogrenciCevabi: string | null;
	dogruCevap: string;
	cozum: string;
	video: Video | null;
	/** The question's own video solution (missing in older saved reports). */
	videoCozum?: string | null;
};

export type ReportData = {
	deneme: { baslik: string; slug: string; sinavTuru: string };
	dogru: number;
	yanlis: number;
	bos: number;
	net: number;
	soruSayisi: number;
	konular: TopicStat[];
	zayifKonular: { ad: string; slug: string; oran: number; videolar: Video[] }[];
	sorular: QuestionReview[];
	/** One video solution for the whole exam (missing in older saved reports). */
	videoCozum?: string | null;
	siralama: { yuzde: number; katilimci: number } | null;
};

function reviewQuestions(
	sorular: Awaited<ReturnType<typeof withTopics>>,
	cevaplar: Record<string, string | null>,
) {
	const reviews: Omit<QuestionReview, "video">[] = [];
	sorular.forEach((soru, index) => {
		const optionCount = Math.max(2, soru.secenekler?.length ?? 4);
		const answer = cevaplar?.[index] ?? null;
		const valid =
			answer && LETTERS.indexOf(answer as (typeof LETTERS)[number]) < optionCount ? answer : null;
		if (valid === soru.dogruSecenek) return;
		reviews.push({
			no: index + 1,
			konu: soru.konu?.ad ?? "Diğer",
			konuSlug: soru.konu?.slug ?? "diger",
			durum: valid ? "yanlis" : "bos",
			soru: blocksToText(soru.metin),
			gorselUrl: absoluteMedia(soru.gorsel),
			secenekler: (soru.secenekler ?? []).slice(0, LETTERS.length).map((s, i) => ({
				harf: LETTERS[i],
				metin: s.metin ?? "",
				gorselUrl: absoluteMedia(s.gorsel),
			})),
			ogrenciCevabi: valid,
			dogruCevap: soru.dogruSecenek,
			cozum: blocksToText(soru.cozum),
		});
	});
	return reviews;
}

/**
 * Whether the AI has enough to write a question-specific hint. It reads text only, so a question
 * that lives in an image, or whose answers are images, gets no hint unless the teacher wrote a
 * solution for it.
 */
function hasHintContext(q: Omit<QuestionReview, "video">) {
	if (q.cozum.trim().length >= 20) return true;
	const answerTexts = [q.dogruCevap, q.ogrenciCevabi]
		.filter(Boolean)
		.map((harf) => q.secenekler.find((o) => o.harf === harf)?.metin.trim() ?? "");
	return !q.gorselUrl && q.soru.trim().length >= 40 && answerTexts.every(Boolean);
}

const turkishLower = (s: string) => s.toLocaleLowerCase("tr-TR");
const STOP_WORDS = new Set(["ve", "ile", "için", "veya", "ya", "da", "de"]);

/** Fallback for lessons without a topic: a lesson whose title contains a word stem of the topic. */
function titleMatches(topicName: string, title: string) {
	const lowerTitle = turkishLower(title);
	return turkishLower(topicName)
		.split(/[^a-zçğıöşü]+/i)
		.filter((word) => word.length >= 4 && !STOP_WORDS.has(word))
		.some((word) => lowerTitle.includes(word.slice(0, 6)));
}

/**
 * Course page URL of each published lesson: /dersler/<course>/<lesson>. Lessons in a course
 * of the exam's grade come first: grades share topics such as "Çarpanlar ve Katlar".
 */
async function lessonUrls(lessonIds: number[], gradeId: number | null) {
	const urls = new Map<number, Video & { sameGrade: boolean }>();
	if (!lessonIds.length) return urls;
	const sql = db();
	const rows = await sql`select l.id, l.title, l.slug, c.slug as course_slug,
			exists (select 1 from courses_grades cg where cg.source_id = c.id and cg.target_id = ${gradeId}::int) as same_grade
		from course_lessons cl join lessons l on l.id = cl.lesson_id join courses c on c.id = cl.course_id
		where l.id in ${sql(lessonIds)} and l.published_at is not null and c.published_at is not null
		order by same_grade desc, cl.id`;
	for (const r of rows) {
		if (urls.has(r.id)) continue;
		urls.set(r.id, {
			baslik: r.title,
			url: `${siteUrl()}${lessonPath(r.course_slug, r.slug)}`,
			sameGrade: r.same_grade,
		});
	}
	return urls;
}

/** Videos for each weak topic: lessons tagged with the topic, else lessons whose title names it. */
async function videosForTopics(topics: TopicStat[], denemeDocumentId: string | null) {
	const result = new Map<string, Video[]>();
	if (!topics.length) return result;
	const sql = db();
	const [exam] = denemeDocumentId
		? await sql`select sinif_id from denemeler where document_id = ${denemeDocumentId}`
		: [];
	const tagged = await sql`select k.slug, j.target_id as lesson_id
		from konular k join konular_ders_videolari j on j.source_id = k.id join lessons l on l.id = j.target_id
		where k.slug in ${sql(topics.map((t) => t.slug))} and l.published_at is not null order by j.position`;
	const taggedIds = topics.map((topic) => [
		...new Set(tagged.filter((t) => t.slug === topic.slug).map((t) => t.lesson_id as number)),
	]);
	// Every lesson title is read once, and only when a topic has no tagged lesson.
	const allLessons = taggedIds.some((ids) => !ids.length)
		? ((await sql`select id, title from lessons where published_at is not null limit 2000`) as unknown as {
				id: number;
				title: string;
			}[])
		: [];
	const candidates = new Map<string, number[]>();
	for (const [i, topic] of topics.entries()) {
		const ids = taggedIds[i].length
			? taggedIds[i]
			: allLessons.filter((l) => titleMatches(topic.ad, l.title)).map((l) => l.id);
		candidates.set(topic.slug, ids);
	}
	const urls = await lessonUrls(
		[...new Set([...candidates.values()].flat())],
		exam?.sinif_id ?? null,
	);
	for (const [slug, ids] of candidates) {
		const videos = ids
			.flatMap((id) => urls.get(id) ?? [])
			.sort((a, b) => Number(b.sameGrade) - Number(a.sameGrade))
			.slice(0, VIDEOS_PER_TOPIC);
		result.set(
			slug,
			videos.map(({ baslik, url }) => ({ baslik, url })),
		);
	}
	return result;
}

/** "Katılımcıların %X'inden daha iyi": share of results for the same exam with a lower net. */
async function rank(denemeId: number, net: number) {
	const sql = db();
	const [row] =
		await sql`select count(*)::int as total, count(*) filter (where net < ${net})::int as below
		from sinav_sonuclari where deneme_id = ${denemeId}
			and lower(trim(coalesce(kaynak, ''))) <> ${TRIAL_SOURCE}`;
	if (row.total < RANK_THRESHOLD) return null;
	return { yuzde: Math.round((row.below / row.total) * 100), katilimci: row.total };
}

/** The report of one exam result (a `sinav_sonuclari` row joined with its exam). */
async function buildReportData(sonuc: Row): Promise<ReportData> {
	const konular: TopicStat[] = sonuc.konu_oranlari ?? [];
	const weak = weakestTopics(konular, WEAK_TOPIC_COUNT);
	const deneme = sonuc.deneme_document_id
		? await publishedDeneme({ documentId: sonuc.deneme_document_id })
		: null;
	const reviews = reviewQuestions(deneme?.sorular ?? [], sonuc.cevaplar ?? {});

	const topicsNeedingVideos = new Map<string, TopicStat>(weak.map((t) => [t.slug, t]));
	for (const r of reviews) {
		if (r.konuSlug !== "diger" && !topicsNeedingVideos.has(r.konuSlug)) {
			topicsNeedingVideos.set(r.konuSlug, {
				slug: r.konuSlug,
				ad: r.konu,
				toplam: 0,
				dogru: 0,
				oran: 0,
			});
		}
	}
	const videos = await videosForTopics(
		[...topicsNeedingVideos.values()],
		sonuc.deneme_document_id ?? null,
	);
	const solutions = videoSolutions(deneme?.sorular ?? []);

	return {
		deneme: {
			baslik: sonuc.d_baslik ?? sonuc.deneme_baslik,
			slug: sonuc.d_slug ?? "",
			sinavTuru: sonuc.d_sinav_turu ?? "",
		},
		dogru: sonuc.dogru,
		yanlis: sonuc.yanlis,
		bos: sonuc.bos,
		net: Number(sonuc.net),
		soruSayisi: sonuc.dogru + sonuc.yanlis + sonuc.bos,
		konular,
		zayifKonular: weak.map((t) => ({
			ad: t.ad,
			slug: t.slug,
			oran: t.oran,
			videolar: videos.get(t.slug) ?? [],
		})),
		sorular: reviews.map((r) => ({
			...r,
			video: videos.get(r.konuSlug)?.[0] ?? null,
			videoCozum: solutions.sorular.find((s) => s.no === r.no)?.url ?? null,
		})),
		videoCozum: solutions.deneme,
		siralama: sonuc.deneme_id ? await rank(sonuc.deneme_id, Number(sonuc.net)) : null,
	};
}

/** What the AI gets: exam data only, no links (the template adds them), no name or phone. */
function commentInput(data: ReportData): CommentInput {
	return {
		denemeBaslik: data.deneme.baslik,
		sinavTuru: data.deneme.sinavTuru,
		dogru: data.dogru,
		yanlis: data.yanlis,
		bos: data.bos,
		net: data.net,
		soruSayisi: data.soruSayisi,
		konular: data.konular.map(({ ad, oran, dogru, toplam }) => ({ ad, oran, dogru, toplam })),
		zayifKonular: data.zayifKonular.map(({ ad, oran }) => ({ ad, oran })),
		sorular: data.sorular.filter(hasHintContext).map((q) => ({
			no: q.no,
			konu: q.konu,
			durum: q.durum,
			soru: q.soru.slice(0, 600),
			ogrenciCevabi: q.ogrenciCevabi
				? `${q.ogrenciCevabi}) ${q.secenekler.find((o) => o.harf === q.ogrenciCevabi)?.metin ?? ""}`
				: null,
			dogruCevap: `${q.dogruCevap}) ${q.secenekler.find((o) => o.harf === q.dogruCevap)?.metin ?? ""}`,
			cozum: q.cozum.slice(0, 1200),
		})),
	};
}

/** An exam result with what the report needs from its exam. */
async function resultRow(sonucId: number): Promise<Row | undefined> {
	const sql = db();
	const [row] = await sql`select r.*, d.document_id as deneme_document_id, d.baslik as d_baslik,
			d.slug as d_slug, d.sinav_turu as d_sinav_turu
		from sinav_sonuclari r left join denemeler d on d.id = r.deneme_id where r.id = ${sonucId}`;
	return row;
}

/**
 * Why this result gets no AI comment, or null when it does. Every finished exam has a report and
 * no form stands before it, so these limits are what bounds the cost.
 */
async function commentRefusal(sonuc: Row): Promise<string | null> {
	if (sonuc.dogru + sonuc.yanlis < MIN_ANSWERS_FOR_COMMENT) return "Çok az soru cevaplandı";
	const sql = db();
	const [{ toplam, ziyaret }] = await sql`select count(*)::int as toplam,
			count(*) filter (where s.oturum_id = ${sonuc.oturum_id})::int as ziyaret
		from sinav_raporlari p join sinav_sonuclari s on s.id = p.sonuc_id
		where p.yapay_zeka is not null and p.created_at > now() - interval '24 hours'`;
	if (ziyaret >= MAX_COMMENTS_PER_VISIT_PER_DAY) return "Bu ziyaretçi için günlük sınır doldu";
	if (toplam < maxCommentsPerDay()) return null;
	await reportError({
		source: "sunucu",
		error: new Error("Günlük yapay zekâ yorumu sınırı doldu; raporlar yorumsuz açılıyor"),
		where: "Rapor hazırlama",
	});
	return "Günlük yorum sınırı doldu";
}

/**
 * Prepares a result's report: its data and, within the limits, the AI comment. Runs after the
 * response. The first caller for a result does the work; a later one returns at once.
 */
export async function prepareReport(sonucId: number) {
	const sql = db();
	const [claimed] = await sql`insert into sinav_raporlari (sonuc_id) values (${sonucId})
		on conflict (sonuc_id) do nothing returning sonuc_id`;
	if (!claimed) return;
	const sonuc = await resultRow(sonucId);
	if (!sonuc) return;
	const data = await buildReportData(sonuc);
	let yorum: ReportComment | null = null;
	let yapayZeka: string | null = null;
	let hata = await commentRefusal(sonuc);
	if (!hata) {
		try {
			const result = await writeComment(commentInput(data));
			yorum = result.yorum;
			yapayZeka = `${result.provider}/${result.model}`;
		} catch (error) {
			hata = (error as Error).message;
			console.error(`[deneme] AI comment failed for result #${sonucId}: ${hata}`);
			await reportError({ source: "sunucu", error, where: "Rapor yorumu" });
		}
	}
	await sql`update sinav_raporlari set veri = ${sql.json(data as never)},
		yorum = ${yorum ? sql.json(yorum as never) : null}, yapay_zeka = ${yapayZeka}, hata = ${hata}
		where sonuc_id = ${sonucId}`;
}

/** prepareReport for after(): a failure is logged and e-mailed, never thrown. */
export async function prepareReportSafely(sonucId: number) {
	try {
		await prepareReport(sonucId);
	} catch (error) {
		console.error(
			`[deneme] Report preparation failed for result #${sonucId}: ${(error as Error).message}`,
		);
		await reportError({ source: "sunucu", error, where: "Rapor hazırlama" });
	}
}

/** A report still not prepared after this long opens without its comments. */
const PREPARING_MS = 2 * 60 * 1000;

/**
 * The report behind a `/rapor/<key>` link: an exam result's own key, or the key of a request
 * made with a phone number. Null when the key matches neither.
 */
export async function findReport(key: string) {
	const sql = db();
	const [talep] = await sql`select * from rapor_talepleri where rapor_anahtari = ${key}`;
	const [sonuc] = talep
		? await sql`select * from sinav_sonuclari where id = ${talep.sinav_sonucu_id}`
		: await sql`select * from sinav_sonuclari where sonuc_anahtari = ${key}`;
	if (!talep && !sonuc) return null;
	// Older requests carry their report themselves.
	const kendi = talep?.rapor_verisi
		? { veri: talep.rapor_verisi, yorum: talep.yapay_zeka_yorumu }
		: undefined;
	const [kayit] =
		kendi || !sonuc
			? []
			: await sql`select veri, yorum from sinav_raporlari where sonuc_id = ${sonuc.id}`.catch(
					(error) => {
						// The report still opens, without its comments.
						console.error(`[deneme] Stored report could not be read: ${error.message}`);
						return [];
					},
				);
	const { veri = null, yorum = null } = kendi ?? kayit ?? {};
	const bekledi = Boolean(sonuc) && Date.now() - Date.parse(sonuc.created_at) > PREPARING_MS;
	return {
		talep: (talep ?? null) as Row | null,
		sonuc: (sonuc ?? null) as Row | null,
		veri: veri as ReportData | null,
		yorum: yorum as ReportComment | null,
		hazir: Boolean(veri) || bekledi,
	};
}
export type FoundReport = NonNullable<Awaited<ReturnType<typeof findReport>>>;

/** For the report's greeting; empty when no name was given. */
export const firstName = (adSoyad: unknown) =>
	typeof adSoyad === "string" ? adSoyad.trim().split(/\s+/)[0] : "";

/** The report's data: as prepared, else built now when it is due. Null while being prepared. */
export async function reportData({ veri, hazir, sonuc }: FoundReport): Promise<ReportData | null> {
	if (veri || !hazir || !sonuc) return veri;
	const row = await resultRow(sonuc.id);
	return row ? buildReportData(row) : null;
}

/** The note the teacher wrote in the panel on any request made for this report. */
export async function teacherNote({ talep, sonuc }: FoundReport): Promise<string | null> {
	if (talep) return talep.hoca_notu ?? null;
	const sql = db();
	const [row] = await sql`select hoca_notu from rapor_talepleri
		where sinav_sonucu_id = ${sonuc?.id ?? null} and nullif(trim(hoca_notu), '') is not null
		order by id desc limit 1`;
	return row?.hoca_notu ?? null;
}

/** Counts an opening by the family. */
export async function countOpening({ talep, sonuc }: FoundReport) {
	const sql = db();
	if (talep)
		await sql`update rapor_talepleri set rapor_acilma_sayisi = coalesce(rapor_acilma_sayisi, 0) + 1,
			ilk_acilma = coalesce(ilk_acilma, now()) where id = ${talep.id}`;
	else if (sonuc)
		await sql`update sinav_raporlari set acilma_sayisi = acilma_sayisi + 1,
			ilk_acilma = coalesce(ilk_acilma, now()) where sonuc_id = ${sonuc.id}`;
}

// ─── Report requests: a phone number left for a call ─────────────────────────

async function notifyTeacher(talepId: number) {
	const sql = db();
	const [talep] = await sql`select bildirim_hatasi, sinav_sonucu_id from rapor_talepleri
		where id = ${talepId}`;
	if (!talep) return;
	// The e-mail goes out even when the report's own row cannot be read.
	const [rapor] = await sql`select hata from sinav_raporlari
		where sonuc_id = ${talep.sinav_sonucu_id}`.catch(() => []);
	try {
		await notifyTeam(
			"rapor-talebi",
			talepId,
			rapor?.hata
				? "Yapay zekâ yorumu yok; rapor yorumsuz açılıyor. Panelden 'Hoca notu' ekleyebilirsiniz."
				: undefined,
		);
		if (talep.bildirim_hatasi)
			await sql`update rapor_talepleri set bildirim_hatasi = null where id = ${talepId}`;
	} catch (error) {
		const message = (error as Error).message;
		console.error(`[deneme] Teacher e-mail failed for request #${talepId}: ${message}`);
		await sql`update rapor_talepleri set bildirim_hatasi = ${message} where id = ${talepId}`;
	}
}

type NewRequest = {
	/** Asked by the app's form only; the site asks for the number alone. */
	adSoyad: string | null;
	telefon: string;
	yakinlik: "Veli" | "Ogrenci" | "Diger";
	aramaIzni: boolean;
	pazarlamaIzni: boolean;
	onaySurumu: string | null;
	kaynak: string;
	kullanici?: number | null;
};

/**
 * Creates a report request for an exam result and tells the teacher after the response.
 * Students' own numbers are never called (they are minors): the request is marked "Uygun değil".
 */
async function createRequest(sonuc: Row, input: NewRequest) {
	const sql = db();
	// Either consent allows a call: about the report, or (marketing) about lessons.
	const callable = (input.aramaIzni || input.pazarlamaIzni) && input.yakinlik !== "Ogrenci";
	const raporAnahtari = newKey();
	const notlar = callable
		? []
		: [
				{
					tarih: new Date().toISOString(),
					not:
						input.yakinlik === "Ogrenci"
							? "Sistem: numara öğrenciye ait, satış araması yapılmaz. Raporda veli numarası istendi."
							: "Sistem: arama izni verilmedi.",
				},
			];
	const [talep] = await sql`insert into rapor_talepleri ${sql({
		ad_soyad: input.adSoyad,
		telefon: input.telefon,
		yakinlik: input.yakinlik,
		rapor_izni: true,
		arama_izni: input.aramaIzni,
		// Marketing consent is the parent's own: never taken from a student's number.
		pazarlama_izni: input.pazarlamaIzni && input.yakinlik !== "Ogrenci",
		onay_surumu: input.onaySurumu,
		durum: callable ? "Aranacak" : "Uygun_degil",
		arama_notlari: sql.json(notlar as never),
		sinav_sonucu_id: sonuc.id,
		deneme_baslik: sonuc.deneme_baslik,
		net: Number(sonuc.net),
		zayif_konular: weakestTopics(sonuc.konu_oranlari ?? [], WEAK_TOPIC_COUNT)
			.map((t) => `${t.ad} (%${t.oran})`)
			.join(", "),
		kaynak: input.kaynak,
		rapor_anahtari: raporAnahtari,
		rapor_linki: `${siteUrl()}/rapor/${raporAnahtari}`,
		kullanici_id: input.kullanici ?? null,
	})} returning id`;
	after(async () => {
		// Already prepared when the exam ended; this covers results from before that.
		await prepareReportSafely(sonuc.id);
		await notifyTeacher(talep.id);
	});
	return { telefon: maskMobile(input.telefon), raporAnahtari };
}

export class RequestError extends Error {
	constructor(
		readonly status: number,
		message: string,
	) {
		super(message);
	}
}

/** Validates a report request (student's own, or a parent's number added later) and creates it. */
export async function handleNewRequest(sonuc: Row, body: Record<string, unknown>) {
	const adSoyad = typeof body.adSoyad === "string" ? body.adSoyad.trim().replace(/\s+/g, " ") : "";
	if (adSoyad && (adSoyad.length < 3 || adSoyad.length > 100 || !adSoyad.includes(" ")))
		throw new RequestError(400, "Ad ve soyad girin");
	const telefon = normalizeMobile(body.telefon);
	if (!telefon)
		throw new RequestError(400, "Geçerli bir cep telefonu numarası girin (05xx xxx xx xx)");
	if (!["Veli", "Ogrenci", "Diger"].includes(String(body.yakinlik)))
		throw new RequestError(400, "Yakınlık seçin");
	if (body.raporIzni !== true)
		throw new RequestError(400, "KVKK aydınlatma metnini okuduğunuzu işaretleyin");

	const sql = db();
	const [{ n }] = await sql`select count(*)::int as n from rapor_talepleri
		where telefon = ${telefon} and created_at >= now() - interval '24 hours'`;
	if (n >= MAX_REQUESTS_PER_PHONE_PER_DAY) {
		throw new RequestError(
			429,
			"Bu numara için bugün yeterince rapor istendi, yarın tekrar deneyin.",
		);
	}
	return createRequest(sonuc, {
		adSoyad: adSoyad || null,
		telefon,
		yakinlik: body.yakinlik as NewRequest["yakinlik"],
		aramaIzni: body.aramaIzni === true,
		pazarlamaIzni: body.pazarlamaIzni === true,
		onaySurumu: typeof body.onaySurumu === "string" ? body.onaySurumu.slice(0, 40) : null,
		kaynak: typeof body.kaynak === "string" ? body.kaynak.slice(0, 100) : "dogrudan",
		kullanici: (sonuc.kullanici_id as number | null) ?? null,
	});
}

/**
 * For lesson pages: lesson documentId → a published exam covering one of its topics, one of the
 * lesson's own grade when there is one.
 */
export async function lessonExams(lessonDocumentIds: string[]) {
	const ids = lessonDocumentIds.slice(0, 200);
	if (!ids.length) return {};
	const sql = db();
	const rows = await sql`
		select l.document_id as lesson, d.baslik, d.slug
		from lessons l
		join konular_ders_videolari kv on kv.target_id = l.id
		join denemeler_konular dk on dk.target_id = kv.source_id
		join denemeler d on d.id = dk.source_id and d.published_at is not null
		where l.document_id in ${sql(ids)}
		order by exists (
			select 1 from course_lessons cl join courses_grades cg on cg.source_id = cl.course_id
			where cl.lesson_id = l.id and cg.target_id = d.sinif_id
		) desc, d.id`;
	const map: Record<string, { baslik: string; slug: string }> = {};
	for (const r of rows) map[r.lesson] ??= { baslik: r.baslik, slug: r.slug };
	return map;
}
