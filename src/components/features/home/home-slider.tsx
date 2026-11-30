"use client";

import { ArrowRight, Check, ChevronLeft, ChevronRight, Play, Sparkles } from "lucide-react";
import { m } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useIsClientNavigation } from "@/hooks/useIsClientNavigation";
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
	shown: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } },
};

const copyLine = {
	hidden: { opacity: 0, y: 22, filter: "blur(8px)" },
	shown: {
		opacity: 1,
		y: 0,
		filter: "blur(0px)",
		transition: { duration: DURATION.slow * 1.4, ease: EASE_OUT },
	},
};

const ORBIT_NODES = [
	{ label: "Video", className: "top-[6%] left-1/2 -translate-x-1/2", tone: "bg-[#c9f66f]" },
	{ label: "Quiz", className: "top-1/2 right-[2%] -translate-y-1/2", tone: "bg-[#a69dff]" },
	{ label: "Analiz", className: "bottom-[6%] left-1/2 -translate-x-1/2", tone: "bg-[#ff967f]" },
	{ label: "Rapor", className: "top-1/2 left-[2%] -translate-y-1/2", tone: "bg-[#f7f9f2]" },
];

/** Shown when a slide has no image: an orbiting "learning OS" with a focus card. */
function LearningOrbit() {
	return (
		<figure className="relative flex h-full min-h-[380px] items-center justify-center overflow-hidden p-6 sm:min-h-[460px]">
			<figcaption className="absolute top-5 right-6 left-6 z-20 flex items-center justify-between font-mono text-[0.58rem] tracking-[0.2em] text-white/55 uppercase">
				<span>Keta / Learning OS</span>
				<span className="flex items-center gap-2 text-[#c9f66f]">
					<span className="signal-dot" /> Canlı
				</span>
			</figcaption>

			{/* Orbits */}
			<div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
				<div className="relative size-[300px] sm:size-[400px]">
					<div className="absolute inset-0 rounded-full border border-white/10" />
					<div className="animate-orbit absolute inset-0 rounded-full motion-reduce:animate-none">
						{ORBIT_NODES.map((node) => (
							<span
								key={node.label}
								className={cn("absolute flex items-center gap-1.5", node.className)}
							>
								<span
									className={cn("size-2.5 rounded-full shadow-[0_0_16px_currentColor]", node.tone)}
								/>
							</span>
						))}
					</div>
					<div className="absolute inset-[14%] rounded-full border border-white/[0.07]" />
					<div className="animate-orbit-reverse absolute inset-[14%] rounded-full motion-reduce:animate-none">
						<span className="absolute top-[12%] right-[12%] size-1.5 rounded-full bg-[#c9f66f] shadow-[0_0_12px_#c9f66f]" />
						<span className="absolute bottom-[12%] left-[12%] size-1.5 rounded-full bg-[#a69dff] shadow-[0_0_12px_#a69dff]" />
					</div>
					<div className="absolute inset-[30%] rounded-full bg-[radial-gradient(circle,rgb(201_246_111/0.28),transparent_70%)] blur-md" />
				</div>
			</div>

			{/* Focus card */}
			<div className="glass-dark animate-float relative z-10 w-full max-w-[19rem] rounded-3xl p-5 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.8)] motion-reduce:animate-none">
				<div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
					<div>
						<p className="font-mono text-[0.56rem] tracking-[0.18em] text-[#c9f66f] uppercase">
							Bugünün odağı
						</p>
						<p className="font-display mt-1.5 text-base font-semibold tracking-[-0.02em]">
							Fonksiyonlar
						</p>
						<p className="mt-0.5 text-xs text-white/55">Matematik · 12 dk</p>
					</div>
					<span className="flex size-11 items-center justify-center rounded-2xl bg-[#c9f66f] text-[#171a15] shadow-[0_0_30px_-4px_rgb(201_246_111/0.8)]">
						<Play className="size-4 fill-current" aria-hidden="true" />
					</span>
				</div>
				<ol className="mt-4 space-y-3">
					{[
						{ label: "Konuyu izle", state: "Tamam", done: true },
						{ label: "Kendini dene", state: "Sırada", done: false },
						{ label: "Eksikleri analiz et", state: "Sonra", done: false },
					].map((step, index) => (
						<li key={step.label} className="flex items-center gap-3 text-sm">
							<span
								className={cn(
									"flex size-6 items-center justify-center rounded-full border font-mono text-[0.6rem]",
									step.done
										? "border-[#c9f66f] bg-[#c9f66f] text-[#171a15]"
										: "border-white/15 text-white/55",
								)}
							>
								{step.done ? <Check className="size-3" /> : index + 1}
							</span>
							<span className={step.done ? "text-white/45 line-through" : "text-white/85"}>
								{step.label}
							</span>
							<span className="ml-auto font-mono text-[0.52rem] tracking-[0.12em] text-white/45 uppercase">
								{step.state}
							</span>
						</li>
					))}
				</ol>
				<div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
					<div className="h-full w-1/3 rounded-full bg-gradient-to-r from-[#a69dff] to-[#c9f66f] shadow-[0_0_12px_#c9f66f]" />
				</div>
			</div>

			{/* Floating telemetry chips */}
			<div className="glass-dark absolute top-[22%] left-[6%] z-10 hidden rounded-2xl px-3 py-2 sm:block">
				<p className="font-mono text-[0.5rem] tracking-[0.16em] text-white/50 uppercase">
					Net artışı
				</p>
				<p className="font-display text-lg font-semibold text-[#c9f66f]">+12,5</p>
			</div>
			<div className="glass-dark absolute right-[6%] bottom-[18%] z-10 hidden items-center gap-2 rounded-2xl px-3 py-2 sm:flex">
				<Sparkles className="size-3.5 text-[#a69dff]" aria-hidden="true" />
				<p className="text-xs font-medium text-white/80">Rapor hazır</p>
			</div>

			<div className="scanline motion-reduce:hidden" aria-hidden="true" />
		</figure>
	);
}

export function HomeSlider({ slides }: Readonly<{ slides: Slide[] }>) {
	const trackRef = useRef<HTMLDivElement>(null);
	const isNavigation = useIsClientNavigation();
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
			className="relative mb-16 sm:mb-24"
			onPointerDown={() => setAutoplay(false)}
			onFocusCapture={() => setAutoplay(false)}
			onMouseEnter={() => setAutoplay(false)}
		>
			<div className="console holo-edge relative overflow-hidden rounded-[2rem] shadow-[0_40px_120px_-40px_rgb(23_26_21/0.7)] sm:rounded-[2.5rem]">
				<div
					ref={trackRef}
					className="no-scrollbar relative z-[2] flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden"
				>
					{slides.map((slide, index) => (
						<div
							key={slide.id}
							className="w-full shrink-0 snap-start"
							aria-hidden={index !== active}
							inert={index !== active}
						>
							<div className="grid min-h-[640px] lg:min-h-[600px] lg:grid-cols-[1.1fr_0.9fr]">
								<div className="flex flex-col justify-between p-6 sm:p-10 lg:p-14">
									<div className="flex items-center justify-between gap-4">
										<p className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 font-mono text-[0.58rem] tracking-[0.2em] text-[#c9f66f] uppercase backdrop-blur">
											<span className="signal-dot" /> Yeni nesil öğrenme · 2027
										</p>
										<span className="font-mono text-[0.6rem] tracking-[0.2em] text-white/45">
											{String(index + 1).padStart(2, "0")} — {String(count).padStart(2, "0")}
										</span>
									</div>

									<m.div
										variants={copyContainer}
										initial={index === 0 && !isNavigation ? false : "hidden"}
										animate={active === index ? "shown" : "hidden"}
										className="py-10"
									>
										{index === 0 ? (
											<m.h1
												variants={copyLine}
												className="font-display text-holo-console max-w-[14ch] text-[clamp(1.85rem,5.2vw,4.9rem)] leading-[1.02] font-semibold tracking-[-0.05em] text-balance [overflow-wrap:anywhere] hyphens-auto"
											>
												{slide.baslik}
											</m.h1>
										) : (
											<m.h2
												variants={copyLine}
												className="font-display text-holo-console max-w-[14ch] text-[clamp(1.85rem,5.2vw,4.9rem)] leading-[1.02] font-semibold tracking-[-0.05em] text-balance [overflow-wrap:anywhere] hyphens-auto"
											>
												{slide.baslik}
											</m.h2>
										)}
										{slide.altMetin && (
											<m.p
												variants={copyLine}
												className="mt-6 max-w-lg text-base leading-relaxed text-pretty text-white/60 sm:text-lg"
											>
												{slide.altMetin}
											</m.p>
										)}
										{slide.link && slide.butonYazisi && (
											<m.div variants={copyLine} className="mt-9 flex flex-wrap items-center gap-4">
												<Button asChild size="lg" variant="glow" className="group">
													<Link href={slide.link}>
														{slide.butonYazisi}
														<ArrowRight
															className="transition-transform group-hover:translate-x-1"
															aria-hidden="true"
														/>
													</Link>
												</Button>
												<span className="font-mono text-[0.58rem] tracking-[0.18em] text-white/40 uppercase">
													Kayıt gerekmez · Ücretsiz
												</span>
											</m.div>
										)}
									</m.div>

									<div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
										{[
											{ k: "Deneme", v: "Anında net" },
											{ k: "Analiz", v: "Konu konu" },
											{ k: "Ders", v: "Kendi hızında" },
										].map((stat) => (
											<div key={stat.k}>
												<p className="font-mono text-[0.52rem] tracking-[0.18em] text-white/40 uppercase">
													{stat.k}
												</p>
												<p className="mt-1 text-sm font-semibold text-white/85">{stat.v}</p>
											</div>
										))}
									</div>
								</div>

								<div className="relative min-h-[380px] overflow-hidden border-t border-white/10 lg:min-h-0 lg:border-t-0 lg:border-l">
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
												preload={index === 0}
											/>
											<div className="absolute inset-0 bg-gradient-to-t from-[#171a15]/80 via-transparent to-[#171a15]/20" />
											<div className="hud-corners absolute inset-0" aria-hidden="true" />
											<div className="scanline motion-reduce:hidden" aria-hidden="true" />
											<div className="glass-dark absolute right-5 bottom-5 rounded-full px-3 py-1.5 font-mono text-[0.56rem] tracking-[0.18em] text-[#c9f66f] uppercase">
												KetaLearn / Spotlight
											</div>
										</>
									) : (
										<LearningOrbit />
									)}
								</div>
							</div>
						</div>
					))}
				</div>
			</div>

			{count > 1 && (
				<div className="mt-5 flex items-center justify-between gap-4 px-1">
					<div className="flex flex-1 items-center gap-2" aria-hidden="true">
						{slides.map((slide, index) => (
							<div
								key={slide.id}
								className="bg-foreground/10 h-1 max-w-24 flex-1 overflow-hidden rounded-full"
							>
								<m.div
									className="from-electric to-lime h-full origin-left rounded-full bg-gradient-to-r"
									initial={{ scaleX: 0 }}
									animate={{ scaleX: active === index ? 1 : index < active ? 1 : 0 }}
									transition={{
										duration: active === index && autoplay ? AUTOPLAY_MS / 1000 : 0.35,
										ease: "linear",
									}}
								/>
							</div>
						))}
					</div>
					<div className="flex items-center gap-1.5">
						<button
							type="button"
							onClick={() => goTo(active - 1)}
							aria-label="Önceki slayt"
							className="glass hover:border-electric/50 flex size-11 items-center justify-center rounded-full transition-colors"
						>
							<ChevronLeft className="size-4" />
						</button>
						{slides.map((slide, index) => (
							<button
								key={slide.id}
								type="button"
								onClick={() => goTo(index)}
								aria-label={`${index + 1}. slayt`}
								aria-current={index === active}
								className={cn(
									"flex size-11 items-center justify-center rounded-full font-mono text-[0.65rem] transition-colors",
									index === active
										? "bg-primary text-primary-foreground"
										: "text-muted-foreground hover:text-foreground",
								)}
							>
								{String(index + 1).padStart(2, "0")}
							</button>
						))}
						<button
							type="button"
							onClick={() => goTo(active + 1)}
							aria-label="Sonraki slayt"
							className="glass hover:border-electric/50 flex size-11 items-center justify-center rounded-full transition-colors"
						>
							<ChevronRight className="size-4" />
						</button>
					</div>
				</div>
			)}
		</section>
	);
}
