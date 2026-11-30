import { ArrowRight, ClipboardCheck, FileBarChart, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ProgramList } from "@/components/features/programlar/program-list";
import { Reveal } from "@/components/motion/reveal";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { bugun, getProgramlar, getProgramlarSayfasi } from "@/lib/programlar";

const PAGE_URL = `${process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud"}/programlar`;

export const metadata: Metadata = {
	title: "Grup Dersleri ve Programlar | KetaLearn",
	description:
		"LGS, TYT ve AYT için 4–6 kişilik grup dersleri, paketler ve kamplar. Ücretsiz deneme ve raporla size uygun grubu seçin.",
	alternates: { canonical: PAGE_URL },
	openGraph: {
		title: "Grup Dersleri ve Programlar | KetaLearn",
		description: "LGS, TYT ve AYT için 4–6 kişilik grup dersleri. Önce ücretsiz deneme ve rapor.",
		url: PAGE_URL,
		siteName: "KetaLearn",
		locale: "tr_TR",
		type: "website",
	},
};

const programlarId = "programlar";

const adimlar = [
	{
		icon: ClipboardCheck,
		title: "Ücretsiz denemeyi çözün",
		text: "Evden, kayıt olmadan. Bitirince netinizi hemen görürsünüz.",
	},
	{
		icon: FileBarChart,
		title: "Raporu alın",
		text: "Konu konu güçlü ve eksik yanlar, nereden başlamanız gerektiği.",
	},
	{
		icon: Users,
		title: "Grubunuza yerleşin",
		text: "Rapora göre aynı seviyedeki 4–6 öğrenciyle aynı gruba alınırsınız.",
	},
];

export default async function ProgramlarPage() {
	const [programlar, sayfa] = await Promise.all([getProgramlar(), getProgramlarSayfasi()]);

	return (
		<>
			<PageHeader
				title={sayfa.baslik}
				description={sayfa.aciklama}
				actions={
					<>
						<Button asChild size="lg" variant="glow" className="rounded-xl">
							<Link href={sayfa.denemeLinki}>
								{sayfa.denemeButonYazisi}
								<ArrowRight className="size-4" aria-hidden="true" />
							</Link>
						</Button>
						<Button asChild size="lg" variant="outline" className="rounded-xl">
							<a href={`#${programlarId}`}>Programları gör</a>
						</Button>
					</>
				}
			/>

			{/* Deneme → rapor → grup */}
			<section aria-labelledby="deneme-title" className="bg-card rounded-2xl border p-6 sm:p-8">
				<h2 id="deneme-title" className="font-display text-xl font-bold sm:text-2xl">
					{sayfa.denemeBaslik}
				</h2>
				<p className="text-muted-foreground mt-2 max-w-3xl leading-relaxed">{sayfa.denemeMetni}</p>
				<ol className="mt-6 grid gap-3 md:grid-cols-3">
					{adimlar.map((adim, i) => (
						<li key={adim.title} className="bg-background flex gap-4 rounded-xl border p-4">
							<span className="bg-secondary text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
								<adim.icon className="size-5" aria-hidden="true" />
							</span>
							<span className="flex flex-col gap-0.5">
								<span className="font-semibold">
									{i + 1}. {adim.title}
								</span>
								<span className="text-muted-foreground text-sm leading-relaxed">{adim.text}</span>
							</span>
						</li>
					))}
				</ol>
			</section>

			{/* Programs */}
			<section
				id={programlarId}
				aria-labelledby="programlar-title"
				className="mt-12 scroll-mt-24 sm:mt-16"
			>
				<p className="eyebrow">Grup dersleri</p>
				<h2 id="programlar-title" className="section-title mt-3 mb-6 sm:text-4xl">
					Programlar ve fiyatlar
				</h2>
				<ProgramList programlar={programlar} telefon={sayfa.telefon} tarih={bugun()} />
				<p className="text-muted-foreground mt-4 text-xs">
					Aylık fiyatlarda bir ay 4 hafta sayılır. Kamp fiyatları belirtilen süre için tek
					seferliktir.
				</p>
			</section>

			{/* Private lessons tier */}
			<Reveal className="mt-12 sm:mt-16" amount={0.3}>
				<section className="border-sidebar-border bg-sidebar text-sidebar-foreground rounded-2xl border px-6 py-10 sm:px-10">
					<div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
						<div>
							<p className="text-accent font-mono text-[0.62rem] tracking-[0.18em] uppercase">
								Özel ders
							</p>
							<h2 className="mt-3 max-w-2xl text-2xl font-semibold tracking-[-0.04em] text-balance sm:text-3xl">
								{sayfa.ozelDersBaslik}
							</h2>
							<p className="text-sidebar-foreground/70 mt-3 max-w-xl leading-relaxed">
								{sayfa.ozelDersMetni}
							</p>
						</div>
						<Button asChild size="lg" variant="glow" className="w-full shrink-0 sm:w-auto">
							<Link href="/ozel-ders">
								Öğretmenleri gör
								<ArrowRight className="size-4" aria-hidden="true" />
							</Link>
						</Button>
					</div>
				</section>
			</Reveal>

			{/* FAQ */}
			{sayfa.sss.length > 0 && (
				<section aria-labelledby="sss-title" className="mt-12 sm:mt-16">
					<h2 id="sss-title" className="section-title mb-6 sm:text-3xl">
						Sık sorulan sorular
					</h2>
					<div className="flex flex-col gap-3">
						{sayfa.sss.map((item) => (
							<details key={item.soru} className="bg-card group rounded-xl border p-5">
								<summary className="cursor-pointer font-semibold">{item.soru}</summary>
								<p className="text-muted-foreground mt-3 leading-relaxed whitespace-pre-line">
									{item.cevap}
								</p>
							</details>
						))}
					</div>
				</section>
			)}
		</>
	);
}
