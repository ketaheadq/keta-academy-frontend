"use client";

import {
	CheckCircle2,
	ChevronLeft,
	ChevronRight,
	Clock,
	FileDown,
	FileQuestion,
	FileText,
	PlayCircle,
	Users,
} from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CountUp } from "@/components/motion/count-up";
import RichTextRenderer from "@/components/shared/content/rich-text-renderer";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";
import { downloadPrintablePdf } from "@/lib/cms";
import {
	ARAMA_IZNI_METNI,
	DenemeApiError,
	type DenemeDetail,
	ILETISIM_ONAY_SURUMU,
	type Media,
	PAZARLAMA_IZNI_METNI,
	type RaporOgretmeni,
	requestReport,
	type SonucOzeti,
	submitDeneme,
	type Yakinlik,
} from "@/lib/deneme";
import { getSessionId, getTrafficSource, trackDeneme } from "@/lib/deneme-tracking";
import { DURATION, EASE_OUT, QUESTION_DURATION, slideQuestion } from "@/lib/motion";
import { authHref } from "@/lib/redirect";
import { saveReport } from "@/lib/saved-reports";
import { cn } from "@/lib/utils";
import { useJWT } from "@/stores/auth-store";
import { Cevaplarin } from "./cevaplarin";
import { HataBildir } from "./hata-bildir";
import {
	KALEM_GECISI,
	KalemYeri,
	KaralamaAraclari,
	KaralamaDugmesi,
	KaralamaKatmani,
	useKaralama,
} from "./karalama";
import { RaporHazir } from "./rapor-hazir";
import { SavedReportNotice } from "./saved-reports";

type Stage = "intro" | "running" | "result";
type Saved = { startedAt: number; answers: Record<number, string | null>; current: number };

const storageKey = (slug: string) => `keta-deneme:${slug}`;
/** The finished sitting's result, so a refresh does not lose it (and the report request with it). */
const resultKey = (slug: string) => `keta-deneme-sonuc:${slug}`;

/** What sessionStorage holds, checked: a stale or damaged value must not break the page. */
function readSaved(raw: string, total: number): Saved | null {
	try {
		const value = JSON.parse(raw) as Partial<Saved> | null;
		if (!value || typeof value.startedAt !== "number" || !Number.isFinite(value.startedAt))
			return null;
		if (!value.answers || typeof value.answers !== "object" || Array.isArray(value.answers))
			return null;
		const answers: Saved["answers"] = {};
		for (const [key, letter] of Object.entries(value.answers)) {
			const index = Number(key);
			// Answers to questions the exam no longer has are dropped.
			if (!Number.isInteger(index) || index < 0 || index >= total) continue;
			answers[index] = typeof letter === "string" ? letter : null;
		}
		const current = Number.isInteger(value.current) ? (value.current as number) : 0;
		return {
			startedAt: value.startedAt,
			answers,
			current: Math.min(total - 1, Math.max(0, current)),
		};
	} catch {
		return null;
	}
}

function readResult(raw: string): SonucOzeti | null {
	try {
		const value = JSON.parse(raw) as Partial<SonucOzeti> | null;
		const sound = value && typeof value.sonucAnahtari === "string" && typeof value.net === "number";
		return sound ? (value as SonucOzeti) : null;
	} catch {
		return null;
	}
}

/** Uploaded images: Cloudinary URLs are absolute, local ones ("/uploads/…") are served by this site. */
function mediaUrl(media: Media) {
	return media?.url ?? null;
}

function MediaImage({ media, className }: Readonly<{ media: Media; className?: string }>) {
	const src = mediaUrl(media);
	if (!src || !media) return null;
	return (
		<Image
			src={src}
			alt={media.alt}
			width={media.width ?? 800}
			height={media.height ?? 450}
			className={cn("h-auto max-w-full rounded-lg", className)}
			unoptimized
		/>
	);
}

const formatTime = (seconds: number) =>
	`${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

/** Columns of the question numbers in the side panel on wide screens. */
const sutunSayisi = (total: number) => (total > 20 ? 5 : 4);

/** Height of the side panel without the minimum that stretches it; read without moving it. */
function dogalBoy(panel: HTMLElement) {
	panel.style.transition = "none";
	panel.style.minHeight = "0";
	const boy = panel.offsetHeight;
	panel.style.minHeight = "";
	// Reading the height applies the old minimum again before transitions come back.
	panel.getBoundingClientRect();
	panel.style.transition = "";
	return boy;
}

/**
 * Reports the height a question needs: at once when it appears, and only after it has stopped
 * moving when it grows or shrinks in place, so the side panel starts once the question is done.
 */
function olcKart(govde: HTMLDivElement | null, bildir: (boy: number, yerinde: boolean) => void) {
	const kart = govde?.parentElement;
	const dugmeler = govde?.nextElementSibling;
	if (!govde || !kart || !(dugmeler instanceof HTMLElement)) return;
	const boy = () => kart.offsetHeight - (dugmeler.offsetTop - govde.offsetTop - govde.offsetHeight);
	let ilk = true;
	let bekleyen: ReturnType<typeof setTimeout> | undefined;
	const observer = new ResizeObserver(() => {
		clearTimeout(bekleyen);
		if (ilk) bildir(boy(), false);
		else bekleyen = setTimeout(() => bildir(boy(), true), 80);
		ilk = false;
	});
	observer.observe(govde);
	observer.observe(kart);
	return () => {
		clearTimeout(bekleyen);
		observer.disconnect();
	};
}

export function DenemeRunner({
	deneme,
	raporOgretmeni = null,
}: Readonly<{ deneme: DenemeDetail; raporOgretmeni?: RaporOgretmeni | null }>) {
	const [stage, setStage] = useState<Stage>("intro");
	const [saved, setSaved] = useState<Saved | null>(null);
	/** +1 forwards, -1 backwards — so the card slides the way the student is moving. */
	const [dir, setDir] = useState(1);
	const [now, setNow] = useState(() => Date.now());
	const [result, setResult] = useState<SonucOzeti | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const submittedRef = useRef(false);
	/** The option just picked: only that one is circled in motion, not an old answer revisited. */
	const [yeniSecim, setYeniSecim] = useState<string | null>(null);
	/**
	 * Height the question needs, which the side panel follows on wide screens. The card itself
	 * fills the row, so the empty stretch above its buttons is left out of the measurement.
	 */
	const [kartBoyu, setKartBoyu] = useState(0);
	/** The question changed size in place (the pen opened or closed), so the panel follows slowly. */
	const [yerinde, setYerinde] = useState(false);
	const panelRef = useRef<HTMLElement>(null);
	/** Never less than the panel's own height: part of its move would be below that, unseen. */
	const panelBoyu = useRef(0);
	/** True on the first question of an exam just started: the pen button shows what it does, once. */
	const [yeniBasladi, setYeniBasladi] = useState(false);
	const soruRef = useCallback((govde: HTMLDivElement | null) => {
		return olcKart(govde, (boy, buyudu) => {
			if (panelRef.current) panelBoyu.current ||= dogalBoy(panelRef.current);
			setYerinde(buyudu);
			setKartBoyu(Math.max(boy, panelBoyu.current));
		});
	}, []);
	const karalama = useKaralama(deneme.slug);
	const { sifirla: karalamayiSil } = karalama;
	// Signed-in members get the result saved to their account.
	const jwt = useJWT();
	const total = deneme.sorular.length;
	const limitSeconds = deneme.sureDakika * 60;

	useEffect(() => {
		trackDeneme("deneme_sayfasi_goruntuleme", deneme.baslik);
		getTrafficSource(); // remember where the visitor came from
		// After a refresh: back to the result of a finished sitting, or into one in progress.
		const finished = sessionStorage.getItem(resultKey(deneme.slug));
		const restored = finished ? readResult(finished) : null;
		if (restored) {
			setResult(restored);
			setStage("result");
			return;
		}
		if (finished) sessionStorage.removeItem(resultKey(deneme.slug));
		const stored = sessionStorage.getItem(storageKey(deneme.slug));
		if (!stored) return;
		const resumed = total > 0 ? readSaved(stored, total) : null;
		if (resumed) {
			setSaved(resumed);
			setStage("running");
		} else sessionStorage.removeItem(storageKey(deneme.slug));
	}, [deneme.slug, deneme.baslik, total]);

	useEffect(() => {
		if (saved) sessionStorage.setItem(storageKey(deneme.slug), JSON.stringify(saved));
	}, [saved, deneme.slug]);

	const remaining = saved
		? Math.max(0, limitSeconds - Math.floor((now - saved.startedAt) / 1000))
		: limitSeconds;

	const finish = useCallback(async () => {
		if (!saved || submittedRef.current) return;
		submittedRef.current = true;
		setSubmitting(true);
		setSubmitError(null);
		const source = getTrafficSource();
		try {
			const response = await submitDeneme(
				deneme.slug,
				{
					cevaplar: saved.answers,
					oturumId: getSessionId(),
					sureSaniye: Math.min(limitSeconds, Math.floor((Date.now() - saved.startedAt) / 1000)),
					kaynak: source.kaynak,
					utm: source.utm,
				},
				jwt,
			);
			trackDeneme("deneme_bitir", deneme.baslik, { net: response.net });
			sessionStorage.removeItem(storageKey(deneme.slug));
			karalamayiSil();
			sessionStorage.setItem(resultKey(deneme.slug), JSON.stringify(response));
			setResult(response);
			setStage("result");
			// JS `behavior` overrides the CSS reduced-motion guard, so it is decided here.
			const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
			window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
		} catch (error) {
			submittedRef.current = false;
			setSubmitError(
				error instanceof DenemeApiError ? error.message : "Bağlantı sorunu, lütfen tekrar deneyin.",
			);
		} finally {
			setSubmitting(false);
		}
	}, [saved, deneme.slug, deneme.baslik, limitSeconds, jwt, karalamayiSil]);

	useEffect(() => {
		if (stage !== "running") return;
		const timer = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(timer);
	}, [stage]);

	useEffect(() => {
		if (stage === "running" && saved && remaining === 0) void finish();
	}, [stage, saved, remaining, finish]);

	// An exam with no questions or no time cannot be sat (it would crash or submit blank at once).
	const startable = total > 0 && limitSeconds > 0;

	const start = () => {
		if (!startable) return;
		trackDeneme("deneme_baslat", deneme.baslik);
		karalamayiSil();
		setSaved({ startedAt: Date.now(), answers: {}, current: 0 });
		setNow(Date.now());
		setYeniBasladi(true);
		setStage("running");
	};

	const restart = () => {
		sessionStorage.removeItem(resultKey(deneme.slug));
		submittedRef.current = false;
		setResult(null);
		setSaved(null);
		setStage("intro");
	};

	if (stage === "intro") return <Intro deneme={deneme} onStart={start} startable={startable} />;
	if (stage === "result" && result)
		return (
			<Result deneme={deneme} result={result} raporOgretmeni={raporOgretmeni} onRestart={restart} />
		);
	if (!saved || !startable) return null;

	const question = deneme.sorular[saved.current];
	const karalamali = karalama.acik || Boolean(karalama.cizimler[saved.current]?.length);
	const sutun = sutunSayisi(total);
	const answered = Object.values(saved.answers).filter(Boolean).length;
	const choose = (letter: string) => {
		setYeniSecim(letter);
		setSaved({
			...saved,
			answers: {
				...saved.answers,
				[saved.current]: saved.answers[saved.current] === letter ? null : letter,
			},
		});
	};
	const go = (index: number) => {
		const next = Math.min(total - 1, Math.max(0, index));
		setDir(next >= saved.current ? 1 : -1);
		setYeniSecim(null);
		setYeniBasladi(false);
		setSaved({ ...saved, current: next });
	};
	/** "Sonraki": the next blank question, else the first blank one before it, else simply the next. */
	const goNext = () => {
		const blank = deneme.sorular
			.map((_, index) => index)
			.filter((index) => index !== saved.current && !saved.answers[index]);
		go(blank.find((index) => index > saved.current) ?? blank[0] ?? saved.current + 1);
	};

	const timer = (
		<div
			role="timer"
			aria-label="Kalan süre"
			className={cn(
				"flex items-center gap-1 rounded-full px-3 py-1 font-mono text-sm font-semibold transition-colors duration-300",
				remaining <= 60
					? "bg-destructive/10 text-destructive animate-pulse"
					: "bg-primary/10 text-primary",
			)}
		>
			<Clock className="h-4 w-4" aria-hidden="true" />
			{formatTime(remaining)}
		</div>
	);
	// Short answers sit two by two, so a question fits the screen; long ones keep the full row.
	const longest = Math.max(...question.secenekler.map((s) => s.metin.length));
	const withImages = question.secenekler.some((s) => s.gorsel);
	let columns = "";
	if (withImages || longest <= 14) columns = "grid-cols-2";
	else if (longest <= 45) columns = "sm:grid-cols-2";

	return (
		<m.div
			className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-4 lg:space-y-0"
			initial={{ opacity: 0, y: 12 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: DURATION.slow, ease: EASE_OUT }}
		>
			{/* Sticky timer bar; on wide screens the side panel shows the time instead. */}
			<div className="bg-card/95 sticky top-[92px] z-30 -mx-4 flex items-center justify-between gap-3 border-y px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border lg:hidden">
				<div className="text-sm">
					<span className="text-foreground font-semibold">
						Soru {saved.current + 1}/{total}
					</span>
					<span className="text-muted-foreground ml-2">{answered} cevaplandı</span>
				</div>
				{timer}
			</div>

			<div className="lg:flex lg:flex-col lg:self-stretch">
				<AnimatePresence mode="wait" initial={false}>
					<m.section
						key={saved.current}
						aria-labelledby="soru-baslik"
						variants={slideQuestion(dir)}
						initial="initial"
						animate="animate"
						exit="exit"
						className="bg-card relative rounded-2xl border p-4 shadow-sm sm:p-6 lg:flex lg:flex-1 lg:flex-col"
					>
						<div ref={soruRef}>
							<div className="mb-3 flex items-center justify-between gap-3">
								<h2 id="soru-baslik" className="text-muted-foreground text-sm font-semibold">
									{question.no}. soru
								</h2>
								<KaralamaDugmesi karalama={karalama} vurgula={yeniBasladi} />
							</div>
							<div className="text-foreground text-lg">
								<RichTextRenderer content={question.metin} />
							</div>
							<MediaImage media={question.gorsel} className="mt-3" />

							<KalemYeri acik={karalamali} />

							<fieldset className={cn("mt-5 grid gap-2", columns)}>
								<legend className="sr-only">Cevabınız</legend>
								{question.secenekler.map((secenek) => {
									const selected = saved.answers[saved.current] === secenek.harf;
									return (
										<button
											key={secenek.harf}
											type="button"
											data-sik={secenek.harf}
											aria-pressed={selected}
											onClick={() => choose(secenek.harf)}
											className={cn(
												"flex w-full items-start gap-3 rounded-xl border-2 p-3 text-left transition-colors",
												selected
													? "border-primary bg-accent/25"
													: "border-border hover:bg-secondary",
											)}
										>
											<span
												className={cn(
													"relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold",
													selected
														? "bg-primary text-primary-foreground"
														: "bg-secondary text-foreground",
												)}
											>
												{secenek.harf}
												{selected && <KalemHalkasi cizilsin={yeniSecim === secenek.harf} />}
											</span>
											<span className="min-w-0 pt-0.5">
												{secenek.metin}
												<MediaImage
													media={secenek.gorsel}
													className={cn(
														"max-h-28 w-auto max-w-[min(100%,14rem)] object-contain sm:max-h-32",
														secenek.metin && "mt-2",
													)}
												/>
											</span>
										</button>
									);
								})}
							</fieldset>
							<p className="text-muted-foreground mt-2 text-xs">
								{karalama.acik && "Daire içine aldığın şık seçilir. "}
								Seçili şıkka tekrar dokunursan soru boş kalır.
							</p>
						</div>

						<div className="relative z-20 mt-auto flex items-center justify-between gap-2 pt-6">
							<Button
								variant="outline"
								onClick={() => go(saved.current - 1)}
								disabled={saved.current === 0}
								className="transition-transform active:scale-[0.97]"
							>
								<ChevronLeft className="h-4 w-4" /> Önceki
							</Button>
							{saved.current < total - 1 ? (
								<Button onClick={goNext} className="transition-transform active:scale-[0.97]">
									Sonraki <ChevronRight className="h-4 w-4" />
								</Button>
							) : (
								<Button
									onClick={finish}
									disabled={submitting}
									className="transition-transform active:scale-[0.97]"
								>
									{submitting ? "Gönderiliyor..." : "Sınavı bitir"}
								</Button>
							)}
						</div>
						<KaralamaKatmani karalama={karalama} soru={saved.current} />
						<KaralamaAraclari karalama={karalama} soru={saved.current} />
					</m.section>
				</AnimatePresence>
			</div>

			{/* Side panel: time, question numbers, finish. Under the question on phones. On wide
			    screens it is as tall as the question, up to what fits on the screen. Extra height makes
			    the numbers a little taller, goes between the four parts, and keeps the first and last
			    a little in from the edges. */}
			<aside
				ref={panelRef}
				style={
					{
						"--kart": `${kartBoyu}px`,
						"--sure": `${QUESTION_DURATION}s`,
						"--egri": `cubic-bezier(${EASE_OUT.join(",")})`,
					} as React.CSSProperties
				}
				className={cn(
					"bg-card rounded-2xl border p-4 shadow-sm lg:sticky lg:top-[92px] lg:flex lg:min-h-[min(var(--kart),calc(100svh-108px))] lg:flex-col lg:p-5 lg:transition-[min-height] lg:before:grow-[0.6] lg:after:grow-[0.6]",
					yerinde ? KALEM_GECISI : "duration-(--sure) ease-(--egri)",
				)}
			>
				<div className="mb-4 hidden grow items-start justify-between gap-2 lg:flex">
					{timer}
					<span className="text-muted-foreground pt-1 text-sm">
						{answered}/{total} cevaplandı
					</span>
				</div>
				<nav
					aria-label="Sorular"
					style={{ "--satir": Math.ceil(total / sutun), "--sutun": sutun } as React.CSSProperties}
					className="flex flex-wrap gap-2 lg:grid lg:max-h-[calc(var(--satir)*3.75rem-0.5rem)] lg:grow-[3] lg:auto-rows-[minmax(2.75rem,1fr)] lg:grid-cols-[repeat(var(--sutun),minmax(0,1fr))]"
				>
					{deneme.sorular.map((soru, index) => (
						<button
							key={soru.no}
							type="button"
							onClick={() => go(index)}
							aria-current={index === saved.current ? "step" : undefined}
							style={{ "--sira": index } as React.CSSProperties}
							aria-label={`${soru.no}. soru${saved.answers[index] ? ", cevaplandı" : ""}`}
							className={cn(
								"h-9 w-9 rounded-lg border text-sm font-medium transition-[translate,scale,box-shadow,color,background-color,border-color] duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 lg:h-full lg:w-full lg:rounded-xl lg:text-base",
								index === saved.current && "ring-primary scale-105 ring-2",
								answered === total && "number-wave",
								saved.answers[index]
									? "border-primary bg-primary text-primary-foreground"
									: "bg-card",
							)}
						>
							{soru.no}
						</button>
					))}
				</nav>
				<div className="mt-4 flex flex-wrap items-center justify-between gap-3 lg:grow-[2] lg:content-center">
					<p className="text-muted-foreground text-sm">
						{total - answered > 0 ? `${total - answered} soru boş.` : "Bütün sorular cevaplandı."}
					</p>
					<Button variant="secondary" onClick={finish} disabled={submitting} className="lg:w-full">
						{submitting ? "Gönderiliyor..." : "Sınavı bitir"}
					</Button>
				</div>
				{submitError && (
					<m.p
						role="alert"
						initial={{ opacity: 0, y: -6 }}
						animate={{ opacity: 1, y: 0 }}
						className="text-destructive mt-3 text-sm"
					>
						{submitError}
					</m.p>
				)}
				<HataBildir
					key={question.no}
					deneme={deneme}
					soruNo={question.no}
					className="mt-3 border-t pt-2"
				/>
			</aside>
		</m.div>
	);
}

function Intro({
	deneme,
	onStart,
	startable,
}: Readonly<{ deneme: DenemeDetail; onStart: () => void; startable: boolean }>) {
	const jwt = useJWT();
	const startLabel = jwt ? "Hemen başla" : "Kayıt gerekmez, hemen başla";
	return (
		<>
			<SavedReportNotice denemeSlug={deneme.slug} />
			<m.div
				className="grid gap-6 lg:grid-cols-3"
				initial={{ opacity: 0, y: 12 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: DURATION.slow, ease: EASE_OUT }}
			>
				<section className="bg-card rounded-2xl border p-5 shadow-sm sm:p-6 lg:col-span-2">
					<m.div
						className="grid grid-cols-2 gap-3 sm:grid-cols-3"
						initial="hidden"
						animate="shown"
						variants={{ shown: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } } }}
					>
						<Stat icon={FileQuestion} value={`${deneme.soruSayisi}`} label="soru" />
						<Stat icon={Clock} value={`${deneme.sureDakika} dk`} label="süre" />
						{deneme.cozenSayisi !== null && (
							<Stat
								icon={Users}
								value={deneme.cozenSayisi.toLocaleString("tr-TR")}
								label="öğrenci çözdü"
							/>
						)}
					</m.div>
					{deneme.konular.length > 0 && (
						<div className="mt-5">
							<h2 className="text-foreground mb-2 font-semibold">Kapsadığı konular</h2>
							<ul className="flex flex-wrap gap-2">
								{deneme.konular.map((k) => (
									<li
										key={k.slug}
										className="bg-primary/10 text-primary rounded-full px-3 py-1 text-sm"
									>
										{k.ad}
									</li>
								))}
							</ul>
						</div>
					)}
					<div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
						<Button
							size="lg"
							onClick={onStart}
							disabled={!startable}
							className="w-full transition-transform hover:scale-[1.01] active:scale-[0.98] sm:w-auto"
						>
							{startable ? startLabel : "Sorular hazırlanıyor"}
						</Button>
						<PdfDownloadButton deneme={deneme} />
					</div>
					<p className="text-muted-foreground mt-2 text-sm">
						{startable
							? "Süre başla dediğinde başlar. Bitirince netin hemen görünür."
							: "Bu denemenin soruları henüz eklenmedi. Kısa süre sonra yeniden bak."}
					</p>
					{startable && (
						<p className="text-foreground mt-3 flex items-start gap-2 text-sm font-medium">
							<WhatsAppIcon className="text-primary mt-0.5 size-4 shrink-0" />
							Öğrenci raporunu veliye WhatsApp'tan gönderebilir.
						</p>
					)}
				</section>
				<SampleReport />
			</m.div>
		</>
	);
}

/**
 * Printable copy of the exam (questions only, no answer key), for members: signed-out
 * visitors are sent to sign in first, so the file is always taken from the site.
 */
function PdfDownloadButton({ deneme }: Readonly<{ deneme: DenemeDetail }>) {
	const jwt = useJWT();
	const router = useRouter();
	const pathname = usePathname();
	const [state, setState] = useState<"idle" | "loading" | "error">("idle");

	const download = async () => {
		if (!jwt) {
			router.push(authHref("/giris", pathname));
			return;
		}
		setState("loading");
		try {
			await downloadPrintablePdf(
				`denemeler/${encodeURIComponent(deneme.slug)}/pdf`,
				`ketalearn-${deneme.slug}.pdf`,
				jwt,
			);
			trackDeneme("pdf_indir", deneme.baslik);
			setState("idle");
		} catch (error) {
			console.error("Deneme PDF could not be downloaded", error);
			setState("error");
			setTimeout(() => setState("idle"), 3000);
		}
	};

	let label = jwt ? "PDF olarak indir" : "Giriş yap, PDF indir";
	if (state === "loading") label = "PDF hazırlanıyor...";
	else if (state === "error") label = "PDF indirilemedi";

	return (
		<Button
			size="lg"
			variant="outline"
			onClick={download}
			disabled={state === "loading"}
			className="w-full sm:w-auto"
			title="Soruları yazdırmak için PDF olarak indir (cevap anahtarı yok)"
		>
			<FileDown className="h-4 w-4" />
			{label}
		</Button>
	);
}

function Stat({
	icon: Icon,
	value,
	label,
}: Readonly<{ icon: typeof Clock; value: string; label: string }>) {
	return (
		<m.div
			variants={{
				hidden: { opacity: 0, y: 10 },
				shown: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE_OUT } },
			}}
			className="bg-secondary/70 rounded-xl border p-4 text-left sm:text-center"
		>
			<Icon className="text-primary mx-auto mb-1 h-4 w-4" aria-hidden="true" />
			<div className="text-foreground text-lg font-bold">{value}</div>
			<div className="text-muted-foreground text-xs">{label}</div>
		</m.div>
	);
}

const ANALIZ_MADDELERI = [
	"Yanlış ve boş bıraktığın her soru: çözüm ve ipucu",
	"Konu konu başarı oranın",
	"Eksik konuların için izlemen gereken dersler",
	"Yapay zekâ ile hazırlanan konu yorumları ve bir haftalık çalışma planı",
];

/** First two pages of the sample PDF report; links to the whole sample. */
function SampleReport({ onOpen }: Readonly<{ onOpen?: () => void }>) {
	return (
		<aside
			aria-labelledby="ornek-rapor-baslik"
			className="bg-card rounded-2xl border p-5 shadow-sm"
		>
			<div className="mb-3 flex items-baseline justify-between gap-2">
				<h2 id="ornek-rapor-baslik" className="text-foreground font-semibold">
					Örnek analiz raporu
				</h2>
				<a
					href="/ornek-deneme-raporu.pdf"
					target="_blank"
					rel="noopener"
					onClick={onOpen}
					className="text-primary flex items-center gap-1 text-sm underline"
				>
					<FileText className="h-4 w-4" aria-hidden="true" />
					Örneğin tamamı (PDF)
				</a>
			</div>
			<a
				href="/ornek-deneme-raporu.pdf"
				target="_blank"
				rel="noopener"
				onClick={onOpen}
				aria-label="Örnek raporu PDF olarak aç"
				className="grid grid-cols-2 gap-3"
			>
				{[1, 2].map((page) => (
					<Image
						key={page}
						src={`/images/ornek-deneme-raporu-${page}.jpg`}
						alt=""
						width={744}
						height={1052}
						sizes="(min-width: 1024px) 12rem, 45vw"
						className="h-auto w-full rounded-md border shadow-sm transition hover:shadow-md"
					/>
				))}
			</a>
			<p className="text-muted-foreground mt-3 text-xs">
				Örnektir: senin raporun kendi cevaplarınla hazırlanır.
			</p>
		</aside>
	);
}

function Result({
	deneme,
	result,
	raporOgretmeni,
	onRestart,
}: Readonly<{
	deneme: DenemeDetail;
	result: SonucOzeti;
	raporOgretmeni: RaporOgretmeni | null;
	onRestart: () => void;
}>) {
	const [choice, setChoice] = useState<"ask" | "yes" | "no">("ask");
	const formRef = useRef<HTMLDivElement>(null);
	const hasMistakes = result.yanlis + result.bos > 0;

	useEffect(() => {
		if (choice !== "yes") return;
		const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		formRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
	}, [choice]);

	const answer = (value: "yes" | "no") => {
		setChoice(value);
		trackDeneme("analiz_sorusu", deneme.baslik, { cevap: value === "yes" ? "evet" : "hayir" });
	};

	return (
		<m.div
			className="space-y-6"
			initial={{ opacity: 0, y: 12 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: DURATION.slow, ease: EASE_OUT }}
		>
			<section
				aria-labelledby="sonuc-baslik"
				className="bg-card rounded-2xl border p-5 shadow-sm sm:p-6"
			>
				<h2 id="sonuc-baslik" className="text-foreground text-2xl font-bold">
					Sonucun
				</h2>
				<m.div
					className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4"
					initial="hidden"
					animate="shown"
					variants={{ shown: { transition: { staggerChildren: 0.08, delayChildren: 0.15 } } }}
				>
					<NetKarti
						net={result.net}
						oran={result.soruSayisi > 0 ? Math.max(0, result.net / result.soruSayisi) : 0}
					/>
					<SayiKarti tur="dogru" value={result.dogru} total={result.soruSayisi} />
					<SayiKarti tur="yanlis" value={result.yanlis} total={result.soruSayisi} />
					<SayiKarti tur="bos" value={result.bos} total={result.soruSayisi} />
				</m.div>
			</section>

			{result.cevaplar && <Cevaplarin deneme={deneme} cevaplar={result.cevaplar} />}

			<VideoSolutions deneme={deneme} result={result} />

			<div className="grid gap-6 lg:grid-cols-2">
				<div className="space-y-6">
					<section
						aria-labelledby="analiz-baslik"
						className="border-electric/30 bg-electric/5 rounded-2xl border p-5 sm:p-6"
					>
						<h2 id="analiz-baslik" className="text-foreground text-xl font-bold">
							{hasMistakes
								? "Çözümlerin ve analizin raporunda"
								: "Geniş analiz raporunu ister misin?"}
						</h2>
						<p className="text-muted-foreground mt-1 text-sm">
							{hasMistakes &&
								"Yanlış ve boş bıraktığın soruların çözümlerini bu raporda bulursun. "}
							Ücretsizdir; ad ve telefon numarası yazınca raporunu PDF olarak hemen burada
							hazırlıyoruz.
						</p>
						<m.ul
							className="text-foreground mt-3 space-y-1.5 text-sm"
							initial="hidden"
							animate="shown"
							variants={{ shown: { transition: { staggerChildren: 0.06, delayChildren: 0.3 } } }}
						>
							{ANALIZ_MADDELERI.map((item) => (
								<m.li
									key={item}
									variants={{
										hidden: { opacity: 0, x: -8 },
										shown: { opacity: 1, x: 0, transition: { duration: 0.3, ease: EASE_OUT } },
									}}
									className="flex gap-2"
								>
									<CheckCircle2
										className="text-primary mt-0.5 h-4 w-4 shrink-0"
										aria-hidden="true"
									/>
									{item}
								</m.li>
							))}
						</m.ul>
						<AnimatePresence mode="wait" initial={false}>
							{choice === "ask" && (
								<m.div
									key="ask"
									className="mt-5 flex flex-wrap justify-center gap-3"
									initial={{ opacity: 0, y: 8 }}
									animate={{ opacity: 1, y: 0 }}
									exit={{ opacity: 0, transition: { duration: 0.12 } }}
								>
									<Button size="lg" onClick={() => answer("yes")}>
										Evet, raporu istiyorum
									</Button>
									<Button size="lg" variant="outline" onClick={() => answer("no")}>
										Hayır, teşekkürler
									</Button>
								</m.div>
							)}
							{choice === "no" && (
								<m.div
									key="no"
									className="mt-5 flex justify-center"
									initial={{ opacity: 0, y: 8 }}
									animate={{ opacity: 1, y: 0 }}
									exit={{ opacity: 0, transition: { duration: 0.12 } }}
								>
									<Button asChild>
										<Link href="/kurslar">Derslere göz at</Link>
									</Button>
								</m.div>
							)}
						</AnimatePresence>
					</section>
					{choice === "yes" && (
						<m.div
							ref={formRef}
							initial={{ opacity: 0, y: 14 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: DURATION.slow, ease: EASE_OUT }}
							className="scroll-mt-24"
						>
							<ReportRequestForm deneme={deneme} result={result} raporOgretmeni={raporOgretmeni} />
						</m.div>
					)}
					<div className="text-center">
						<Button
							size="lg"
							onClick={onRestart}
							className="bg-accent text-accent-foreground hover:bg-accent/90 shadow-[0_12px_30px_-14px_rgb(245_165_36/0.8)]"
						>
							Denemeyi yeniden çöz
						</Button>
						<HataBildir deneme={deneme} className="mt-4" />
					</div>
				</div>
				<SampleReport onOpen={() => trackDeneme("ornek_rapor_tiklama", deneme.baslik)} />
			</div>
		</m.div>
	);
}

/** Links to the teacher's video solutions, when the exam has any. */
function VideoSolutions({
	deneme,
	result,
}: Readonly<{ deneme: DenemeDetail; result: SonucOzeti }>) {
	const videos = result.videoCozumler;
	if (!videos || (!videos.deneme && !videos.sorular.length)) return null;
	const open = (soru: number | "tumu") => trackDeneme("video_cozum", deneme.baslik, { soru });
	return (
		<section aria-labelledby="video-cozum-baslik" className="bg-card rounded-2xl border p-5 sm:p-6">
			<h2 id="video-cozum-baslik" className="text-foreground text-xl font-bold">
				Video çözümler
			</h2>
			<p className="text-muted-foreground mt-1 text-sm">
				{videos.deneme
					? "Soruların çözümünü videodan adım adım izle."
					: "İzlemek istediğin soruyu seç."}
			</p>
			<div className="mt-4 flex flex-wrap gap-2">
				{videos.deneme && (
					<Button asChild size="lg">
						<a
							href={videos.deneme}
							target="_blank"
							rel="noopener noreferrer"
							onClick={() => open("tumu")}
						>
							<PlayCircle aria-hidden="true" /> Videolu çözümü izle
						</a>
					</Button>
				)}
				{videos.sorular.map((video) => (
					<Button key={video.no} asChild variant="outline">
						<a
							href={video.url}
							target="_blank"
							rel="noopener noreferrer"
							onClick={() => open(video.no)}
						>
							<PlayCircle aria-hidden="true" /> Soru {video.no}
						</a>
					</Button>
				))}
			</div>
		</section>
	);
}

/** Pen circle around the picked option's letter, as on a paper exam. */
function KalemHalkasi({ cizilsin }: Readonly<{ cizilsin: boolean }>) {
	return (
		<svg
			viewBox="0 0 40 40"
			aria-hidden="true"
			className="pointer-events-none absolute -inset-1.5 size-10"
		>
			<path
				d="M23 3 C11 1 2 9 3 21 C4 32 13 38 22 37 C32 36 39 28 37 18 C36 9 28 2 17 4"
				pathLength={1}
				fill="none"
				stroke="#fbbf24"
				strokeWidth="2.5"
				strokeLinecap="round"
				className={cn(cizilsin && "pen-draw")}
				style={{ "--pen-time": "0.4s" } as React.CSSProperties}
			/>
		</svg>
	);
}

const STAT_CLASS =
	"relative flex flex-col items-center justify-center overflow-hidden rounded-xl p-4 text-center";
const STAT_VARIANTS = {
	hidden: { opacity: 0, y: 12, scale: 0.96 },
	shown: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.35, ease: EASE_OUT } },
};

/** The net, inside a ring filled as far as its share of the questions (`oran`, 0-1). */
function NetKarti({ net, oran }: Readonly<{ net: number; oran: number }>) {
	return (
		<m.div variants={STAT_VARIANTS} className={cn(STAT_CLASS, "bg-accent text-ink")}>
			<span
				aria-hidden="true"
				className="shine absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-white/60 to-transparent"
			/>
			<div className="relative mb-1 grid size-24 place-items-center text-2xl font-bold">
				<svg viewBox="0 0 96 96" aria-hidden="true" className="absolute inset-0 -rotate-90">
					<circle cx="48" cy="48" r="43" fill="none" strokeWidth="6" className="stroke-ink/15" />
					{oran > 0 && (
						<circle
							cx="48"
							cy="48"
							r="43"
							fill="none"
							strokeWidth="6"
							strokeLinecap="round"
							pathLength={1}
							strokeDasharray={1}
							strokeDashoffset={1 - oran}
							className="stroke-primary ring-fill"
						/>
					)}
				</svg>
				<span className="relative">
					<CountUp value={net} />
				</span>
			</div>
			<div className="text-ink/65 text-sm">Net</div>
		</m.div>
	);
}

/** Colour, pen mark and start time of each count: they play one after another. */
const SAYI_KARTLARI = {
	dogru: {
		label: "Doğru",
		className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
		cizgi: "M8 21 L17 30 L33 11",
		delay: 0.4,
	},
	yanlis: {
		label: "Yanlış",
		className: "bg-destructive/10 text-destructive",
		cizgi: "M11 11 L30 30 M30 10 L10 31",
		delay: 0.8,
	},
	bos: {
		label: "Boş",
		className: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
		cizgi: "M9 21 C16 18 24 23 32 20",
		delay: 1.2,
	},
} as const;

/** How many were right, wrong or blank; the card's colour rises as high as their share. */
function SayiKarti({
	tur,
	value,
	total,
}: Readonly<{ tur: keyof typeof SAYI_KARTLARI; value: number; total: number }>) {
	const kart = SAYI_KARTLARI[tur];
	return (
		<m.div
			variants={STAT_VARIANTS}
			className={cn(STAT_CLASS, kart.className)}
			style={{ "--pen-delay": `${kart.delay}s`, "--pen-time": "0.45s" } as React.CSSProperties}
		>
			<span
				aria-hidden="true"
				className="level-rise absolute inset-x-0 bottom-0 origin-bottom bg-current opacity-15"
				style={{ height: `${total > 0 ? (value / total) * 100 : 0}%` }}
			/>
			<svg
				viewBox="0 0 41 41"
				aria-hidden="true"
				fill="none"
				stroke="currentColor"
				strokeWidth="5"
				strokeLinecap="round"
				strokeLinejoin="round"
				className="relative mb-1 size-8"
			>
				<path d={kart.cizgi} pathLength={1} className="pen-draw" />
			</svg>
			<div className="relative text-3xl font-bold">
				<CountUp value={value} />
			</div>
			<div className="relative text-sm font-medium">{kart.label}</div>
		</m.div>
	);
}

const YAKINLIK: { value: Yakinlik; label: string }[] = [
	{ value: "Veli", label: "Veli" },
	{ value: "Ogrenci", label: "Öğrenci" },
	{ value: "Diger", label: "Diğer" },
];

function ReportRequestForm({
	deneme,
	result,
	raporOgretmeni,
}: Readonly<{ deneme: DenemeDetail; result: SonucOzeti; raporOgretmeni: RaporOgretmeni | null }>) {
	const [adSoyad, setAdSoyad] = useState("");
	const [telefon, setTelefon] = useState("");
	const [yakinlik, setYakinlik] = useState<Yakinlik | "">("");
	const [raporIzni, setRaporIzni] = useState(false);
	const [aramaIzni, setAramaIzni] = useState(false);
	const [pazarlamaIzni, setPazarlamaIzni] = useState(false);
	const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
	const [error, setError] = useState<string | null>(null);
	const [raporKey, setRaporKey] = useState<string | null>(null);
	const jwt = useJWT();

	const submit = async (event: React.SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!yakinlik) {
			setError("Numaranın kime ait olduğunu seçin.");
			setStatus("error");
			return;
		}
		setStatus("sending");
		setError(null);
		try {
			const response = await requestReport(
				result.sonucAnahtari,
				{
					adSoyad,
					telefon,
					yakinlik,
					raporIzni,
					aramaIzni,
					pazarlamaIzni,
					onaySurumu: ILETISIM_ONAY_SURUMU,
					kaynak: getTrafficSource().kaynak,
				},
				jwt,
			);
			trackDeneme("rapor_talebi", deneme.baslik, {
				yakinlik,
				arama_izni: aramaIzni,
				pazarlama_izni: pazarlamaIzni,
			});
			setRaporKey(response.raporAnahtari);
			// Keep the link on this device so the home page can show it again later.
			saveReport({
				raporKey: response.raporAnahtari,
				denemeSlug: deneme.slug,
				denemeBaslik: deneme.baslik,
				net: result.net,
				soruSayisi: result.soruSayisi,
			});
		} catch (e) {
			setError(e instanceof DenemeApiError ? e.message : "Bağlantı sorunu, lütfen tekrar deneyin.");
			setStatus("error");
		}
	};

	if (raporKey) {
		return (
			<m.output
				initial={{ opacity: 0, y: 12, scale: 0.98 }}
				animate={{ opacity: 1, y: 0, scale: 1 }}
				transition={{ duration: DURATION.slow, ease: EASE_OUT }}
				className="bg-accent/15 border-primary/20 block rounded-2xl border p-5 sm:p-6"
			>
				<m.div
					initial={{ scale: 0.4, opacity: 0 }}
					animate={{ scale: 1, opacity: 1 }}
					transition={{ type: "spring", stiffness: 380, damping: 18, delay: 0.1 }}
					className="w-fit origin-left"
				>
					<CheckCircle2 className="text-primary mb-2 h-8 w-8" aria-hidden="true" />
				</m.div>
				<h2 className="text-foreground text-xl font-bold">Analiz raporun</h2>
				<RaporHazir raporKey={raporKey} denemeBaslik={deneme.baslik} ogretmen={raporOgretmeni} />
				<p className="mt-4 text-sm">
					<Link href="/kurslar" className="text-muted-foreground underline">
						Derslere göz at
					</Link>
				</p>
			</m.output>
		);
	}

	return (
		<m.section
			aria-labelledby="rapor-form-baslik"
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: DURATION.slow, ease: EASE_OUT }}
			className="bg-card rounded-2xl border p-5 shadow-sm sm:p-6"
		>
			<h2 id="rapor-form-baslik" className="text-foreground text-xl font-bold">
				Raporunu hazırlayalım
			</h2>
			<p className="text-muted-foreground mt-1 text-sm">
				Rapor birkaç saniye içinde burada açılır. Numarayı, Çağlar Hoca sonucu sizinle
				değerlendirebilsin diye istiyoruz. E-posta istemiyoruz.
			</p>
			<form onSubmit={submit} className="mt-4 space-y-4">
				<div>
					<label htmlFor="rapor-ad" className="mb-1 block text-sm font-medium">
						Numara sahibinin adı soyadı
					</label>
					<input
						id="rapor-ad"
						required
						autoComplete="name"
						value={adSoyad}
						onChange={(e) => setAdSoyad(e.target.value)}
						className="border-input bg-card focus:ring-ring/50 h-11 w-full rounded-lg border px-3.5 focus:ring-[3px] focus:outline-none"
					/>
				</div>
				<div>
					<label htmlFor="rapor-telefon" className="mb-1 block text-sm font-medium">
						Cep telefonu
					</label>
					<input
						id="rapor-telefon"
						required
						type="tel"
						inputMode="tel"
						autoComplete="tel"
						placeholder="05xx xxx xx xx"
						value={telefon}
						onChange={(e) => setTelefon(e.target.value)}
						className="border-input bg-card focus:ring-ring/50 h-11 w-full rounded-lg border px-3.5 focus:ring-[3px] focus:outline-none"
					/>
				</div>
				<fieldset>
					<legend className="mb-1 text-sm font-medium">Numara kime ait?</legend>
					<div className="flex flex-wrap gap-2">
						{YAKINLIK.map((option) => (
							<label
								key={option.value}
								className={cn(
									"cursor-pointer rounded-full border px-4 py-1.5 text-sm",
									yakinlik === option.value
										? "border-primary bg-primary text-primary-foreground"
										: "bg-card",
								)}
							>
								<input
									type="radio"
									name="yakinlik"
									value={option.value}
									checked={yakinlik === option.value}
									onChange={() => setYakinlik(option.value)}
									className="sr-only"
								/>
								{option.label}
							</label>
						))}
					</div>
				</fieldset>
				<label className="flex items-start gap-2 text-sm">
					<input
						type="checkbox"
						required
						checked={raporIzni}
						onChange={(e) => setRaporIzni(e.target.checked)}
						className="accent-primary mt-1 size-4 shrink-0"
					/>
					<span>
						Bilgilerimin rapor ve değerlendirme için işlenmesine ilişkin{" "}
						<Link href="/gizlilik-politikasi" target="_blank" className="text-primary underline">
							KVKK aydınlatma metnini
						</Link>{" "}
						okudum ve anladım.
					</span>
				</label>
				<label className="flex items-start gap-2 text-sm">
					<input
						type="checkbox"
						checked={aramaIzni}
						onChange={(e) => setAramaIzni(e.target.checked)}
						className="accent-primary mt-1 size-4 shrink-0"
					/>
					<span>{ARAMA_IZNI_METNI}</span>
				</label>
				<label className="flex items-start gap-2 text-sm">
					<input
						type="checkbox"
						checked={pazarlamaIzni}
						onChange={(e) => setPazarlamaIzni(e.target.checked)}
						className="accent-primary mt-1 size-4 shrink-0"
					/>
					<span className="text-muted-foreground">{PAZARLAMA_IZNI_METNI}</span>
				</label>
				{status === "error" && error && (
					<m.p
						role="alert"
						// A short lateral nudge reads as "this was rejected" faster than a fade alone.
						initial={{ opacity: 0, x: 0 }}
						animate={{ opacity: 1, x: [0, -6, 6, -4, 4, 0] }}
						transition={{ duration: 0.34, ease: "easeOut" }}
						className="text-destructive text-sm"
					>
						{error}
					</m.p>
				)}
				<Button
					type="submit"
					className="w-full transition-transform active:scale-[0.99]"
					disabled={status === "sending"}
				>
					{status === "sending" ? "Hazırlanıyor..." : "Raporumu hazırla"}
				</Button>
			</form>
		</m.section>
	);
}
