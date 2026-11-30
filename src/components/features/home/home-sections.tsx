import { ArrowRight, ArrowUpRight, CalendarDays, MessageCircle } from "lucide-react";
import Link from "next/link";
import { DenemeCard } from "@/components/features/deneme/deneme-card";
import { MeterBar } from "@/components/motion/meter-bar";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { SectionHeader, sectionActionClass } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import type { DenemeSummary } from "@/lib/deneme";
import {
	formatTarih,
	formatTL,
	kampTarihMetni,
	type Program,
	programPath,
	SINAV_ADI,
	sinifEtiketi,
} from "@/lib/programlar";

export function HomeDenemeler({ denemeler }: Readonly<{ denemeler: DenemeSummary[] }>) {
	if (!denemeler.length) return null;
	return (
		<section aria-labelledby="home-denemeler" className="mt-4 sm:mt-8">
			<Reveal>
				<SectionHeader
					id="home-denemeler"
					eyebrow="01 · Deneme laboratuvarı"
					title="Hazır olduğunda, sınava gir."
					description="Kayıt olmadan çöz. Netini hemen gör ve çalışman gereken konuları keşfet."
					action={
						<Link href="/deneme-sinavlari" className={sectionActionClass}>
							Tüm denemeler
							<ArrowRight
								className="size-4 transition-transform group-hover:translate-x-1"
								aria-hidden="true"
							/>
						</Link>
					}
				/>
			</Reveal>
			<RevealGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				{denemeler.slice(0, 4).map((deneme) => (
					<RevealItem key={deneme.documentId}>
						<DenemeCard deneme={deneme} />
					</RevealItem>
				))}
			</RevealGroup>
		</section>
	);
}

/** Camps that take ön kayıt right now; the section disappears when there are none. */
export function HomeKamplar({ kamplar }: Readonly<{ kamplar: Program[] }>) {
	if (!kamplar.length) return null;
	return (
		<section aria-labelledby="home-kamplar" className="mt-16 sm:mt-24">
			<Reveal>
				<SectionHeader
					id="home-kamplar"
					eyebrow="Kamplar · Kayıtlar açık"
					title="Kısa sürede yoğun tekrar."
					description="Belirli tarihlerde başlayan, küçük gruplarla işlenen kamplar. Ön kayıt ücretsiz."
					action={
						<Link href="/programlar?tur=kamp" className={sectionActionClass}>
							Tüm kamplar
							<ArrowRight
								className="size-4 transition-transform group-hover:translate-x-1"
								aria-hidden="true"
							/>
						</Link>
					}
				/>
			</Reveal>
			<RevealGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{kamplar.slice(0, 3).map((kamp) => (
					<RevealItem key={kamp.id}>
						<Link
							href={programPath(kamp)}
							className="bg-card hover:border-primary/60 group flex h-full flex-col rounded-2xl border p-6 transition-colors"
						>
							<span className="flex flex-wrap items-center gap-2 text-xs font-semibold">
								<span className="bg-secondary text-secondary-foreground rounded-full px-2.5 py-1">
									{sinifEtiketi(kamp)} · {SINAV_ADI[kamp.sinav]}
								</span>
								{kamp.etiket && (
									<span className="bg-primary text-primary-foreground rounded-full px-2.5 py-1">
										{kamp.etiket}
									</span>
								)}
							</span>
							<span className="font-display mt-4 text-xl font-bold tracking-[-0.02em]">
								{kamp.ad}
							</span>
							<span className="text-muted-foreground mt-2 flex items-center gap-2 text-sm">
								<CalendarDays className="text-primary size-4 shrink-0" aria-hidden="true" />
								{kampTarihMetni(kamp)}
							</span>
							{kamp.sonKayitTarihi && (
								<span className="text-muted-foreground mt-1 text-sm">
									Son kayıt: {formatTarih(kamp.sonKayitTarihi)}
								</span>
							)}
							<span className="mt-auto flex items-end justify-between gap-3 pt-6">
								<span className="font-display text-2xl font-extrabold tracking-[-0.03em]">
									{formatTL(kamp.fiyat)}
								</span>
								<span className="text-primary inline-flex items-center gap-1.5 text-sm font-semibold">
									Ön kayıt yap
									<ArrowRight
										className="size-4 transition-transform group-hover:translate-x-1"
										aria-hidden="true"
									/>
								</span>
							</span>
						</Link>
					</RevealItem>
				))}
			</RevealGroup>
		</section>
	);
}

/** Green-ish for strong topics, amber for middling, red for weak. */
function meterColor(rate: number) {
	if (rate >= 75) return "bg-primary";
	if (rate >= 50) return "bg-accent";
	return "bg-[#E5484D]";
}

export function HomeVeliler() {
	const sample = [
		{ ad: "Üslü İfadeler", oran: 83 },
		{ ad: "Çarpanlar ve Katlar", oran: 60 },
		{ ad: "Kareköklü İfadeler", oran: 25 },
	];
	return (
		<section
			aria-labelledby="home-veliler"
			className="bg-card relative mt-16 mb-4 overflow-hidden rounded-[2rem] border p-6 shadow-[var(--shadow-float)] sm:mt-24 sm:rounded-[2.5rem] sm:p-10 lg:p-14"
		>
			<div className="relative grid items-center gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
				<Reveal>
					<p className="bg-secondary text-primary inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold tracking-[0.08em] uppercase">
						Veliler için
					</p>
					<h2
						id="home-veliler"
						className="font-display mt-5 max-w-xl text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.05] font-extrabold tracking-[-0.035em] text-balance"
					>
						Çocuğunuz nerede eksik, <span className="text-primary">birlikte görün.</span>
					</h2>
					<p className="text-muted-foreground mt-5 max-w-lg text-lg leading-relaxed">
						Ücretsiz deneme çözüldükten sonra konu bazlı analiz hazırlanır. Yanlış sorular,
						izlenmesi gereken dersler ve sıradaki adım tek bir raporda buluşur.
					</p>
					<div className="mt-9 flex flex-col gap-3 sm:flex-row">
						<Button asChild size="lg" variant="glow" className="rounded-xl">
							<Link href="/deneme-sinavlari">Ücretsiz deneme çöz</Link>
						</Button>
						<Button asChild size="lg" variant="outline" className="rounded-xl shadow-none">
							<Link href="/ozel-ders">
								<MessageCircle aria-hidden="true" /> Birlikte değerlendirelim
							</Link>
						</Button>
					</div>
				</Reveal>

				<Reveal
					as="figure"
					variant="scale"
					delay={0.12}
					className="bg-background relative rounded-3xl border p-5 sm:p-7"
				>
					<figcaption className="flex items-center justify-between gap-4 border-b pb-4">
						<div>
							<p className="text-muted-foreground text-xs font-semibold tracking-[0.08em] uppercase">
								Örnek rapor · Konu analizi
							</p>
							<p className="font-display mt-1.5 text-lg font-bold tracking-[-0.02em]">
								Konu bazlı başarı
							</p>
						</div>
						<a
							href="/ornek-deneme-raporu.pdf"
							target="_blank"
							rel="noopener noreferrer"
							aria-label="Örnek PDF raporunu aç (yeni sekmede açılır)"
							className="bg-primary text-primary-foreground hover:bg-primary/90 flex size-11 items-center justify-center rounded-2xl transition-colors"
						>
							<ArrowUpRight className="size-5" aria-hidden="true" />
						</a>
					</figcaption>
					<ul className="mt-6 space-y-5">
						{sample.map((konu) => (
							<li key={konu.ad}>
								<div className="mb-2 flex justify-between text-sm font-medium">
									<span>{konu.ad}</span>
									<span className="text-muted-foreground font-semibold">%{konu.oran}</span>
								</div>
								<MeterBar value={konu.oran} className={meterColor(konu.oran)} />
							</li>
						))}
					</ul>
					<div className="bg-card mt-7 rounded-2xl border p-4 text-sm leading-relaxed">
						<span className="text-primary mb-1 block text-xs font-semibold tracking-[0.08em] uppercase">
							Öğretmen notu
						</span>
						<span>
							“Önce kareköklü ifadelere odaklanalım. Ardından sadeleştirme videosunu birlikte
							izleyelim.”
						</span>
					</div>
					<a
						href="/ornek-deneme-raporu.pdf"
						target="_blank"
						rel="noopener noreferrer"
						className="text-primary mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:underline"
					>
						Örnek PDF raporu inceleyin <ArrowUpRight className="size-4" aria-hidden="true" />
					</a>
				</Reveal>
			</div>
		</section>
	);
}
