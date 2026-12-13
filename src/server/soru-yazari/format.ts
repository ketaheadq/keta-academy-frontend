import "server-only";
import { db, type Sql } from "@/server/db";
import { LETTERS } from "@/server/deneme/scoring";
import { blocksToText } from "@/server/deneme/text";
import { videoLink } from "@/server/deneme/video";
import { fileJson } from "@/server/media";

/**
 * The exam format the question-writer API reads and writes. Plain JSON with slugs and media ids
 * instead of the stored nested shapes, so an agent can write it by hand:
 *
 * - text fields (`metin`, `cozum`) are plain text: each line becomes a paragraph, lines starting
 *   with "- " become a bulleted list;
 * - grade, subject and topics are referenced by slug;
 * - images are media ids returned by POST /api/soru-yazari/gorseller.
 */

export const EXAM_TYPES = ["LGS", "TYT", "AYT", "Okul"] as const;
export const DIFFICULTIES = ["Kolay", "Orta", "Zor"] as const;
const MAX_QUESTIONS = 100;

type OptionInput = { metin?: string | null; gorsel?: number | null };
type QuestionInput = {
	metin: string;
	gorsel?: number | null;
	secenekler: OptionInput[];
	dogruSecenek: string;
	zorluk?: string;
	konu: string;
	cozum?: string | null;
	/** https link to a video solution. */
	videoCozum?: string | null;
};
export type ExamInput = {
	baslik: string;
	slug?: string;
	aciklama?: string | null;
	sinavTuru: string;
	sinif?: string | null;
	ders?: string | null;
	konular?: string[];
	sureDakika: number;
	oneCikan?: boolean;
	sorular: QuestionInput[];
	SEO?: {
		metaTitle: string;
		metaDescription: string;
		keywords?: string | null;
	} | null;
};

/** Plain text → rich-text blocks: one paragraph per line, "- " lines grouped into a list. */
function textToBlocks(text: string | null | undefined) {
	const lines = String(text ?? "")
		.replace(/\r\n?/g, "\n")
		.split("\n")
		.map((line) => line.trim())
		.filter(Boolean);
	// biome-ignore lint/suspicious/noExplicitAny: rich-text blocks are a loose JSON tree
	const blocks: any[] = [];
	for (const line of lines) {
		if (/^[-•]\s/.test(line)) {
			const last = blocks.at(-1);
			const li = {
				type: "list-item",
				children: [{ type: "text", text: line.slice(1).trim() }],
			};
			if (last?.type === "list") last.children.push(li);
			else blocks.push({ type: "list", format: "unordered", children: [li] });
		} else {
			blocks.push({
				type: "paragraph",
				children: [{ type: "text", text: line }],
			});
		}
	}
	return blocks;
}

/** Rich-text blocks → the plain text format above (lists come back as "- " lines). */
// biome-ignore lint/suspicious/noExplicitAny: rich-text blocks
function blocksToPlain(blocks: any): string {
	if (!Array.isArray(blocks)) return "";
	// biome-ignore lint/suspicious/noExplicitAny: see above
	const inline = (nodes: any[]): string =>
		(nodes ?? [])
			.map((n) => (typeof n?.text === "string" ? n.text : inline(n?.children ?? [])))
			.join("");
	return blocks
		.map((block) =>
			block?.type === "list"
				? (block.children ?? [])
						.map((item: { children?: unknown[] }) => `- ${inline(item.children ?? [])}`)
						.join("\n")
				: inline(block?.children ?? []),
		)
		.filter((t: string) => t.trim())
		.join("\n");
}

const TURKISH: Record<string, string> = {
	ç: "c",
	ğ: "g",
	ı: "i",
	ö: "o",
	ş: "s",
	ü: "u",
	â: "a",
	î: "i",
	û: "u",
};

export function slugify(text: string) {
	return text
		.toLocaleLowerCase("tr-TR")
		.replace(/[çğıöşüâîû]/g, (c) => TURKISH[c] ?? c)
		.normalize("NFKD")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "")
		.slice(0, 80);
}

type Issue = { yol: string; hata: string };

const isText = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

type Fail = (yol: string, hata: string) => void;
type CatalogueEntry = { id: number; documentId: string };
type StoredFile = ReturnType<typeof fileJson>;
/** What the question checks need: where problems go, and the catalogue rows they look up. */
type Checker = {
	fail: Fail;
	warn: Fail;
	topics: Map<string, CatalogueEntry>;
	files: Map<number, StoredFile>;
};

/** Catalogue look-ups by slug: slug → { id, documentId }. */
async function bySlug(sql: Sql, table: string, slugs: string[]) {
	if (!slugs.length) return new Map<string, CatalogueEntry>();
	const rows =
		await sql`select id, slug, document_id from ${sql(table)} where slug in ${sql(slugs)}`;
	return new Map(
		rows.map((r) => [
			r.slug as string,
			{ id: r.id as number, documentId: r.document_id as string },
		]),
	);
}

const oneBySlug = async (sql: Sql, table: string, slug: string | null | undefined) =>
	slug ? (await bySlug(sql, table, [slug])).get(slug) : undefined;

/** The exam's own fields; its questions are checked one by one in `toQuestion`. */
function checkExamFields(input: ExamInput, slug: string, fail: Fail) {
	if (!isText(input.baslik)) fail("baslik", "Zorunlu");
	if (!slug) fail("slug", "Başlıktan slug üretilemedi; slug alanını verin");
	if (!EXAM_TYPES.includes(input.sinavTuru as (typeof EXAM_TYPES)[number])) {
		fail("sinavTuru", `Şunlardan biri olmalı: ${EXAM_TYPES.join(", ")}`);
	}
	if (!Number.isInteger(input.sureDakika) || input.sureDakika < 1)
		fail("sureDakika", "1 veya daha büyük tam sayı olmalı");
	if (!Array.isArray(input.sorular) || !input.sorular.length)
		fail("sorular", "En az bir soru gerekli");
	else if (input.sorular.length > MAX_QUESTIONS) fail("sorular", `En fazla ${MAX_QUESTIONS} soru`);
	if (input.SEO && (!isText(input.SEO.metaTitle) || !isText(input.SEO.metaDescription))) {
		fail("SEO", "metaTitle ve metaDescription birlikte verilmeli");
	}
}

/** Slug must be unique among exams (other than the one being updated). */
async function checkSlugIsFree(sql: Sql, slug: string, documentId: string | undefined, fail: Fail) {
	if (!slug) return;
	const [clash] = await sql`select document_id from denemeler where slug = ${slug}`;
	if (clash && clash.document_id !== documentId)
		fail("slug", `"${slug}" başka bir denemede kullanılıyor`);
}

function mediaIdsOf(questions: QuestionInput[]) {
	const mediaIds = new Set<number>();
	for (const q of questions) {
		if (q?.gorsel != null) mediaIds.add(Number(q.gorsel));
		for (const o of Array.isArray(q?.secenekler) ? q.secenekler : [])
			if (o?.gorsel != null) mediaIds.add(Number(o.gorsel));
	}
	return mediaIds;
}

/** The stored file of every image the questions and their options refer to, by media id. */
async function loadMedia(sql: Sql, questions: QuestionInput[]) {
	const mediaIds = mediaIdsOf(questions);
	if (!mediaIds.size) return new Map<number, StoredFile>();
	const files =
		await sql`select * from files where id in ${sql([...mediaIds].filter(Number.isInteger))}`;
	return new Map<number, StoredFile>(files.map((f) => [f.id as number, fileJson(f)]));
}

/** The stored file with this media id; one that does not exist is reported at `yol`. */
function mediaAt(value: unknown, yol: string, { files, fail }: Checker) {
	if (value == null) return null;
	const id = Number(value);
	const file = Number.isInteger(id) ? files.get(id) : undefined;
	if (!file) {
		const shown =
			typeof value === "string" || typeof value === "number" ? value : JSON.stringify(value);
		fail(yol, `${shown} numaralı görsel yok (önce POST /gorseller ile yükleyin)`);
		return null;
	}
	return file;
}

/** How many options a question has, and which one is correct. */
function checkOptions(q: QuestionInput, at: string, options: OptionInput[], fail: Fail) {
	if (options.length < 2 || options.length > LETTERS.length)
		fail(`${at}.secenekler`, "2 ile 5 arasında şık olmalı");
	const letters = LETTERS.slice(0, options.length) as readonly string[];
	if (!letters.includes(q.dogruSecenek))
		fail(`${at}.dogruSecenek`, `Şunlardan biri olmalı: ${letters.join(", ") || "A–E"}`);
}

/** A question's difficulty, topic, solution and video link. */
function checkDetails(q: QuestionInput, at: string, { fail, warn, topics }: Checker) {
	if (q.zorluk != null && !DIFFICULTIES.includes(q.zorluk as (typeof DIFFICULTIES)[number])) {
		fail(`${at}.zorluk`, `Şunlardan biri olmalı: ${DIFFICULTIES.join(", ")}`);
	}
	if (!isText(q.konu)) fail(`${at}.konu`, "Zorunlu: konu slug'ı (GET /katalog → konular)");
	else if (!topics.has(q.konu))
		fail(`${at}.konu`, `"${q.konu}" konusu yok (GET /katalog → konular)`);
	if (!isText(q.cozum)) warn(`${at}.cozum`, "Çözüm yok: raporda çözüm ve hocanın ipucu çıkmaz");

	if (isText(q.videoCozum) && !videoLink(q.videoCozum))
		fail(`${at}.videoCozum`, "https:// ile başlayan bir video adresi olmalı");
}

function checkDuplicateOptions(at: string, options: OptionInput[], fail: Fail) {
	const texts = options.map((o) => (isText(o?.metin) ? o.metin.trim() : ""));
	const duplicate = texts.find((t, j) => t && texts.indexOf(t) !== j);
	if (duplicate) fail(`${at}.secenekler`, `Aynı şık iki kez var: "${duplicate}"`);
}

function toOption(o: OptionInput, yol: string, checker: Checker) {
	if (!isText(o?.metin) && o?.gorsel == null) checker.fail(yol, "Şıkta metin ya da görsel olmalı");
	return {
		metin: isText(o?.metin) ? o.metin.trim() : null,
		gorsel: mediaAt(o?.gorsel, `${yol}.gorsel`, checker),
	};
}

/** One question as it is stored; null (with an error) when it is not an object. */
function toQuestion(q: QuestionInput, i: number, checker: Checker) {
	const at = `sorular[${i}]`;
	if (!q || typeof q !== "object") {
		checker.fail(at, "Soru nesnesi bekleniyor");
		return null;
	}
	if (!isText(q.metin)) checker.fail(`${at}.metin`, "Zorunlu");
	const options = Array.isArray(q.secenekler) ? q.secenekler : [];
	checkOptions(q, at, options, checker.fail);
	checkDetails(q, at, checker);
	checkDuplicateOptions(at, options, checker.fail);

	return {
		metin: textToBlocks(q.metin),
		gorsel: mediaAt(q.gorsel, `${at}.gorsel`, checker),
		secenekler: options.map((o, j) => toOption(o, `${at}.secenekler[${j}]`, checker)),
		dogruSecenek: q.dogruSecenek,
		zorluk: q.zorluk ?? "Orta",
		konu: checker.topics.get(q.konu)?.documentId ?? null,
		cozum: isText(q.cozum) ? textToBlocks(q.cozum) : null,
		videoCozum: videoLink(q.videoCozum),
	};
}

/** The exam's topics: the ones it lists, or by default the topics of its questions. */
function examTopicSlugs(input: ExamInput, questions: QuestionInput[], { topics, fail }: Checker) {
	for (const s of input.konular ?? []) if (!topics.has(s)) fail("konular", `"${s}" konusu yok`);
	return (input.konular?.length ? input.konular : questions.map((q) => q?.konu)).filter(
		(s): s is string => isText(s) && topics.has(s),
	);
}

/**
 * Checks an exam against the content model and the catalogue, and turns it into the
 * `denemeler` row (and its topic links). Collects every problem instead of stopping at the first,
 * so the agent can fix them all at once.
 */
export async function toDocumentData(
	input: ExamInput,
	options: { documentId?: string } = {},
): Promise<{
	data: Record<string, unknown> | null;
	hatalar: Issue[];
	uyarilar: Issue[];
}> {
	const hatalar: Issue[] = [];
	const uyarilar: Issue[] = [];
	const fail: Fail = (yol, hata) => hatalar.push({ yol, hata });

	if (!input || typeof input !== "object")
		return {
			data: null,
			hatalar: [{ yol: "", hata: "JSON nesnesi bekleniyor" }],
			uyarilar,
		};

	const slug = slugify(isText(input.slug) ? input.slug : String(input.baslik ?? ""));
	checkExamFields(input, slug, fail);

	const sql = db();
	await checkSlugIsFree(sql, slug, options.documentId, fail);

	const grade = await oneBySlug(sql, "grades", input.sinif);
	if (input.sinif && !grade) fail("sinif", `"${input.sinif}" sınıfı yok (GET /katalog → siniflar)`);
	const subject = await oneBySlug(sql, "subjects", input.ders);
	if (input.ders && !subject) fail("ders", `"${input.ders}" dersi yok (GET /katalog → dersler)`);

	const questions = Array.isArray(input.sorular) ? input.sorular : [];
	const topicSlugs = [
		...new Set([...(input.konular ?? []), ...questions.map((q) => q?.konu).filter(isText)]),
	];
	const topics = await bySlug(sql, "konular", topicSlugs);
	const checker: Checker = {
		fail,
		warn: (yol, hata) => uyarilar.push({ yol, hata }),
		topics,
		files: await loadMedia(sql, questions),
	};

	const sorular = questions.map((q, i) => toQuestion(q, i, checker));
	const examTopics = examTopicSlugs(input, questions, checker);

	if (hatalar.length) return { data: null, hatalar, uyarilar };
	return {
		data: {
			baslik: input.baslik.trim(),
			slug,
			aciklama: input.aciklama ?? null,
			sinavTuru: input.sinavTuru,
			sinif: grade?.id ?? null,
			ders: subject?.id ?? null,
			konular: [...new Set(examTopics.map((s) => topics.get(s)?.id as number))],
			sureDakika: input.sureDakika,
			oneCikan: Boolean(input.oneCikan),
			sorular,
			SEO: input.SEO
				? {
						metaTitle: input.SEO.metaTitle,
						metaDescription: input.SEO.metaDescription,
						keywords: input.SEO.keywords ?? null,
					}
				: null,
		},
		hatalar,
		uyarilar,
	};
}

type MediaRow = {
	id: number;
	url: string;
	alternativeText?: string | null;
	width?: number;
	height?: number;
} | null;
const mediaOut = (m: MediaRow) =>
	m
		? {
				id: m.id,
				url: m.url,
				alt: m.alternativeText ?? "",
				width: m.width,
				height: m.height,
			}
		: null;

/** A stored exam in the same format the API accepts, plus read-only ids and media URLs. */
// biome-ignore lint/suspicious/noExplicitAny: a populated document
export function fromDocument(doc: any, topicSlugs: Map<string, string> = new Map()) {
	return {
		documentId: doc.documentId,
		durum: doc.publishedAt ? "yayında" : "taslak",
		baslik: doc.baslik,
		slug: doc.slug,
		aciklama: doc.aciklama ?? null,
		sinavTuru: doc.sinavTuru,
		sinif: doc.sinif?.slug ?? null,
		ders: doc.ders?.slug ?? null,
		konular: (doc.konular ?? []).map((k: { slug: string }) => k.slug),
		sureDakika: doc.sureDakika,
		oneCikan: Boolean(doc.oneCikan),
		// biome-ignore lint/suspicious/noExplicitAny: component
		sorular: (doc.sorular ?? []).map((q: any, i: number) => ({
			no: i + 1,
			metin: blocksToPlain(q.metin) || blocksToText(q.metin),
			gorsel: q.gorsel?.id ?? null,
			gorselBilgi: mediaOut(q.gorsel),
			// biome-ignore lint/suspicious/noExplicitAny: component
			secenekler: (q.secenekler ?? []).map((o: any) => ({
				metin: o.metin ?? null,
				gorsel: o.gorsel?.id ?? null,
				gorselBilgi: mediaOut(o.gorsel),
			})),
			dogruSecenek: q.dogruSecenek,
			zorluk: q.zorluk,
			konu: typeof q.konu === "string" ? (topicSlugs.get(q.konu) ?? null) : (q.konu?.slug ?? null),
			cozum: blocksToPlain(q.cozum) || null,
			videoCozum: q.videoCozum ?? null,
		})),
		SEO: doc.SEO
			? {
					metaTitle: doc.SEO.metaTitle,
					metaDescription: doc.SEO.metaDescription,
					keywords: doc.SEO.keywords ?? null,
				}
			: null,
	};
}
