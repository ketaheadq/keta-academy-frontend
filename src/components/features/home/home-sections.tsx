import { ArrowRight, ArrowUpRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import { DenemeCard } from "@/components/features/deneme/deneme-card";
import { MeterBar } from "@/components/motion/meter-bar";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { SectionHeader, sectionActionClass } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import type { DenemeSummary } from "@/lib/deneme";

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

export function HomeVeliler() {
	const sample = [
		{ ad: "Üslü İfadeler", oran: 83 },
		{ ad: "Çarpanlar ve Katlar", oran: 60 },
		{ ad: "Kareköklü İfadeler", oran: 25 },
	];
	return (
		<section
			aria-labelledby="home-veliler"
			className="console holo-edge relative mt-16 mb-4 overflow-hidden rounded-[2rem] p-6 sm:mt-24 sm:rounded-[2.5rem] sm:p-10 lg:p-14"
		>
			<div
				aria-hidden="true"
				className="pointer-events-none absolute -top-32 -left-24 size-[28rem] rounded-full bg-[radial-gradient(circle,rgb(41_82_227/0.55),transparent_70%)] blur-3xl"
			/>
			<div className="pointer-events-none absolute top-8 right-8 hidden font-mono text-[0.58rem] tracking-[0.22em] text-white/45 uppercase lg:block">
				Veli modu · 03
			</div>
			<div className="relative grid items-center gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
				<Reveal>
					<p className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 font-mono text-[0.58rem] tracking-[0.2em] text-[#8FA8FF] uppercase">
						<span className="signal-dot" /> Sonuçlar, tahmin değil
					</p>
					<h2
						id="home-veliler"
						className="font-display text-holo-console mt-6 max-w-xl text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance"
					>
						Çocuğunuz nerede eksik, birlikte görün.
					</h2>
					<p className="mt-5 max-w-lg leading-relaxed text-white/65">
						Ücretsiz deneme çözüldükten sonra konu bazlı analiz hazırlanır. Yanlış sorular,
						izlenmesi gereken dersler ve sıradaki adım tek bir raporda buluşur.
					</p>
					<div className="mt-9 flex flex-col gap-3 sm:flex-row">
						<Button asChild size="lg" variant="glow">
							<Link href="/deneme-sinavlari">Ücretsiz deneme çöz</Link>
						</Button>
						<Button
							asChild
							size="lg"
							variant="outline"
							className="border-white/15 bg-white/[0.04] text-white shadow-none hover:border-[#8FA8FF]/60 hover:text-white"
						>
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
					className="glass-dark relative rounded-3xl p-5 shadow-[0_40px_100px_-30px_rgb(0_0_0/0.8)] sm:p-7"
				>
					<figcaption className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
						<div>
							<p className="font-mono text-[0.56rem] tracking-[0.18em] text-white/45 uppercase">
								Örnek rapor · Konu analizi
							</p>
							<p className="font-display mt-1.5 text-lg font-semibold tracking-[-0.02em]">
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
								<div className="mb-2 flex justify-between text-sm font-medium text-white/85">
									<span>{konu.ad}</span>
									<span className="font-mono text-xs text-white/60">%{konu.oran}</span>
								</div>
								<MeterBar
									value={konu.oran}
									className={
										konu.oran >= 75
											? "bg-lime shadow-[0_0_14px_#F5A524]"
											: konu.oran >= 50
												? "bg-[#8FA8FF] shadow-[0_0_14px_#8FA8FF]"
												: "bg-[#ff795b] shadow-[0_0_14px_#ff795b]"
									}
								/>
							</li>
						))}
					</ul>
					<div className="mt-7 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm leading-relaxed text-white/75">
						<span className="mb-1 block font-mono text-[0.52rem] tracking-[0.18em] text-[#8FA8FF] uppercase">
							Öğretmen notu
						</span>
						“Önce kareköklü ifadelere odaklanalım. Ardından sadeleştirme videosunu birlikte
						izleyelim.”
					</div>
					<a
						href="/ornek-deneme-raporu.pdf"
						target="_blank"
						rel="noopener noreferrer"
						className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#8FA8FF] hover:underline"
					>
						Örnek PDF raporu inceleyin <ArrowUpRight className="size-4" aria-hidden="true" />
					</a>
				</Reveal>
			</div>
		</section>
	);
}
