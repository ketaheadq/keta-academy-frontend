import { ArrowDown, ArrowRight, GraduationCap, MessageCircle, Search } from "lucide-react";
import type { Metadata } from "next";
import TutoringContent from "@/components/features/tutoring/tutoring-content";
import { Reveal } from "@/components/motion/reveal";
import { PageHeader } from "@/components/shared/page-header";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";
import ScrollToSectionButton from "@/components/ui/scroll-to-section-button";
import { generateTutoringStructuredData } from "@/lib/seo";
import { getContactPage, getTutoringProfiles, getTutorRatingSummaries } from "@/lib/strapi";

const PAGE_URL = `${process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud"}/ozel-ders`;

export const metadata: Metadata = {
	title: "Özel Ders | KetaLearn",
	description:
		"Alanında uzman öğretmenlerle birebir özel ders alın. Hedeflerinize özel, kişiselleştirilmiş öğrenme deneyimi.",
	alternates: { canonical: PAGE_URL },
	openGraph: {
		title: "Özel Ders | KetaLearn",
		description: "Alanında uzman öğretmenlerle birebir özel ders alın.",
		url: PAGE_URL,
		siteName: "KetaLearn",
		locale: "tr_TR",
		type: "website",
	},
};

const howItWorksId = "nasil-calisir";
/** Anchor of the tutor list (TutoringContent). A plain <a>, not next/link: Link swallows a
 * same-page hash link when the hash is already in the URL, so the button did nothing. */
const tutorsId = "ogretmenler";

const heroNotes = [
	{ value: "Birebir", label: "Öğrenme modeli" },
	{ value: "Uzman", label: "Eğitmenler" },
	{ value: "Kişisel", label: "Çalışma programı" },
	{ value: "Ücretsiz", label: "Deneme dersi" },
];

const steps = [
	{
		number: "01",
		title: "Öğretmeni Seç",
		description:
			"Öğretmen profillerini, verdiği dersleri ve öğrenci değerlendirmelerini inceleyin.",
		icon: Search,
		iconClassName: "bg-accent text-accent-foreground",
	},
	{
		number: "02",
		title: "WhatsApp'tan Yaz",
		description: "Öğretmene WhatsApp'tan yazın ya da arayın; hedefinizi ve uygun saatleri konuşun.",
		icon: MessageCircle,
		iconClassName: "bg-electric text-white dark:text-[#171a15]",
	},
	{
		number: "03",
		title: "Deneme Dersiyle Başla",
		description: "Ücretsiz deneme dersinde seviyenizi belirleyin, size özel programla devam edin.",
		icon: GraduationCap,
		iconClassName: "bg-primary text-primary-foreground",
	},
];

export default async function TutoringPage() {
	const [tutoringProfiles, ratings, contactPage] = await Promise.all([
		getTutoringProfiles(),
		getTutorRatingSummaries(),
		getContactPage().catch(() => null),
	]);

	const structuredData = generateTutoringStructuredData(tutoringProfiles, PAGE_URL);

	return (
		<>
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{
					__html: JSON.stringify(structuredData).replace(/</g, String.raw`\u003c`),
				}}
			/>

			<PageHeader
				eyebrow="Birebir eğitim / Özel ders"
				title={
					<>
						Uzman öğretmenlerle, <span className="text-electric">size özel bir yol.</span>
					</>
				}
				description="Alanında uzman öğretmenlerle hedeflerinize özel ders alın. Kişiselleştirilmiş bir öğrenme deneyimi ile potansiyelinizi zirveye taşıyın."
			/>

			<aside
				aria-labelledby="tutoring-plan-title"
				className="border-sidebar-border bg-sidebar text-sidebar-foreground grid overflow-hidden rounded-2xl border lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]"
			>
				<div className="p-6 sm:p-8 lg:p-10">
					<div className="flex items-center justify-between gap-4">
						<p className="text-sidebar-foreground/60 font-mono text-[0.62rem] tracking-[0.18em] uppercase">
							KetaLearn / Birebir eğitim
						</p>
						<BrandMark className="size-10" />
					</div>
					<h2
						id="tutoring-plan-title"
						className="mt-10 max-w-xl text-3xl leading-tight font-semibold tracking-[-0.05em] text-balance sm:text-4xl"
					>
						Hedefiniz için <span className="text-accent">size özel</span> bir program.
					</h2>
					<p className="text-sidebar-foreground/70 mt-4 max-w-xl text-sm leading-relaxed sm:text-base">
						Öğretmeninizi seçin, ücretsiz deneme dersinizi planlayın ve farkı yaşayın.
					</p>
					<div className="mt-8 flex flex-col gap-3 sm:flex-row">
						<Button
							asChild
							size="lg"
							className="bg-accent text-accent-foreground hover:bg-accent/90 w-full shadow-[0_3px_0_var(--color-sidebar-border)] sm:w-auto"
						>
							<a href={`#${tutorsId}`}>
								Hemen Başla
								<ArrowRight className="size-4" aria-hidden="true" />
							</a>
						</Button>
						<ScrollToSectionButton
							sectionId={howItWorksId}
							className="border-sidebar-border bg-sidebar-accent text-sidebar-foreground hover:border-accent hover:bg-accent hover:text-accent-foreground h-12 w-full rounded-xl px-6 sm:w-auto"
						>
							<ArrowDown className="size-4" aria-hidden="true" />
							Nasıl Çalışır?
						</ScrollToSectionButton>
					</div>
				</div>

				<div className="border-sidebar-border grid grid-cols-2 border-t lg:border-t-0 lg:border-l">
					{heroNotes.map((note, index) => (
						<div
							key={note.label}
							className={`flex min-h-36 flex-col justify-between gap-6 p-5 sm:p-6 ${
								index % 2 === 0 ? "border-sidebar-border border-r" : ""
							} ${index < 2 ? "border-sidebar-border border-b" : ""}`}
						>
							<span
								aria-hidden="true"
								className="text-sidebar-foreground/60 font-mono text-[0.62rem] tracking-[0.16em]"
							>
								{String(index + 1).padStart(2, "0")}
							</span>
							<div>
								<p className="text-xl font-semibold tracking-[-0.035em]">{note.value}</p>
								<p className="text-sidebar-foreground/60 mt-1 text-xs leading-relaxed">
									{note.label}
								</p>
							</div>
						</div>
					))}
				</div>
			</aside>

			{/* Interactive Content */}
			<div className="-mx-4 sm:-mx-6 lg:-mx-8">
				<TutoringContent
					data={tutoringProfiles}
					ratings={ratings}
					fallbackPhone={contactPage?.phone}
				/>
			</div>

			{/* How It Works Section */}
			<section
				id={howItWorksId}
				aria-labelledby="how-it-works-title"
				className="border-border scroll-mt-24 border-t py-16 sm:py-24"
			>
				<div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-end">
					<div>
						<p className="eyebrow">Nasıl çalışır / 03 adım</p>
						<h2 id="how-it-works-title" className="section-title mt-3 max-w-xl sm:text-4xl">
							Geleceğinizi 3 Adımda Planlayın
						</h2>
					</div>
					<p className="text-muted-foreground max-w-xl text-base leading-relaxed sm:text-lg lg:justify-self-end">
						Öğrenme yolculuğunuzu başlatmak hiç bu kadar kolay olmamıştı
					</p>
				</div>

				<ol className="mt-10 grid gap-4 sm:mt-12 md:grid-cols-3">
					{steps.map((step, index) => (
						<Reveal
							as="li"
							key={step.number}
							delay={index * 0.06}
							className="group bg-card border-border hover:border-primary/40 flex h-full flex-col rounded-2xl border p-6 transition-[transform,border-color] duration-300 ease-out hover:-translate-y-1 sm:p-8"
						>
							<div className="flex items-start justify-between gap-4">
								<span
									aria-hidden="true"
									className="text-muted-foreground/35 font-mono text-4xl font-medium tracking-[-0.06em]"
								>
									{step.number}
								</span>
								<span
									className={`flex size-11 items-center justify-center rounded-xl ${step.iconClassName}`}
								>
									<step.icon className="size-5" aria-hidden="true" />
								</span>
							</div>
							<h3 className="mt-8 text-xl font-semibold tracking-[-0.035em] sm:text-2xl">
								{step.title}
							</h3>
							<p className="text-muted-foreground mt-3 text-sm leading-relaxed sm:text-base">
								{step.description}
							</p>
						</Reveal>
					))}
				</ol>
			</section>

			{/* CTA Section */}
			<Reveal className="mt-16 sm:mt-20" amount={0.3}>
				<section className="border-sidebar-border bg-sidebar text-sidebar-foreground rounded-2xl border px-6 py-10 sm:px-10 sm:py-12 lg:px-12">
					<div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
						<div>
							<p className="text-accent font-mono text-[0.62rem] tracking-[0.18em] uppercase">
								Ücretsiz deneme dersi
							</p>
							<h2 className="mt-4 max-w-3xl text-3xl leading-tight font-semibold tracking-[-0.05em] text-balance sm:text-4xl lg:text-5xl">
								Geleceğiniz için ilk adımı bugün atın.
							</h2>
							<p className="text-sidebar-foreground/70 mt-4 max-w-xl text-base leading-relaxed">
								Öğretmeninizi seçin, ücretsiz deneme dersinizi planlayın ve farkı yaşayın.
							</p>
						</div>
						<Button
							asChild
							size="lg"
							className="bg-accent text-accent-foreground hover:bg-accent/90 w-full shrink-0 shadow-[0_3px_0_var(--color-sidebar-border)] sm:w-auto"
						>
							<a href={`#${tutorsId}`}>
								Öğretmenleri Gör
								<ArrowRight className="size-4" aria-hidden="true" />
							</a>
						</Button>
					</div>
				</section>
			</Reveal>
		</>
	);
}
