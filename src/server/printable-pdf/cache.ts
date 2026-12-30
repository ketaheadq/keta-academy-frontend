import { lessonPath } from "@/lib/catalog";
import "server-only";
import { createHash } from "node:crypto";
import { db } from "@/server/db";
import { siteUrl } from "@/server/deneme/config";
import { LETTERS } from "@/server/deneme/scoring";
import {
	type Block,
	blockImageUrls,
	blocksToText,
	type PrintableInput,
	renderPrintablePdf,
} from "./render";

/**
 * Printable PDFs (quizzes, mock exams), generated once and kept in the database
 * (quiz_pdfs, deneme_pdfs).
 *
 * - Saving a quiz or exam in the admin panel deletes its stored PDF (`forgetPdf`).
 * - A download with no stored PDF builds it on the spot and stores it.
 * - Each stored PDF carries a hash of the published content it was made from; a download
 *   whose hash no longer matches rebuilds it, so an edit made elsewhere never serves a stale file.
 *
 * Only the published version counts: draft edits don't change what students see.
 */

/** Bump when the PDF layout changes, so stored PDFs are rebuilt with the new layout. */
const RENDER_VERSION = "2";

type Kind = "quiz" | "deneme";
const TABLE = { quiz: "quiz_pdfs", deneme: "deneme_pdfs" } as const;
const KEY = { quiz: "quiz_document_id", deneme: "deneme_document_id" } as const;

type Ordered = { order?: number | null };
const byOrder = <T extends Ordered>(items: T[]) =>
	items
		.map((item, i) => ({ item, i }))
		.sort((a, b) => (a.item.order ?? 0) - (b.item.order ?? 0) || a.i - b.i)
		.map(({ item }) => item);

/** The stored JSON of a quiz's and an exam's questions: only the fields that are printed. */
type QuizQuestion = Ordered & {
	text?: Block[] | null;
	type?: string;
	options?: (Ordered & { text: string })[] | null;
};
type StoredImage = { url?: string } | null;
type DenemeQuestion = {
	metin?: Block[] | null;
	gorsel?: StoredImage;
	secenekler?: { metin?: string | null; gorsel?: StoredImage }[] | null;
	dogruSecenek?: string | null;
};

/** The lesson page that uses the quiz, linked from the PDF. */
async function quizPageUrl(quizId: number) {
	const sql = db();
	const [row] = await sql`select l.slug as lesson, c.slug as course from lessons l
		join course_lessons cl on cl.lesson_id = l.id join courses c on c.id = cl.course_id
		where l.quiz_id = ${quizId} and l.published_at is not null and c.published_at is not null
		order by cl.id limit 1`;
	return row ? `${siteUrl()}${lessonPath(row.course, row.lesson)}` : null;
}

/**
 * What is printed. An exam brings its answer key; a quiz has none (isCorrect is never read), and
 * neither brings its explanations: those are on the site.
 */
async function load(kind: Kind, documentId: string): Promise<PrintableInput | null> {
	const sql = db();
	if (kind === "quiz") {
		const [quiz] =
			await sql`select * from quizzes where document_id = ${documentId} and published_at is not null`;
		if (!quiz) return null;
		const questions = byOrder((quiz.questions ?? []) as QuizQuestion[]);
		return {
			kind: "Quiz",
			title: quiz.title,
			description: quiz.description,
			meta: `${questions.length} soru`,
			questions: questions.map((q) => ({
				text: blocksToText(q.text),
				imageUrls: blockImageUrls(q.text),
				options: byOrder(q.options ?? []).map((o, i) => ({
					label: q.type === "trueFalse" ? "○" : `${"ABCDEFGHIJ"[i] ?? i + 1})`,
					text: o.text,
				})),
			})),
			pageUrl: await quizPageUrl(quiz.id),
			ctaTitle: "Cevaplarını kontrol et",
			ctaText: "Bu quizi KetaLearn'de çöz; sonucunu ve çözümleri hemen gör →",
		};
	}
	const [deneme] =
		await sql`select * from denemeler where document_id = ${documentId} and published_at is not null`;
	if (!deneme) return null;
	const sorular = (deneme.sorular ?? []) as DenemeQuestion[];
	const meta = [
		deneme.sinav_turu && deneme.sinav_turu !== "Okul" ? deneme.sinav_turu : null,
		`${sorular.length} soru`,
		deneme.sure_dakika ? `${deneme.sure_dakika} dakika` : null,
	]
		.filter(Boolean)
		.join(" · ");
	return {
		kind: "Deneme Sınavı",
		title: deneme.baslik,
		description: deneme.aciklama,
		meta,
		questions: sorular.map((soru) => ({
			text: blocksToText(soru.metin),
			imageUrls: [...(soru.gorsel?.url ? [soru.gorsel.url] : []), ...blockImageUrls(soru.metin)],
			options: (soru.secenekler ?? []).slice(0, LETTERS.length).map((secenek, i) => ({
				label: `${LETTERS[i]})`,
				text: secenek.metin ?? "",
				imageUrl: secenek.gorsel?.url ?? null,
			})),
		})),
		answers: sorular.map((soru) =>
			(LETTERS as readonly string[]).includes(soru.dogruSecenek ?? "")
				? (soru.dogruSecenek as string)
				: "–",
		),
		pageUrl: `${siteUrl()}/deneme-sinavlari/${deneme.slug}`,
		ctaTitle: "Netini ve konu analizini öğren",
		ctaText:
			"Cevaplarını işaretle, netini hemen gör; çözümler ve konu analizi ücretsiz raporunda →",
	};
}

const contentHash = (input: PrintableInput) =>
	createHash("sha256")
		.update(JSON.stringify([RENDER_VERSION, input, siteUrl()]))
		.digest("hex");

/** Deletes a stored PDF (after the quiz or exam changed). */
export async function forgetPdf(kind: Kind, documentId: string) {
	const sql = db();
	await sql`delete from ${sql(TABLE[kind])} where ${sql(KEY[kind])} = ${documentId}`;
}

const inFlight = new Map<string, Promise<Buffer | null>>();

async function build(kind: Kind, documentId: string) {
	const input = await load(kind, documentId);
	if (!input?.questions.length) {
		await forgetPdf(kind, documentId);
		return null;
	}
	const sql = db();
	const hash = contentHash(input);
	const [stored] =
		await sql`select content_hash, pdf from ${sql(TABLE[kind])} where ${sql(KEY[kind])} = ${documentId}`;
	if (stored && stored.content_hash === hash) return Buffer.from(stored.pdf as Uint8Array);
	const pdf = await renderPrintablePdf(input);
	await sql`insert into ${sql(TABLE[kind])} ${sql({ [KEY[kind]]: documentId, content_hash: hash, pdf, updated_at: new Date() })}
		on conflict (${sql(KEY[kind])}) do update set content_hash = excluded.content_hash, pdf = excluded.pdf, updated_at = now()`;
	return pdf;
}

/** The PDF: the stored one when it's up to date, otherwise built now and stored. */
export function getPdf(kind: Kind, documentId: string): Promise<Buffer | null> {
	const key = `${kind}:${documentId}`;
	const running = inFlight.get(key);
	if (running) return running;
	const job = build(kind, documentId).finally(() => inFlight.delete(key));
	inFlight.set(key, job);
	return job;
}

/** `isPublic`: anyone may have the file, so the hosting can hand out one copy for an hour. */
export function pdfResponse(pdf: Buffer, fileName: string, isPublic = false) {
	return new Response(new Uint8Array(pdf), {
		headers: {
			"Content-Type": "application/pdf",
			"Content-Disposition": `attachment; filename="${fileName}"`,
			"Cache-Control": isPublic ? "public, max-age=0, s-maxage=3600" : "private, no-store",
			"X-Robots-Tag": "noindex",
		},
	});
}
