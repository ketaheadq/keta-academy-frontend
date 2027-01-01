"use client";

import {
	ArrowRight,
	BarChart3,
	ChevronLeft,
	ChevronRight,
	ClipboardCheck,
	type LucideIcon,
	Play,
	Sparkles,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { SiteSearch } from "@/components/layout/site-search";
import { Doodles } from "@/components/motion/doodles";
import { FlyingText } from "@/components/motion/flying-text";
import { Button } from "@/components/ui/button";
import { catalogPath } from "@/lib/catalog";
import { GRADE_CHOICES } from "@/lib/subject-style";
import { cn } from "@/lib/utils";

export type Slide = {
	id: number | string;
	baslik: string;
	altMetin?: string | null;
	butonYazisi?: string | null;
	link?: string | null;
	gorselUrl?: string | null;
};

/** Card colors, in turn: light, blue, ink. */
const TONES = [
	{
		card: "bg-card text-card-foreground border",
		icon: "bg-secondary text-primary",
		text: "text-muted-foreground",
	},
	{
		card: "bg-primary text-primary-foreground border border-transparent",
		icon: "bg-primary-foreground/15 text-primary-foreground",
		text: "text-primary-foreground/90",
	},
	{
		card: "bg-ink text-[#E2E8F0] border border-ink dark:bg-[#0B1120]",
		icon: "bg-primary text-primary-foreground",
		text: "text-[#E2E8F0]/80",
	},
] as const;

/** Slides have no icon field, so the icon follows where the slide leads. */
function iconFor(link: string | null | undefined): LucideIcon {
	if (!link) return Sparkles;
	if (/rapor|analiz|veli/i.test(link)) return BarChart3;
	if (/deneme|sinav/i.test(link)) return ClipboardCheck;
	if (/kurs|ders|konu/i.test(link)) return Play;
	return Sparkles;
}

function SlideCard({ slide, index }: Readonly<{ slide: Slide; index: number }>) {
	const tone = TONES[index % TONES.length];
	const Icon = iconFor(slide.link);
	// Other sites and files (the sample report PDF) open in a new tab through a plain <a>: a
	// <Link> would prefetch them as app routes, which 404s on a file.
	const opensInNewTab = slide.link
		? /^https?:\/\//.test(slide.link) || /\.(pdf|docx?|xlsx?|zip)$/i.test(slide.link)
		: false;

	const body = (
		<>
			{slide.gorselUrl ? (
				<div className="relative -mx-6 -mt-6 mb-1 aspect-[16/9] overflow-hidden sm:-mx-7 sm:-mt-7">
					<Image
						src={slide.gorselUrl}
						alt=""
						fill
						sizes="(min-width: 1024px) 30vw, (min-width: 640px) 48vw, 85vw"
						loading={index < 3 ? "eager" : "lazy"}
						fetchPriority={index === 0 ? "high" : "auto"}
						className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
					/>
				</div>
			) : (
				<span
					className={cn("wiggle flex size-13 items-center justify-center rounded-2xl", tone.icon)}
				>
					<Icon className="size-6" aria-hidden="true" />
				</span>
			)}
			<h2 className="font-display text-2xl leading-tight font-extrabold tracking-[-0.02em] text-balance">
				{slide.baslik}
			</h2>
			{slide.altMetin ? (
				<p className={cn("text-base leading-relaxed", tone.text)}>{slide.altMetin}</p>
			) : null}
			{slide.link ? (
				<span className="mt-auto flex items-center gap-2 pt-2 text-[0.95rem] font-semibold">
					{slide.butonYazisi || "İncele"}
					<ArrowRight
						className="size-4 transition-transform group-hover:translate-x-1"
						aria-hidden="true"
					/>
				</span>
			) : null}
		</>
	);

	const className = cn(
		"group flex h-full flex-col gap-4 overflow-hidden rounded-[1.375rem] p-6 shadow-[var(--shadow-float)] transition-transform duration-300 sm:p-7",
		slide.link && "hover:-translate-y-1",
		tone.card,
	);

	if (!slide.link) return <div className={className}>{body}</div>;
	return opensInNewTab ? (
		<a href={slide.link} target="_blank" rel="noopener noreferrer" className={className}>
			{body}
		</a>
	) : (
		<Link href={slide.link} className={className}>
			{body}
		</Link>
	);
}

/**
 * Home hero: what sets KetaLearn apart and the exams, then the search box and grades for
 * everyone else, then the slides from the panel
 * ("Anasayfa Slaytı") as cards in a row that scrolls sideways: swipe on touch,
 * arrows on desktop. Adding a slide in the panel adds a card here.
 */
export function HomeSlider({ slides }: Readonly<{ slides: Slide[] }>) {
	const track = useRef<HTMLUListElement>(null);
	const [canPrev, setCanPrev] = useState(false);
	const [canNext, setCanNext] = useState(false);
	const [active, setActive] = useState(0);

	const update = useCallback(() => {
		const element = track.current;
		if (!element) return;
		setCanPrev(element.scrollLeft > 4);
		setCanNext(element.scrollLeft + element.clientWidth < element.scrollWidth - 4);
		const card = element.querySelector("li");
		if (card) {
			const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0;
			const atEnd = element.scrollLeft + element.clientWidth >= element.scrollWidth - 4;
			setActive(
				atEnd
					? element.children.length - 1
					: Math.round(element.scrollLeft / (card.clientWidth + gap)),
			);
		}
	}, []);

	useEffect(() => {
		const element = track.current;
		if (!element) return;
		update();
		const observer = new ResizeObserver(update);
		observer.observe(element);
		element.addEventListener("scroll", update, { passive: true });
		return () => {
			observer.disconnect();
			element.removeEventListener("scroll", update);
		};
	}, [update]);

	const scrollToCard = (index: number) => {
		const element = track.current;
		const card = element?.children[index] as HTMLElement | undefined;
		if (!element || !card) return;
		const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		element.scrollTo({
			left:
				card.offsetLeft -
				element.offsetLeft -
				Number.parseFloat(getComputedStyle(element).scrollPaddingLeft || "0"),
			behavior: reduce ? "auto" : "smooth",
		});
	};

	const scrollByCard = (direction: 1 | -1) => {
		const element = track.current;
		const card = element?.querySelector("li");
		if (!element || !card) return;
		const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0;
		const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		element.scrollBy({
			left: direction * (card.clientWidth + gap),
			behavior: reduce ? "auto" : "smooth",
		});
	};

	const showArrows = canPrev || canNext;

	return (
		<section aria-labelledby="hero-title" className="relative isolate pt-6 pb-14 sm:pt-14 sm:pb-20">
			<div
				aria-hidden="true"
				className="hero-wash -inset-x-4 -top-6 bottom-0 sm:-inset-x-6 sm:-top-8 lg:-inset-x-10"
			/>
			<Doodles />
			<div className="mx-auto flex max-w-5xl flex-col items-center text-center">
				{/* What sets KetaLearn apart, each part true today. It does not say the report opens at
				    once: that still takes the form. */}
				<h1
					id="hero-title"
					className="font-display text-[clamp(2.2rem,6vw,4.25rem)] leading-[1.05] font-extrabold tracking-[-0.04em] text-balance"
				>
					<FlyingText text="Sadece net değil, eksik konular da" trigger="load" underline="eksik" />
				</h1>
				<p className="text-muted-foreground mt-4 max-w-2xl text-lg leading-relaxed text-balance sm:text-xl">
					Kayıt olmadan ücretsiz deneme çöz, netin ve konu raporun hemen çıksın. Raporu bir öğretmen
					ailenle ücretsiz değerlendirsin.
				</p>
				<Button asChild size="lg" variant="cta" className="mt-6">
					<Link href="/deneme-sinavlari">
						Ücretsiz deneme çöz
						<ArrowRight aria-hidden="true" />
					</Link>
				</Button>
				<p className="text-foreground mt-10 font-semibold text-balance">
					Ücretsiz 5–12. sınıf dersleri ve deneme sınavları
				</p>
				<SiteSearch
					id="hero-search"
					size="lg"
					placeholder="Bir konu ara: üslü ifadeler, fotosentez…"
					className="mt-3 w-full max-w-2xl"
				/>
				<nav
					aria-label="Sınıfına göre dersler"
					className="mt-6 flex w-full max-w-4xl flex-col items-center gap-2.5 sm:flex-row sm:flex-wrap sm:justify-center"
				>
					<span className="text-muted-foreground text-sm font-medium">Sınıfına git:</span>
					{/* One swipeable row on phones; wraps on wider screens. */}
					<ul className="no-scrollbar -mx-4 flex w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:w-auto sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 sm:pb-0">
						{GRADE_CHOICES.map((grade, index) => (
							<li
								key={grade}
								className="pop-in shrink-0"
								style={{ "--sira": index } as React.CSSProperties}
							>
								<Link
									href={catalogPath({ sinif: grade })}
									className="bg-card/80 hover:border-primary hover:text-primary flex h-10 items-center justify-center rounded-full border px-4 text-sm font-semibold tabular-nums transition-[translate,rotate,scale,color,border-color] duration-200 hover:-translate-y-1 hover:-rotate-3 active:scale-90"
								>
									{grade}. sınıf
								</Link>
							</li>
						))}
					</ul>
				</nav>
			</div>

			<div className="relative mt-12 sm:mt-16">
				{/* scroll-px matches px: without it the first card snaps flush to the screen edge on
				    load, and that load-time scroll also stops Chrome from recording the page's LCP. */}
				<ul
					ref={track}
					aria-label="Öne çıkanlar"
					className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto scroll-smooth px-4 pt-1 pb-4 motion-reduce:scroll-auto sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0"
				>
					{slides.map((slide, index) => (
						<li
							key={slide.id}
							className="w-[85%] shrink-0 snap-start sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]"
						>
							<SlideCard slide={slide} index={index} />
						</li>
					))}
				</ul>

				{slides.length > 1 ? (
					<div className="mt-1 flex justify-center gap-1.5 sm:hidden">
						{slides.map((slide, index) => (
							<button
								key={slide.id}
								type="button"
								onClick={() => scrollToCard(index)}
								aria-label={`${index + 1}. kart: ${slide.baslik}`}
								aria-current={active === index ? "true" : undefined}
								className="flex h-6 min-w-6 items-center justify-center px-1"
							>
								<span
									className={cn(
										"block h-1.5 rounded-full transition-all duration-300",
										active === index ? "bg-electric w-6" : "bg-foreground/20 w-1.5",
									)}
								/>
							</button>
						))}
					</div>
				) : null}

				{showArrows ? (
					<div className="mt-2 hidden justify-end gap-2 sm:flex">
						<button
							type="button"
							onClick={() => scrollByCard(-1)}
							disabled={!canPrev}
							aria-label="Önceki"
							className="bg-card hover:border-primary flex size-11 items-center justify-center rounded-full border transition-colors disabled:opacity-40"
						>
							<ChevronLeft className="size-5" aria-hidden="true" />
						</button>
						<button
							type="button"
							onClick={() => scrollByCard(1)}
							disabled={!canNext}
							aria-label="Sonraki"
							className="bg-card hover:border-primary flex size-11 items-center justify-center rounded-full border transition-colors disabled:opacity-40"
						>
							<ChevronRight className="size-5" aria-hidden="true" />
						</button>
					</div>
				) : null}
			</div>
		</section>
	);
}
