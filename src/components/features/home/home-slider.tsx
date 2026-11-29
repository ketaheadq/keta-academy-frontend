"use client";

import { ArrowRight, Check, ChevronLeft, ChevronRight, Play, ScanLine } from "lucide-react";
import { m } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type Slide = {
	id: number | string;
	baslik: string;
	altMetin?: string | null;
	butonYazisi?: string | null;
	link?: string | null;
	gorselUrl?: string | null;
};

const AUTOPLAY_MS = 7000;

const copyContainer = {
	hidden: {},
	shown: { transition: { staggerChildren: 0.08, delayChildren: 0.08 } },
};

const copyLine = {
	hidden: { opacity: 0, y: 18 },
	shown: { opacity: 1, y: 0, transition: { duration: DURATION.slow, ease: EASE_OUT } },
};

function LearningMap() {
	return (
		<figure className="relative h-full min-h-[350px] overflow-hidden bg-[#242a20] p-6 text-[#f7f9f2] sm:min-h-[420px] sm:p-8">
			<figcaption className="relative z-10 flex items-center justify-between font-mono text-[0.6rem] tracking-[0.16em] text-white/60 uppercase">
				<span>Keta / Learning OS</span>
				<span className="flex items-center gap-2">
					<span className="size-1.5 rounded-full bg-[#c9f66f]" /> Çevrimiçi
				</span>
			</figcaption>

			<div className="absolute top-1/2 left-1/2 size-72 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10 sm:size-96">
				<div className="absolute inset-10 rounded-full border border-dashed border-white/10" />
				<div className="absolute inset-24 rounded-full border border-[#c9f66f]/25" />
			</div>

			<div className="relative z-10 mx-auto mt-12 max-w-sm sm:mt-16">
				<div className="mb-5 flex items-end justify-between">
					<div>
						<p className="font-mono text-[0.58rem] tracking-[0.16em] text-[#c9f66f] uppercase">
							Örnek çalışma akışı
						</p>
						<p className="mt-2 text-xl font-semibold tracking-[-0.035em]">Bugünün odağı</p>
					</div>
					<ScanLine className="size-6 text-white/60" aria-hidden="true" />
				</div>

				<div className="rounded-2xl border border-white/10 bg-[#171a15]/85 p-5 backdrop-blur-sm">
					<div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
						<div>
							<p className="text-sm font-semibold">Matematik</p>
							<p className="mt-1 text-xs text-white/60">Fonksiyonlar · 12 dk</p>
						</div>
						<span className="flex size-10 items-center justify-center rounded-xl bg-[#c9f66f] text-[#171a15]">
							<Play className="size-4 fill-current" aria-hidden="true" />
						</span>
					</div>
					<ol className="mt-4 space-y-3">
						{[
							{ label: "Konuyu izle", state: "Tamamlandı", done: true },
							{ label: "Kendini dene", state: "Sırada", done: false },
							{ label: "Eksikleri analiz et", state: "Sonraki", done: false },
						].map((step, index) => (
							<li key={step.label} className="flex items-center gap-3 text-sm">
								<span
									className={cn(
										"flex size-6 items-center justify-center rounded-full border font-mono text-[0.6rem]",
										step.done
											? "border-[#c9f66f] bg-[#c9f66f] text-[#171a15]"
											: "border-white/15 text-white/60",
									)}
								>
									{step.done ? <Check className="size-3" /> : index + 1}
								</span>
								<span className={step.done ? "text-white/50 line-through" : "text-white/80"}>
									{step.label}
								</span>
								<span className="ml-auto font-mono text-[0.55rem] text-white/60 uppercase">
									{step.state}
								</span>
							</li>
						))}
					</ol>
				</div>
			</div>

			<div className="absolute right-6 bottom-5 left-6 flex items-center justify-between border-t border-white/10 pt-4 font-mono text-[0.55rem] tracking-[0.12em] text-white/60 uppercase">
				<span>İzle → Uygula → Geliş</span>
				<span>01 / 03</span>
			</div>
		</figure>
	);
}

export function HomeSlider({ slides }: Readonly<{ slides: Slide[] }>) {
	const trackRef = useRef<HTMLDivElement>(null);
	const [active, setActive] = useState(0);
	const [autoplay, setAutoplay] = useState(slides.length > 1);
	const count = slides.length;

	const goTo = useCallback(
		(index: number) => {
			const track = trackRef.current;
			if (!track || count === 0) return;
			const next = (index + count) % count;
			const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
			track.scrollTo({
				left: next * track.clientWidth,
				behavior: reduce ? "auto" : "smooth",
			});
		},
		[count],
	);

	useEffect(() => {
		const track = trackRef.current;
		if (!track) return;
		const onScroll = () => setActive(Math.round(track.scrollLeft / Math.max(track.clientWidth, 1)));
		track.addEventListener("scroll", onScroll, { passive: true });
		return () => track.removeEventListener("scroll", onScroll);
	}, []);

	useEffect(() => {
		if (!autoplay || count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
			return;
		const timer = setInterval(() => goTo(active + 1), AUTOPLAY_MS);
		return () => clearInterval(timer);
	}, [autoplay, active, count, goTo]);

	if (count === 0) return null;

	return (
		<section
			aria-roledescription="carousel"
			aria-label="Öne çıkanlar"
			className="relative mb-12 sm:mb-16"
			onPointerDown={() => setAutoplay(false)}
			onFocusCapture={() => setAutoplay(false)}
			onMouseEnter={() => setAutoplay(false)}
		>
			{slides[0]?.gorselUrl && (
				<link rel="preload" as="image" href={slides[0].gorselUrl} fetchPriority="high" />
			)}
			<div
				ref={trackRef}
				className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden rounded-[1.75rem] bg-[#171a15]"
			>
				{slides.map((slide, index) => (
					<div
						key={slide.id}
						className="w-full shrink-0 snap-start"
						aria-hidden={index !== active}
						inert={index !== active}
					>
						<div className="grid min-h-[610px] lg:min-h-[570px] lg:grid-cols-[1.08fr_0.92fr]">
							<div className="flex flex-col justify-between p-6 sm:p-10 lg:p-12">
								<div className="flex items-center justify-between gap-4">
									<m.p
										variants={copyLine}
										className="inline-flex items-center gap-2 font-mono text-[0.62rem] tracking-[0.16em] text-[#c9f66f] uppercase"
									>
										<span className="signal-dot" /> Yeni nesil öğrenme
									</m.p>
									<span className="font-mono text-[0.62rem] tracking-[0.16em] text-white/60">
										K / {String(index + 1).padStart(2, "0")}
									</span>
								</div>

								<m.div
									variants={copyContainer}
									initial="hidden"
									animate={active === index ? "shown" : "hidden"}
								>
									{index === 0 ? (
										<m.h1
											variants={copyLine}
											className="max-w-[12ch] text-[clamp(2.75rem,5.3vw,5.4rem)] leading-[0.94] font-semibold tracking-[-0.065em] text-balance text-[#f7f9f2]"
										>
											{slide.baslik}
										</m.h1>
									) : (
										<m.h2
											variants={copyLine}
											className="max-w-[12ch] text-[clamp(2.75rem,5.3vw,5.4rem)] leading-[0.94] font-semibold tracking-[-0.065em] text-balance text-[#f7f9f2]"
										>
											{slide.baslik}
										</m.h2>
									)}
									{slide.altMetin && (
										<m.p
											variants={copyLine}
											className="mt-6 max-w-lg text-base leading-relaxed text-pretty text-white/58 sm:text-lg"
										>
											{slide.altMetin}
										</m.p>
									)}
									{slide.link && slide.butonYazisi && (
										<m.div variants={copyLine} className="mt-8">
											<Button
												asChild
												size="lg"
												className="group bg-[#c9f66f] text-[#171a15] shadow-[0_4px_0_#3d492d] hover:bg-white hover:text-[#171a15]"
											>
												<Link href={slide.link}>
													{slide.butonYazisi}
													<ArrowRight
														className="transition-transform group-hover:translate-x-1"
														aria-hidden="true"
													/>
												</Link>
											</Button>
										</m.div>
									)}
								</m.div>

								<div className="mt-10 flex items-center gap-4 border-t border-white/10 pt-5">
									<span className="font-mono text-xs text-white/60">
										{String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
									</span>
									<div className="h-px flex-1 bg-white/10">
										<m.div
											className="h-full origin-left bg-[#c9f66f]"
											initial={{ scaleX: 0 }}
											animate={{ scaleX: active === index ? 1 : 0 }}
											transition={{
												duration: autoplay ? AUTOPLAY_MS / 1000 : 0.35,
												ease: "linear",
											}}
										/>
									</div>
									<span className="font-mono text-[0.58rem] tracking-[0.12em] text-white/60 uppercase">
										KetaLearn
									</span>
								</div>
							</div>

							<div className="relative min-h-[350px] overflow-hidden border-t border-white/10 lg:min-h-0 lg:border-t-0 lg:border-l">
								{slide.gorselUrl ? (
									<>
										<Image
											src={slide.gorselUrl}
											alt=""
											fill
											sizes="(min-width: 1024px) 45vw, 100vw"
											className="object-cover"
											onError={(event) => {
												event.currentTarget.src = "/placeholder.svg";
											}}
											priority={index === 0}
										/>
										<div className="absolute right-5 bottom-5 rounded-lg bg-[#171a15] px-3 py-2 font-mono text-[0.58rem] tracking-[0.14em] text-[#c9f66f] uppercase">
											KetaLearn / Spotlight
										</div>
									</>
								) : (
									<LearningMap />
								)}
							</div>
						</div>
					</div>
				))}
			</div>

			{count > 1 && (
				<div className="mt-5 flex items-center justify-between px-1">
					<p className="text-muted-foreground font-mono text-[0.6rem] tracking-[0.14em] uppercase">
						Keşfetmeye devam et
					</p>
					<div className="flex items-center gap-2">
						<button
							type="button"
							onClick={() => goTo(active - 1)}
							aria-label="Önceki slayt"
							className="border-border bg-card hover:border-primary flex size-10 items-center justify-center rounded-full border transition-colors"
						>
							<ChevronLeft className="size-4" />
						</button>
						<div className="mx-2 flex items-center gap-1.5">
							{slides.map((slide, index) => (
								<button
									key={slide.id}
									type="button"
									onClick={() => goTo(index)}
									aria-label={`${index + 1}. slayt`}
									aria-current={index === active}
									className="flex size-6 items-center justify-center"
								>
									<span
										className={cn(
											"h-1.5 rounded-full transition-[width,background-color] duration-300",
											index === active
												? "bg-primary w-7"
												: "bg-border hover:bg-muted-foreground w-1.5",
										)}
									/>
								</button>
							))}
						</div>
						<button
							type="button"
							onClick={() => goTo(active + 1)}
							aria-label="Sonraki slayt"
							className="border-border bg-card hover:border-primary flex size-10 items-center justify-center rounded-full border transition-colors"
						>
							<ChevronRight className="size-4" />
						</button>
					</div>
				</div>
			)}
		</section>
	);
}
