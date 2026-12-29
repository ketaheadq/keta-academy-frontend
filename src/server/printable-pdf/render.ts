import path from "node:path";
import PDFDocument from "pdfkit";
import { siteUrl } from "@/server/deneme/config";

/**
 * Printable question sheets (quizzes and mock exams). Callers pass in just what is printed, so
 * nothing else can leak into the file: an exam's answer key goes on a page of its own at the
 * back, and only when `answers` is given.
 */

// Bundled with the app (assets/fonts); see outputFileTracingIncludes in next.config.ts.
const FONT = path.join(process.cwd(), "assets/fonts/DejaVuSans.ttf");
const FONT_BOLD = path.join(process.cwd(), "assets/fonts/DejaVuSans-Bold.ttf");

const C = {
	ink: "#0f172a",
	muted: "#64748b",
	line: "#e2e8f0",
	soft: "#f1f5f9",
	primary: "#0f172a",
	link: "#1d4ed8",
};

const MARGIN = 50;

/** A node of the blocks JSON (a block or an inline node): only the fields read here. */
export type Block = {
	type?: string;
	text?: string;
	format?: string;
	children?: Block[];
	image?: { url?: string } | null;
};

export type PrintableQuestion = {
	text: string;
	/** Figures shown under the question text. */
	imageUrls: string[];
	options: { label: string; text: string; imageUrl?: string | null }[];
};

export type PrintableInput = {
	/** Small label above the title, e.g. "Quiz" or "Deneme Sınavı". */
	kind: string;
	title: string;
	description?: string | null;
	/** Line under the title, e.g. "20 soru · 40 dakika". */
	meta: string;
	questions: PrintableQuestion[];
	/** The right option of each question, in order; left out, the file has no answer key. */
	answers?: string[];
	/** Where the questions are solved on the site, linked from the PDF. */
	pageUrl: string | null;
	ctaTitle: string;
	ctaText: string;
};

/** Plain text of a blocks field, one line per block; images are left out. */
export function blocksToText(blocks: Block[] | null | undefined): string {
	const inline = (nodes: Block[] | undefined): string =>
		(nodes ?? [])
			.map((node) => (node.type === "text" ? (node.text ?? "") : inline(node.children)))
			.join("");
	const lines: string[] = [];
	for (const block of blocks ?? []) {
		if (block.type === "image") continue;
		if (block.type === "list") {
			(block.children ?? []).forEach((item: Block, i: number) => {
				const bullet = block.format === "ordered" ? `${i + 1}.` : "•";
				lines.push(`${bullet} ${inline(item.children)}`);
			});
			continue;
		}
		lines.push(inline(block.children));
	}
	return lines
		.join("\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}

export function blockImageUrls(blocks: Block[] | null | undefined): string[] {
	return (blocks ?? [])
		.filter((block) => block.type === "image" && block.image?.url)
		.map((block) => String(block.image?.url));
}

/** PNG/JPEG are embedded as is; SVG and WebP are rasterised with sharp. */
async function fetchImage(url: string): Promise<Buffer | null> {
	try {
		const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
		if (!response.ok) return null;
		const buffer = Buffer.from(await response.arrayBuffer());
		const png = buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
		const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8;
		if (png || jpeg) return buffer;
		const head = buffer.subarray(0, 512).toString("utf8");
		const isSvg = /\.svg(\?|$)/i.test(url) || head.includes("<svg");
		const isWebp = buffer.subarray(8, 12).toString("ascii") === "WEBP";
		if (!isSvg && !isWebp) return null;
		const sharp = (await import("sharp")).default;
		return await sharp(buffer, { density: 200 })
			.flatten({ background: "#ffffff" })
			.png()
			.toBuffer();
	} catch {
		return null;
	}
}

const KEY_COLUMNS = 5;
const KEY_ROW_HEIGHT = 26;

/**
 * The answer key on a page of its own, so it can be kept apart, numbered down the columns. One
 * page holds about 125 answers; a longer exam goes on to the next.
 */
function drawAnswerKey(doc: PDFKit.PDFDocument, title: string, answers: string[]) {
	const width = doc.page.width - MARGIN * 2;
	const columnWidth = width / KEY_COLUMNS;
	let start = 0;
	while (start < answers.length) {
		doc.addPage();
		doc
			.font("bold")
			.fontSize(18)
			.fillColor(C.ink)
			.text("Cevap anahtarı", MARGIN, MARGIN, { width });
		doc
			.font("regular")
			.fontSize(10.5)
			.fillColor(C.muted)
			.text(title, MARGIN, doc.y + 4, { width });
		const top = doc.y + 18;
		const fits = Math.floor((doc.page.height - doc.page.margins.bottom - top) / KEY_ROW_HEIGHT);
		const rows = Math.min(fits, Math.ceil((answers.length - start) / KEY_COLUMNS));
		const onPage = answers.slice(start, start + rows * KEY_COLUMNS);
		for (const [index, answer] of onPage.entries()) {
			const row = index % rows;
			const x = MARGIN + Math.floor(index / rows) * columnWidth;
			const y = top + row * KEY_ROW_HEIGHT;
			if (row % 2 === 0) doc.rect(x, y, columnWidth - 8, KEY_ROW_HEIGHT).fill(C.soft);
			doc
				.font("regular")
				.fontSize(11)
				.fillColor(C.muted)
				.text(`${start + index + 1}.`, x + 10, y + 7, { width: 30, lineBreak: false });
			doc
				.font("bold")
				.fontSize(11)
				.fillColor(C.ink)
				.text(answer, x + 44, y + 7, { width: 30, lineBreak: false });
		}
		start += onPage.length;
	}
}

export async function renderPrintablePdf(input: PrintableInput): Promise<Buffer> {
	const urls = new Set<string>();
	for (const q of input.questions) {
		for (const url of q.imageUrls) urls.add(url);
		for (const o of q.options) if (o.imageUrl) urls.add(o.imageUrl);
	}
	const images = new Map(
		(await Promise.all([...urls].map(async (url) => [url, await fetchImage(url)] as const))).filter(
			([, img]) => img,
		) as [string, Buffer][],
	);

	const doc = new PDFDocument({
		size: "A4",
		margins: { top: MARGIN, bottom: MARGIN + 20, left: MARGIN, right: MARGIN },
		bufferPages: true,
		info: { Title: `${input.title} – ${input.kind}`, Author: "KetaLearn" },
	});
	doc.registerFont("regular", FONT);
	doc.registerFont("bold", FONT_BOLD);
	const chunks: Buffer[] = [];
	doc.on("data", (chunk: Buffer) => chunks.push(chunk));
	const done = new Promise<Buffer>((resolve) =>
		doc.on("end", () => resolve(Buffer.concat(chunks))),
	);

	const width = doc.page.width - MARGIN * 2;
	const left = MARGIN;
	const ensureSpace = (height: number) => {
		if (doc.y + height > doc.page.height - doc.page.margins.bottom) doc.addPage();
	};
	// openImage exists at runtime but isn't in @types/pdfkit.
	const open = (buffer: Buffer) =>
		(doc as unknown as { openImage(src: Buffer): { width: number; height: number } }).openImage(
			buffer,
		);
	const fitImage = (buffer: Buffer, maxW: number, maxH: number) => {
		const img = open(buffer);
		const scale = Math.min(maxW / img.width, maxH / img.height, 1);
		return { img, w: img.width * scale, h: img.height * scale };
	};
	const missingFigure = (x: number) =>
		doc.font("regular").fontSize(9).fillColor(C.muted).text("(Şekil için siteye bakın.)", x, doc.y);

	// ── Header ────────────────────────────────────────────────────────────────
	doc.rect(0, 0, doc.page.width, 110).fill(C.primary);
	doc.font("bold").fontSize(11).fillColor("#fbbf24").text(`KetaLearn · ${input.kind}`, left, 30);
	doc.font("bold").fontSize(20).fillColor("#ffffff").text(input.title, left, 48, {
		width,
		height: 30,
		ellipsis: true,
	});
	doc
		.font("regular")
		.fontSize(10)
		.fillColor("#cbd5e1")
		.text(`${input.meta} · Ad Soyad: ______________________`, left, 82);
	doc.y = 130;
	if (input.description?.trim()) {
		doc
			.font("regular")
			.fontSize(10.5)
			.fillColor(C.muted)
			.text(input.description.trim(), left, doc.y, { width, lineGap: 3 });
		doc.moveDown(0.8);
	}

	// ── Questions ─────────────────────────────────────────────────────────────
	input.questions.forEach((question, index) => {
		const figures = question.imageUrls
			.map((url) => images.get(url))
			.filter((img): img is Buffer => Boolean(img));
		// Keep a question's text, figure and options together on one page when they fit.
		const textH = doc
			.font("regular")
			.fontSize(11)
			.heightOfString(question.text || " ", { width: width - 28, lineGap: 3 });
		const figH = figures.reduce((sum, img) => sum + fitImage(img, width * 0.75, 220).h + 10, 0);
		const optH = question.options.reduce(
			(sum, o) => sum + 22 + (o.imageUrl && images.has(o.imageUrl) ? 90 : 0),
			0,
		);
		ensureSpace(Math.min(40 + textH + figH + optH, 600));

		const top = doc.y;
		doc
			.font("bold")
			.fontSize(11)
			.fillColor(C.ink)
			.text(`${index + 1}.`, left, top, { width: 26 });
		doc
			.font("regular")
			.fontSize(11)
			.fillColor(C.ink)
			.text(question.text, left + 28, top, { width: width - 28, lineGap: 3 });
		for (const buffer of figures) {
			const { img, w, h } = fitImage(buffer, width * 0.75, 220);
			ensureSpace(h + 10);
			doc.image(img as unknown as Buffer, left + 28, doc.y + 6, { width: w, height: h });
			doc.y += h + 10;
		}
		if (question.imageUrls.length > figures.length) missingFigure(left + 28);
		doc.moveDown(0.4);
		for (const option of question.options) {
			ensureSpace(20);
			doc
				.font("regular")
				.fontSize(10.5)
				.fillColor(C.ink)
				.text(`${option.label}  ${option.text}`, left + 36, doc.y, {
					width: width - 36,
					lineGap: 2,
				});
			const optionImage = option.imageUrl ? images.get(option.imageUrl) : null;
			if (optionImage) {
				const { img, w, h } = fitImage(optionImage, 180, 80);
				ensureSpace(h + 8);
				doc.image(img as unknown as Buffer, left + 56, doc.y + 4, { width: w, height: h });
				doc.y += h + 8;
			} else if (option.imageUrl) {
				missingFigure(left + 56);
			}
			doc.moveDown(0.25);
		}
		doc.moveDown(0.6);
		if (index < input.questions.length - 1) {
			doc
				.moveTo(left, doc.y)
				.lineTo(left + width, doc.y)
				.lineWidth(0.5)
				.strokeColor(C.line)
				.stroke();
			doc.moveDown(0.8);
		}
	});

	// ── Call to action: the answers are checked on the site ─────────────────
	ensureSpace(90);
	doc.moveDown(1);
	const ctaY = doc.y;
	doc.roundedRect(left, ctaY, width, 70, 10).fill(C.soft);
	doc
		.font("bold")
		.fontSize(12)
		.fillColor(C.ink)
		.text(input.ctaTitle, left + 16, ctaY + 12, { width: width - 32 });
	doc
		.font("regular")
		.fontSize(10)
		.fillColor(C.link)
		.text(input.ctaText, left + 16, ctaY + 34, {
			width: width - 32,
			link: input.pageUrl ?? siteUrl(),
			underline: true,
		});
	doc.y = ctaY + 80;

	if (input.answers) drawAnswerKey(doc, input.title, input.answers);

	// ── Footer on every page ──────────────────────────────────────────────────
	const range = doc.bufferedPageRange();
	for (let i = 0; i < range.count; i++) {
		doc.switchToPage(range.start + i);
		const bottom = doc.page.margins.bottom;
		doc.page.margins.bottom = 0;
		doc
			.font("regular")
			.fontSize(8)
			.fillColor(C.muted)
			.text(
				`KetaLearn · ${siteUrl().replace(/^https?:\/\//, "")} · ${input.title} · Sayfa ${i + 1}/${range.count}`,
				MARGIN,
				doc.page.height - 35,
				{ width, align: "center", lineBreak: false },
			);
		doc.page.margins.bottom = bottom;
	}

	doc.end();
	return done;
}
