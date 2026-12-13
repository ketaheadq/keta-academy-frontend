/**
 * CSV'deki YouTube videolarını bir kursa ders (lesson) olarak yükler.
 *
 * Kullanım:
 *   KETA_API_URL=https://ketalearn.cloud ICERIK_API_TOKEN=xxx \
 *     node scripts/import-lessons.ts --course <kurs-slug> --csv dersler.csv [--draft] [--dry-run]
 *
 *   --course   Derslerin ekleneceği kursun slug'ı (kurs taslakta olabilir).
 *   --csv      CSV dosyası. Satır sırası = ders sırası.
 *   --draft    Dersleri taslak olarak oluşturur (varsayılan: yayınlanmış).
 *   --dry-run  Hiçbir şey yazmadan ne yapılacağını listeler.
 *
 * CSV sütunları (başlık satırı zorunlu, ayraç , veya ; olabilir):
 *   url, title             zorunlu
 *   description            opsiyonel (boşsa başlık kullanılır)
 *   metaTitle, metaDescription, keywords
 *                          opsiyonel; boş olanlar başlık ve kurs adından üretilir
 *
 * Akış (her satır için):
 *   1. Ders slug'ı "<kurs-slug>-<başlık-slug>" olarak üretilir.
 *   2. Bu slug kursa zaten bağlıysa satır atlanır (script tekrar çalıştırılabilir).
 *   3. Aynı slug'lı ders varsa yenisi oluşturulmaz, o ders kursa bağlanır.
 *   4. Başlık başka bir derste kullanılıyorsa sonuna " (Kurs Adı)" eklenir.
 *   5. POST /api/icerik/lessons (SEO ile) → POST /api/icerik/course-lessons (sıra ile).
 *
 * Konu bağlama, video kontrolü ve çalma listesi okuma için import-playlist.py'yi kullan (--csv).
 */
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

const SITE_NAME = "KetaLearn";

const { values: args } = parseArgs({
	options: {
		course: { type: "string" },
		csv: { type: "string" },
		draft: { type: "boolean", default: false },
		"dry-run": { type: "boolean", default: false },
	},
});

const API_URL = process.env.KETA_API_URL?.replace(/\/$/, "");
const TOKEN = process.env.ICERIK_API_TOKEN;
if (!API_URL || !TOKEN || !args.course || !args.csv) {
	console.error(
		"Kullanım: KETA_API_URL=... ICERIK_API_TOKEN=... node scripts/import-lessons.ts --course <slug> --csv <dosya> [--draft] [--dry-run]",
	);
	process.exit(1);
}
const dryRun = args["dry-run"];

// ─── İçerik API yardımcıları ────────────────────────────────────────────────

/** Address of a content API path, always on the site named by KETA_API_URL. */
function apiUrl(apiPath: string) {
	const site = new URL(API_URL as string);
	const url = new URL(`/api/icerik/${apiPath}`, site);
	if (!/^https?:$/.test(url.protocol) || url.origin !== site.origin)
		throw new Error(`Geçersiz adres: ${url}`);
	return url;
}

async function api<T>(apiPath: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
	const url = apiUrl(apiPath);
	// biome-ignore format: the NOSONAR note must stay on the line it is about
	const res = await fetch(url, { // NOSONAR apiUrl() keeps it on the site named by the user
		method: init.method ?? "GET",
		headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
		body: init.body === undefined ? undefined : JSON.stringify(init.body),
	});
	if (!res.ok) {
		throw new Error(
			`${init.method ?? "GET"} /api/icerik/${apiPath} → ${res.status} ${await res.text()}`,
		);
	}
	return (await res.json()) as T;
}

type Doc = { documentId: string };
const q = encodeURIComponent;

// status=draft: yayınlanmamış kayıtları da bulur.
async function findOne<T extends Doc>(collection: string, field: string, value: string) {
	const res = await api<{ data: T[] }>(
		`${collection}?filters[${field}][$eq]=${q(value)}&status=draft&pagination[pageSize]=1`,
	);
	return res.data[0];
}

// ─── Metin yardımcıları ──────────────────────────────────────────────────────

function slugify(text: string): string {
	const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
	return text
		.toLocaleLowerCase("tr-TR")
		.replace(/[çğıöşü]/g, (c) => map[c])
		.normalize("NFKD")
		.replace(/[̀-ͯ]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
}

/** Metni kelime sınırından keser. */
function truncate(text: string, max: number): string {
	const clean = text.replace(/\s+/g, " ").trim();
	if (clean.length <= max) return clean;
	const cut = clean.slice(0, max - 1);
	return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max / 2)).trim()}…`;
}

function buildSEO(row: Row, title: string, courseTitle: string) {
	const withSite = `${title} | ${courseTitle} | ${SITE_NAME}`;
	const metaTitle =
		row.metaTitle || (withSite.length <= 60 ? withSite : truncate(`${title} | ${SITE_NAME}`, 60));
	const metaDescription = truncate(
		row.metaDescription ||
			row.description ||
			`${courseTitle} kursunda "${title}" dersini ücretsiz izle, ilerlemeni takip et ve quizlerle pekiştir.`,
		155,
	);
	const keywords =
		row.keywords || [title, courseTitle, SITE_NAME, "ders videosu", "ücretsiz ders"].join(", ");
	return { metaTitle, metaDescription, keywords };
}

// ─── CSV ─────────────────────────────────────────────────────────────────────

type Row = {
	line: number;
	url: string;
	title: string;
	description?: string;
	metaTitle?: string;
	metaDescription?: string;
	keywords?: string;
};

type CsvState = { rows: string[][]; row: string[]; field: string; quoted: boolean };

function endField(state: CsvState) {
	state.row.push(state.field);
	state.field = "";
}

function endRow(state: CsvState) {
	endField(state);
	state.rows.push(state.row);
	state.row = [];
}

/** Takes in one character inside quotes; returns how many characters it used ("" is two). */
function readQuoted(state: CsvState, c: string, next: string | undefined): number {
	if (c === '"' && next === '"') {
		state.field += '"';
		return 2;
	}
	if (c === '"') state.quoted = false;
	else state.field += c;
	return 1;
}

/** Takes in one character outside quotes; returns how many characters it used (\r\n is two). */
function readPlain(state: CsvState, c: string, next: string | undefined, sep: string): number {
	if (c === '"') state.quoted = true;
	else if (c === sep) endField(state);
	else if (c === "\n" || c === "\r") {
		endRow(state);
		if (c === "\r" && next === "\n") return 2;
	} else state.field += c;
	return 1;
}

/** Tırnaklı alanları, alan içi satır sonlarını ve , / ; ayraçlarını destekler. */
function parseCSV(text: string): string[][] {
	const src = text.replace(/^﻿/, "");
	const firstLine = src.slice(0, src.indexOf("\n") >>> 0);
	const sep =
		(firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
	const state: CsvState = { rows: [], row: [], field: "", quoted: false };
	let i = 0;
	while (i < src.length) {
		i += state.quoted
			? readQuoted(state, src[i], src[i + 1])
			: readPlain(state, src[i], src[i + 1], sep);
	}
	if (state.field || state.row.length) endRow(state);
	return state.rows.filter((r) => r.some((cell) => cell.trim()));
}

function readRows(text: string): Row[] {
	const [header, ...lines] = parseCSV(text);
	const aliases: Record<string, keyof Row> = {
		url: "url",
		videourl: "url",
		link: "url",
		title: "title",
		baslik: "title",
		description: "description",
		aciklama: "description",
		metatitle: "metaTitle",
		metadescription: "metaDescription",
		keywords: "keywords",
	};
	const columns = header.map((h) => aliases[slugify(h).replace(/-/g, "")]);
	if (!columns.includes("url") || !columns.includes("title")) {
		throw new Error(
			`CSV başlığında "url" ve "title" sütunları olmalı. Bulunan: ${header.join(", ")}`,
		);
	}
	return lines.map((cells, index) => {
		const row = { line: index + 2 } as Row;
		columns.forEach((key, i) => {
			const value = cells[i]?.trim();
			if (key && value) (row[key] as string) = value;
		});
		return row;
	});
}

// ─── Ana akış ────────────────────────────────────────────────────────────────

/** The CSV named on the command line; only a .csv inside the project or the temporary folder. */
function csvPath(value: string) {
	const file = path.resolve(value);
	const roots = [path.resolve(import.meta.dirname, "../.."), tmpdir()];
	const inside = roots.some((root) => file.startsWith(root + path.sep));
	if (!inside || path.extname(file).toLowerCase() !== ".csv")
		throw new Error(`${file}: yalnızca proje klasöründeki bir .csv dosyası okunabilir`);
	return file;
}

const rows = readRows(await readFile(csvPath(args.csv), "utf8")); // NOSONAR checked by csvPath()

const course = await findOne<Doc & { title: string; slug: string }>("courses", "slug", args.course);
if (!course) throw new Error(`"${args.course}" slug'ına sahip kurs bulunamadı`);
// Titles come from the site; line breaks in one can't pass for lines of this output.
console.log(`📚 Kurs: ${course.title.replace(/[\r\n]+/g, " ")} (${q(course.documentId)})\n`); // NOSONAR

// Kursa bağlı mevcut dersler ve son sıra numarası
const linked = new Set<string>();
let order = 0;
for (let page = 1; ; page++) {
	const res = await api<{
		data: { order: number; lesson: { slug: string } | null }[];
		meta: { pagination: { pageCount: number } };
	}>(
		`course-lessons?filters[course][documentId][$eq]=${course.documentId}` +
			"&populate[lesson][fields][0]=slug" +
			`&pagination[page]=${page}&pagination[pageSize]=100`,
	);
	for (const link of res.data) {
		order = Math.max(order, link.order ?? 0);
		if (link.lesson?.slug) linked.add(link.lesson.slug);
	}
	if (page >= res.meta.pagination.pageCount) break;
}

const stats = { created: 0, reused: 0, skipped: 0, failed: 0 };

/**
 * Runs `work` for each item one after the other, in order: a row's place in the course and
 * the "already linked" check both depend on the rows before it.
 */
async function inTurn<T>(items: readonly T[], work: (item: T, index: number) => Promise<void>) {
	await items.reduce((done, item, index) => done.then(() => work(item, index)), Promise.resolve());
}

/** Creates the lesson of a row; on a dry run only prints what would be created. */
async function createLesson(row: Row, slug: string, label: string): Promise<Doc> {
	const titleTaken = await findOne<Doc>("lessons", "title", row.title);
	const title = titleTaken ? `${row.title} (${course.title})` : row.title;
	const data = {
		title,
		slug,
		description: row.description || row.title,
		videoURL: row.url,
		// SEO metinlerinde kurs eki olmadan orijinal başlık kullanılır.
		SEO: buildSEO(row, row.title, course.title),
	};
	if (dryRun) {
		console.log(`🧪 ${label}: oluşturulacak →`, JSON.stringify(data));
		return { documentId: "(dry-run)" };
	}
	const created = await api<{ data: Doc }>(`lessons${args.draft ? "?status=draft" : ""}`, {
		method: "POST",
		body: { data },
	});
	const renamed = title === row.title ? "" : ` ("${title}")`;
	console.log(`✅ ${label}: ders oluşturuldu${renamed}`);
	return created.data;
}

async function importRow(row: Row) {
	const label = `#${row.line} ${row.title ?? "(başlıksız)"}`;
	try {
		if (!row.url || !row.title) throw new Error("url ve title zorunlu");

		const slug = `${slugify(course.slug)}-${slugify(row.title)}`;
		if (linked.has(slug)) {
			stats.skipped++;
			console.log(`⏭  ${label}: zaten bu kursta`);
			return;
		}

		let lesson = await findOne<Doc>("lessons", "slug", slug);
		if (lesson) {
			// Taslak dersler yukarıdaki listede görünmeyebilir; bağlantıyı doğrudan kontrol et.
			const link = await api<{ data: unknown[] }>(
				`course-lessons?filters[course][documentId][$eq]=${course.documentId}` +
					`&filters[lesson][documentId][$eq]=${lesson.documentId}&pagination[pageSize]=1`,
			);
			if (link.data.length) {
				stats.skipped++;
				linked.add(slug);
				console.log(`⏭  ${label}: zaten bu kursta`);
				return;
			}
			stats.reused++;
			console.log(`🔗 ${label}: mevcut ders bağlanıyor`);
		} else {
			lesson = await createLesson(row, slug, label);
			stats.created++;
		}

		order += 10;
		if (!dryRun) {
			await api("course-lessons", {
				method: "POST",
				body: { data: { course: course.documentId, lesson: lesson.documentId, order } },
			});
		}
		linked.add(slug);
	} catch (error) {
		stats.failed++;
		console.error(`❌ ${label}: ${(error as Error).message}`);
	}
}

await inTurn(rows, importRow);

console.log(
	`\n${dryRun ? "[dry-run] " : ""}Bitti: ${stats.created} oluşturuldu, ${stats.reused} mevcut ders bağlandı, ` +
		`${stats.skipped} atlandı, ${stats.failed} hata.`,
);
if (stats.failed) process.exitCode = 1;
