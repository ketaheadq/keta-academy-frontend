import path from "node:path";
import PDFDocument from "pdfkit";
import { raporGorusmeMesaji } from "@/lib/deneme";
import type { ReportComment } from "./ai";
import { siteUrl, whatsappNumber } from "./config";
import type { QuestionReview, ReportData } from "./service";

/**
 * Report PDF. The template owns numbers, answers and links; the AI's JSON only fills the
 * sentences (genel değerlendirme, konu yorumları, soru ipuçları, çalışma planı, kapanış).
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
	green: "#16a34a",
	amber: "#f59e0b",
	red: "#dc2626",
	whatsapp: "#25D366",
};

const MARGIN = 50;

type PdfInput = {
	/** Empty when no name was given. */
	ad: string;
	/** Whose number was left; null when none was. */
	yakinlik: "Veli" | "Ogrenci" | "Diger" | null;
	aramaIzni: boolean;
	raporAnahtari: string;
	data: ReportData;
	yorum: ReportComment | null;
	hocaNotu: string | null;
	tarih: Date;
};

/** Lesson links from the PDF carry UTM tags so visits show up as "rapor / pdf" in Analytics. */
function tracked(url: string) {
	return `${url}${url.includes("?") ? "&" : "?"}utm_source=rapor&utm_medium=pdf&utm_campaign=deneme`;
}

/** PNG/JPEG only (what PDFKit embeds); anything else is skipped with a note. */
async function fetchImage(url: string | null): Promise<Buffer | null> {
	if (!url) return null;
	try {
		const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
		if (!response.ok) return null;
		const buffer = Buffer.from(await response.arrayBuffer());
		const png = buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
		const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8;
		return png || jpeg ? buffer : null;
	} catch {
		return null;
	}
}

async function loadImages(sorular: QuestionReview[]) {
	const urls = new Set<string>();
	for (const q of sorular) {
		if (q.gorselUrl) urls.add(q.gorselUrl);
		for (const o of q.secenekler) if (o.gorselUrl) urls.add(o.gorselUrl);
	}
	const entries = await Promise.all(
		[...urls].map(async (url) => [url, await fetchImage(url)] as const),
	);
	return new Map(entries.filter(([, img]) => img) as [string, Buffer][]);
}

function rateColor(oran: number) {
	if (oran >= 75) return C.green;
	return oran >= 50 ? C.amber : C.red;
}

type Doc = InstanceType<typeof PDFDocument>;

/** The open document and the layout helpers every section of the report draws with. */
function createSheet(doc: Doc, images: Map<string, Buffer>) {
	const width = doc.page.width - MARGIN * 2;
	const left = MARGIN;
	const ensureSpace = (height: number) => {
		if (doc.y + height > doc.page.height - doc.page.margins.bottom) doc.addPage();
	};
	const heading = (text: string) => {
		ensureSpace(60);
		doc.moveDown(0.8).font("bold").fontSize(15).fillColor(C.ink).text(text, left, doc.y, { width });
		doc
			.moveTo(left, doc.y + 4)
			.lineTo(left + width, doc.y + 4)
			.lineWidth(1)
			.strokeColor(C.line)
			.stroke();
		doc.moveDown(0.8);
	};
	const paragraph = (text: string, opts: { color?: string; size?: number } = {}) => {
		doc
			.font("regular")
			.fontSize(opts.size ?? 10.5)
			.fillColor(opts.color ?? C.ink)
			.text(text, left, doc.y, {
				width,
				lineGap: 3,
			});
	};
	// openImage exists at runtime but isn't in @types/pdfkit.
	const open = (buffer: Buffer) =>
		(doc as unknown as { openImage(src: Buffer): { width: number; height: number } }).openImage(
			buffer,
		);
	const scaledHeight = (buffer: Buffer, maxW: number, maxH: number) => {
		const img = open(buffer);
		return img.height * Math.min(maxW / img.width, maxH / img.height, 1);
	};
	/** Draws an image scaled into [maxW, maxH] at the cursor and moves the cursor below it. */
	const image = (buffer: Buffer, x: number, maxW: number, maxH: number) => {
		const img = open(buffer);
		const scale = Math.min(maxW / img.width, maxH / img.height, 1);
		const h = img.height * scale;
		ensureSpace(h + 8);
		doc.image(img as unknown as Buffer, x, doc.y + 4, { width: img.width * scale, height: h });
		doc.y += h + 8;
	};
	const link = (label: string, url: string) => {
		doc.font("regular").fontSize(10.5).fillColor(C.link).text(label, left, doc.y, {
			width,
			link: url,
			underline: true,
		});
		doc.fillColor(C.ink);
	};
	return { doc, images, width, left, ensureSpace, heading, paragraph, scaledHeight, image, link };
}

type Sheet = ReturnType<typeof createSheet>;

const AI_NOTICE =
	"Genel değerlendirme, konu yorumları, ipuçları ve çalışma planı yapay zekâ ile hazırlanmıştır. Yol göstermek içindir; resmî bir sonuç ya da başarı garantisi değildir.";

function drawHeader({ doc, left, width, paragraph }: Sheet, input: PdfInput) {
	const { baslik } = input.data.deneme;
	// A long exam name takes a second line: the band and the date below it move down with it.
	const titleHeight = doc.font("bold").fontSize(20).heightOfString(baslik, { width });
	const dateY = 58 + titleHeight;
	doc.rect(0, 0, doc.page.width, dateY + 28).fill(C.primary);
	doc.font("bold").fontSize(11).fillColor("#fbbf24").text("KetaLearn · Deneme Raporu", left, 32);
	doc.font("bold").fontSize(20).fillColor("#ffffff").text(baslik, left, 50, { width });
	doc
		.font("regular")
		.fontSize(10)
		.fillColor("#cbd5e1")
		.text(input.tarih.toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" }), left, dateY);
	doc.y = dateY + 53;
	doc
		.font("bold")
		.fontSize(13)
		.fillColor(C.ink)
		.text(input.ad ? `Merhaba ${input.ad},` : "Merhaba,", left, doc.y);
	doc.moveDown(0.3);
	paragraph(
		"Deneme sonucunun konu konu analizi, yanlış ve boş soruların çözümleri ve sana özel çalışma önerileri aşağıda.",
		{
			color: C.muted,
		},
	);
	// Said first, before any comment: a reader must not take the AI's words for the teacher's.
	if (input.yorum) paragraph(AI_NOTICE, { color: C.muted, size: 9.5 });
}

function drawScoreBoxes({ doc, left, width, paragraph }: Sheet, data: ReportData) {
	doc.moveDown(1);
	const boxes: [string, string, boolean][] = [
		["Net", data.net.toLocaleString("tr-TR"), true],
		["Doğru", String(data.dogru), false],
		["Yanlış", String(data.yanlis), false],
		["Boş", String(data.bos), false],
	];
	const gap = 10;
	const boxW = (width - gap * 3) / 4;
	const boxY = doc.y;
	boxes.forEach(([label, value, main], i) => {
		const x = left + i * (boxW + gap);
		doc.roundedRect(x, boxY, boxW, 62, 8).fill(main ? C.primary : C.soft);
		doc
			.font("bold")
			.fontSize(22)
			.fillColor(main ? "#ffffff" : C.ink)
			.text(value, x, boxY + 10, { width: boxW, align: "center" });
		doc
			.font("regular")
			.fontSize(9)
			.fillColor(main ? "#cbd5e1" : C.muted)
			.text(label, x, boxY + 40, { width: boxW, align: "center" });
	});
	doc.y = boxY + 74;
	if (data.siralama) {
		paragraph(
			`Bu denemeyi çözen ${data.siralama.katilimci.toLocaleString("tr-TR")} öğrencinin %${data.siralama.yuzde}'inden daha yüksek net.`,
		);
	}
}

/** General assessment (written by the AI) and the note the teacher typed in the panel. */
function drawAssessment(
	{ doc, left, width, ensureSpace, heading, paragraph }: Sheet,
	input: PdfInput,
) {
	if (input.yorum?.genelDegerlendirme) {
		heading("Genel değerlendirme");
		paragraph(input.yorum.genelDegerlendirme);
	}
	if (input.hocaNotu?.trim()) {
		ensureSpace(70);
		doc.moveDown(0.8);
		const noteY = doc.y;
		const noteHeight =
			doc
				.font("regular")
				.fontSize(10.5)
				.heightOfString(input.hocaNotu, { width: width - 24, lineGap: 3 }) + 34;
		doc.roundedRect(left, noteY, width, noteHeight, 8).fill("#fef3c7");
		doc
			.font("bold")
			.fontSize(10)
			.fillColor("#92400e")
			.text("Çağlar Hoca'nın notu", left + 12, noteY + 10);
		doc
			.font("regular")
			.fontSize(10.5)
			.fillColor(C.ink)
			.text(input.hocaNotu, left + 12, noteY + 26, { width: width - 24, lineGap: 3 });
		doc.y = noteY + noteHeight;
	}
}

function drawTopicTable({ doc, left, width, ensureSpace, heading }: Sheet, data: ReportData) {
	heading("Konu bazında başarı");
	for (const konu of [...data.konular].sort((a, b) => a.oran - b.oran)) {
		ensureSpace(32);
		const y = doc.y;
		doc
			.font("regular")
			.fontSize(10)
			.fillColor(C.ink)
			.text(konu.ad, left, y, { width: width * 0.55 });
		doc
			.fillColor(C.muted)
			.text(`${konu.dogru}/${konu.toplam} · %${konu.oran}`, left, y, { width, align: "right" });
		const barY = y + 15;
		doc.roundedRect(left, barY, width, 6, 3).fill(C.soft);
		doc
			.roundedRect(left, barY, Math.max(6, (width * konu.oran) / 100), 6, 3)
			.fill(rateColor(konu.oran));
		doc.y = barY + 14;
	}
}

function drawPriorityTopics(
	{ doc, left, width, ensureSpace, heading, paragraph, link }: Sheet,
	data: ReportData,
	yorum: ReportComment | null,
) {
	if (!data.zayifKonular.length) return;
	heading("Önce bu konulara çalışalım");
	for (const konu of data.zayifKonular) {
		ensureSpace(80);
		doc
			.font("bold")
			.fontSize(11.5)
			.fillColor(C.ink)
			.text(`${konu.ad}  `, left, doc.y, { continued: true, width });
		doc.font("regular").fillColor(rateColor(konu.oran)).text(`%${konu.oran}`);
		const comment = yorum?.konuYorumlari.find((k) => k.konu === konu.ad)?.yorum;
		if (comment) {
			doc.moveDown(0.2);
			paragraph(comment);
		}
		doc.moveDown(0.2);
		if (konu.videolar.length) {
			for (const video of konu.videolar)
				link(`▶ Şu dersi izle: ${video.baslik}`, tracked(video.url));
		} else {
			paragraph("Bu konunun ders videoları yakında eklenecek.", { color: C.muted, size: 9.5 });
		}
		doc.moveDown(0.8);
	}
}

/** How an option is marked: the correct one, the student's wrong one, or neither. */
function optionStyle(isCorrect: boolean, isStudent: boolean) {
	if (isCorrect) return { mark: "✓", color: C.green, note: "  (doğru cevap)" };
	if (isStudent) return { mark: "✗", color: C.red, note: "  (senin cevabın)" };
	return { mark: " ", color: C.ink, note: "" };
}

function drawOption(
	{ doc, images, left, width, ensureSpace, image }: Sheet,
	q: QuestionReview,
	option: QuestionReview["secenekler"][number],
) {
	ensureSpace(22);
	const isCorrect = option.harf === q.dogruCevap;
	const isStudent = option.harf === q.ogrenciCevabi;
	const { mark, color, note } = optionStyle(isCorrect, isStudent);
	doc
		.font(isCorrect || isStudent ? "bold" : "regular")
		.fontSize(10.5)
		.fillColor(color)
		.text(`${mark}  ${option.harf}) ${option.metin}${note}`, left + 8, doc.y, {
			width: width - 8,
		});
	const optionImage = option.gorselUrl ? images.get(option.gorselUrl) : null;
	if (optionImage) image(optionImage, left + 26, 160, 80);
}

/** What follows a question's options: the solution, the teacher's hint and the video links. */
function drawSolution(
	{ doc, left, paragraph, link }: Sheet,
	q: QuestionReview,
	yorum: ReportComment | null,
) {
	if (!q.ogrenciCevabi) paragraph("Bu soruyu boş bıraktın.", { color: C.muted, size: 9.5 });
	if (q.cozum) {
		doc.moveDown(0.4);
		doc.font("bold").fontSize(10).fillColor(C.ink).text("Çözüm", left, doc.y);
		paragraph(q.cozum);
	}
	const tip = yorum?.soruIpuclari.find((s) => s.no === q.no)?.ipucu;
	if (tip) {
		doc.moveDown(0.4);
		doc.font("bold").fontSize(10).fillColor(C.ink).text("İpucu", left, doc.y);
		paragraph(tip);
	}
	if (q.videoCozum) {
		doc.moveDown(0.3);
		link("▶ Bu sorunun video çözümünü izle", q.videoCozum);
	}
	if (q.video) {
		doc.moveDown(0.3);
		link(`▶ Bu konunun dersi: ${q.video.baslik}`, tracked(q.video.url));
	}
}

function drawQuestion(sheet: Sheet, q: QuestionReview, yorum: ReportComment | null) {
	const { doc, images, left, width, ensureSpace, paragraph, scaledHeight, image } = sheet;
	// Keep the question header, text and image on one page.
	const questionImage = q.gorselUrl ? images.get(q.gorselUrl) : null;
	const textHeight = doc
		.font("regular")
		.fontSize(10.5)
		.heightOfString(q.soru, { width, lineGap: 3 });
	ensureSpace(
		120 + textHeight + (questionImage ? scaledHeight(questionImage, width * 0.7, 200) + 8 : 0),
	);
	const top = doc.y;
	doc
		.moveTo(left, top)
		.lineTo(left + width, top)
		.lineWidth(1)
		.strokeColor(C.line)
		.stroke();
	doc.y = top + 10;
	doc
		.font("bold")
		.fontSize(11.5)
		.fillColor(C.ink)
		.text(`Soru ${q.no}`, left, doc.y, { continued: true });
	doc
		.font("regular")
		.fillColor(q.durum === "yanlis" ? C.red : C.muted)
		.text(`  ·  ${q.konu}  ·  ${q.durum === "yanlis" ? "Yanlış" : "Boş"}`);
	doc.moveDown(0.4);
	paragraph(q.soru);
	if (questionImage) {
		image(questionImage, left, width * 0.7, 200);
	} else if (q.gorselUrl) {
		paragraph("(Sorunun görseli için denemeye bakın.)", { color: C.muted, size: 9 });
	}
	doc.moveDown(0.3);
	for (const option of q.secenekler) drawOption(sheet, q, option);
	drawSolution(sheet, q, yorum);
	doc.moveDown(1);
}

function drawQuestions(sheet: Sheet, data: ReportData, yorum: ReportComment | null) {
	if (!data.sorular.length) return;
	const { doc, ensureSpace, heading, paragraph, link } = sheet;
	// Start on a new page only when the first question wouldn't fit.
	ensureSpace(260);
	heading("Soru soru analiz");
	paragraph("Yanlış yaptığın ve boş bıraktığın sorular, doğru cevaplar ve çözümleriyle.", {
		color: C.muted,
	});
	if (data.videoCozum) {
		doc.moveDown(0.3);
		link("▶ Denemenin videolu çözümünü izle", data.videoCozum);
	}
	doc.moveDown(0.5);
	for (const q of data.sorular) drawQuestion(sheet, q, yorum);
}

/** Study plan and closing words. */
function drawClosing({ doc, ensureSpace, heading, paragraph }: Sheet, yorum: ReportComment | null) {
	if (yorum?.calismaPlani.length) {
		heading("Bir haftalık çalışma planı");
		yorum.calismaPlani.forEach((item, i) => {
			ensureSpace(30);
			paragraph(`${i + 1}. ${item}`);
			doc.moveDown(0.2);
		});
	}
	if (yorum?.kapanis) {
		doc.moveDown(0.6);
		paragraph(yorum.kapanis);
	}
}

/** No number yet, or a student's own, which is never called. */
const wantsParentNumber = ({ yakinlik }: PdfInput) => !yakinlik || yakinlik === "Ogrenci";

function offerText(input: PdfInput) {
	if (wantsParentNumber(input))
		return "Velinin numarasını ekle: Çağlar Hoca velini arayıp raporu birlikte 15 dakikada ücretsiz değerlendirsin.";
	const callNote = input.aramaIzni ? " Sizi bu numaradan arayacağız." : "";
	return `Çağlar Hoca bu raporu sizinle 15 dakikada ücretsiz değerlendirsin.${callNote}`;
}

function drawCallToAction({ doc, left, width, ensureSpace }: Sheet, input: PdfInput) {
	ensureSpace(156);
	doc.moveDown(1.2);
	const ctaY = doc.y;
	doc.roundedRect(left, ctaY, width, 138, 10).fill(C.soft);
	doc
		.font("bold")
		.fontSize(13)
		.fillColor(C.ink)
		.text("Bu raporu birlikte değerlendirelim", left + 16, ctaY + 14, { width: width - 32 });
	doc
		.font("regular")
		.fontSize(10.5)
		.fillColor(C.ink)
		.text(offerText(input), left + 16, ctaY + 36, { width: width - 32, lineGap: 2 });
	const ctaLinkY = ctaY + 84;
	if (wantsParentNumber(input)) {
		doc
			.font("bold")
			.fillColor(C.link)
			.text("→ Velinin numarasını ekle", left + 16, ctaLinkY, {
				link: `${siteUrl()}/rapor/${input.raporAnahtari}/veli`,
				underline: true,
			});
	} else if (whatsappNumber()) {
		// Same first message as the report screen's "15 dk ücretsiz görüşme" button.
		const message = raporGorusmeMesaji({ name: "Çağlar Hoca" }, input.data.deneme.baslik);
		doc
			.font("bold")
			.fillColor(C.whatsapp)
			.text("→ 15 dakikalık ücretsiz görüşme için WhatsApp'tan yazın", left + 16, ctaLinkY, {
				link: `https://wa.me/${whatsappNumber().replace(/\D/g, "")}?text=${encodeURIComponent(message)}`,
				underline: true,
			});
	}
	// The way on to tutoring: the parent picks a teacher for the weak topics themselves.
	doc
		.font("bold")
		.fillColor(C.link)
		.text("→ Eksik konular için birebir ders: öğretmenleri tanıyın", left + 16, ctaLinkY + 24, {
			link: `${siteUrl()}/ozel-ders?utm_source=rapor&utm_medium=pdf&utm_campaign=ozel-ders`,
			underline: true,
		});
	doc.y = ctaY + 150;
}

/**
 * The site's name, where the exam can be solved and the page number, written on every page once
 * the whole report is laid out: the report is what families pass on. The address is short to
 * read; the link opens this exam.
 */
function drawFooter({ doc, width }: Sheet, slug: string | null | undefined) {
	const range = doc.bufferedPageRange();
	const host = siteUrl().replace(/^https?:\/\//, "");
	const examPath = slug ? `/deneme-sinavlari/${slug}` : "/deneme-sinavlari";
	const link = `${siteUrl()}${examPath}?utm_source=rapor&utm_medium=pdf&utm_campaign=alt-satir`;
	for (let i = 0; i < range.count; i++) {
		doc.switchToPage(range.start + i);
		const bottom = doc.page.margins.bottom;
		doc.page.margins.bottom = 0;
		doc
			.font("regular")
			.fontSize(8)
			.fillColor(C.muted)
			.text(
				`KetaLearn · Denemeyi ücretsiz çözün: ${host}/deneme-sinavlari · Sayfa ${i + 1}/${range.count}`,
				MARGIN,
				doc.page.height - 35,
				{
					width,
					align: "center",
					lineBreak: false,
					link,
				},
			);
		doc.page.margins.bottom = bottom;
	}
}

export async function renderReportPdf(input: PdfInput): Promise<Buffer> {
	const { data, yorum } = input;
	const images = await loadImages(data.sorular);
	const doc = new PDFDocument({
		size: "A4",
		margins: { top: MARGIN, bottom: MARGIN + 20, left: MARGIN, right: MARGIN },
		bufferPages: true,
		info: { Title: `${data.deneme.baslik} – Deneme Raporu`, Author: "KetaLearn" },
	});
	doc.registerFont("regular", FONT);
	doc.registerFont("bold", FONT_BOLD);
	const chunks: Buffer[] = [];
	doc.on("data", (chunk: Buffer) => chunks.push(chunk));
	const done = new Promise<Buffer>((resolve) =>
		doc.on("end", () => resolve(Buffer.concat(chunks))),
	);

	// The sections are drawn top to bottom, in this order.
	const sheet = createSheet(doc, images);
	drawHeader(sheet, input);
	drawScoreBoxes(sheet, data);
	drawAssessment(sheet, input);
	drawTopicTable(sheet, data);
	drawPriorityTopics(sheet, data, yorum);
	drawQuestions(sheet, data, yorum);
	drawClosing(sheet, yorum);
	drawCallToAction(sheet, input);
	drawFooter(sheet, data.deneme.slug);

	doc.end();
	return done;
}
