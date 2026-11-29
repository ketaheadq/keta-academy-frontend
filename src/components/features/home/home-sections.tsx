import { ArrowRight, ArrowUpRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import { DenemeCard } from "@/components/features/deneme/deneme-card";
import { MeterBar } from "@/components/motion/meter-bar";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { SectionHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import type { DenemeSummary } from "@/lib/deneme";

export function HomeDenemeler({ denemeler }: Readonly<{ denemeler: DenemeSummary[] }>) {
	if (!denemeler.length) return null;
	return (
		<section aria-labelledby="home-denemeler" className="mt-4 sm:mt-8">
			<Reveal>
				<SectionHeader
					id="home-denemeler"
					eyebrow="01 / Deneme laboratuvarı"
					title="Hazır olduğunda, sınava gir."
					description="Kayıt olmadan çöz. Netini hemen gör ve çalışman gereken konuları keşfet."
					action={
						<Link
							href="/deneme-sinavlari"
							className="group border-primary inline-flex items-center gap-2 border-b pb-1 text-sm font-semibold"
						>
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
			className="relative mt-16 mb-4 overflow-hidden rounded-[1.75rem] bg-[#6558f5] p-6 text-white sm:mt-20 sm:p-10 lg:p-14"
		>
			<div className="pointer-events-none absolute top-8 right-8 hidden font-mono text-[0.6rem] tracking-[0.2em] text-white uppercase lg:block">
				Veli modu / 02
			</div>
			<div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
				<Reveal>
					<p className="font-mono text-[0.62rem] tracking-[0.18em] text-white uppercase">
						Sonuçlar, tahmin değil.
					</p>
					<h2
						id="home-veliler"
						className="mt-4 max-w-xl text-3xl leading-[1.04] font-semibold tracking-[-0.05em] text-balance sm:text-4xl"
					>
						Çocuğunuz nerede eksik, birlikte görün.
					</h2>
					<p className="mt-5 max-w-lg leading-relaxed text-white">
						Ücretsiz deneme çözüldükten sonra konu bazlı analiz hazırlanır. Yanlış sorular,
						izlenmesi gereken dersler ve sıradaki adım tek bir raporda buluşur.
					</p>
					<div className="mt-8 flex flex-col gap-3 sm:flex-row">
						<Button
							asChild
							size="lg"
							className="bg-[#c9f66f] text-[#171a15] shadow-[0_4px_0_#4137ad] hover:bg-white hover:text-[#171a15]"
						>
							<Link href="/deneme-sinavlari">Ücretsiz deneme çöz</Link>
						</Button>
						<Button
							asChild
							size="lg"
							variant="outline"
							className="border-white/25 bg-transparent text-white shadow-none hover:border-white hover:bg-white/10 hover:text-white"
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
					className="rounded-2xl bg-[#fcfdf8] p-5 text-[#171a15] sm:p-7"
				>
					<figcaption className="flex items-center justify-between gap-4 border-b border-[#cfd5c7] pb-4">
						<div>
							<p className="font-mono text-[0.58rem] tracking-[0.14em] text-[#687160] uppercase">
								Örnek rapor
							</p>
							<p className="mt-1 text-lg font-bold tracking-[-0.03em]">Konu bazlı başarı</p>
						</div>
						<ArrowUpRight className="size-5 text-[#6558f5]" aria-hidden="true" />
					</figcaption>
					<ul className="mt-5 space-y-5">
						{sample.map((konu) => (
							<li key={konu.ad}>
								<div className="mb-2 flex justify-between text-sm font-medium">
									<span>{konu.ad}</span>
									<span className="font-mono text-xs">%{konu.oran}</span>
								</div>
								<MeterBar
									value={konu.oran}
									className={
										konu.oran >= 75
											? "bg-[#8fbd46]"
											: konu.oran >= 50
												? "bg-[#6558f5]"
												: "bg-[#ff795b]"
									}
								/>
							</li>
						))}
					</ul>
					<div className="mt-6 border-l-2 border-[#c9f66f] bg-[#e9ece3] p-4 text-sm leading-relaxed">
						“Önce kareköklü ifadelere odaklanalım. Ardından sadeleştirme videosunu birlikte
						izleyelim.”
					</div>
					<a
						href="/ornek-deneme-raporu.pdf"
						target="_blank"
						rel="noopener noreferrer"
						className="mt-5 inline-flex items-center gap-2 border-b border-[#171a15] pb-1 text-sm font-semibold"
					>
						Örnek PDF raporu inceleyin <ArrowUpRight className="size-4" aria-hidden="true" />
					</a>
				</Reveal>
			</div>
		</section>
	);
}
