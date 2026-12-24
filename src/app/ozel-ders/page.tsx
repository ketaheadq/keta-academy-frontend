import {
	ArrowDown,
	ArrowRight,
	Award,
	CalendarCheck,
	ClipboardCheck,
	Gift,
	GraduationCap,
	MessageCircle,
	Search,
	Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import TutoringContent from "@/components/features/tutoring/tutoring-content";
import { Reveal } from "@/components/motion/reveal";
import { MetaViewContent } from "@/components/shared/meta-pixel";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import ScrollToSectionButton from "@/components/ui/scroll-to-section-button";
import { getContactPage, getTutoringProfiles, getTutorRatingSummaries } from "@/lib/content";
import { generateTutoringStructuredData } from "@/lib/seo";

const PAGE_URL = `${process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud"}/ozel-ders`;

// No openGraph here: the root layout's share card and this title and description fill it.
export const metadata: Metadata = {
	title: "Online Birebir Özel Ders – İlk Ders Ücretsiz | KetaLearn",
	description:
		"Önce ücretsiz denemeyle eksik konuları bulun, sonra öğretmeninizle birebir online derste o konulara çalışın. İlk ders ücretsiz; WhatsApp'tan yazın.",
	alternates: { canonical: PAGE_URL },
};

const howItWorksId = "nasil-calisir";
/** Anchor of the tutor list (TutoringContent). A plain <a>, not next/link: Link swallows a
 * same-page hash link when the hash is already in the URL, so the button did nothing. */
const tutorsId = "ogretmenler";

const highlights = [
	{
		icon: Users,
		title: "Birebir ders",
		text: "Ders yalnızca sizinle; takıldığınız yeri hemen sorarsınız.",
	},
	{
		icon: Award,
		title: "Öğretmen profilleri",
		text: "Her profilde branş, deneyim ve verdiği dersler.",
	},
	{
		icon: CalendarCheck,
		title: "Rapora göre plan",
		text: "Deneme raporunuzu öğretmeninize gönderin; dersi eksik konulara göre planlasın.",
	},
	{
		icon: Gift,
		title: "Ücretsiz deneme dersi",
		text: "Öğretmenler ilk dersi ücretsiz veriyor; devam etmeye sonra siz karar verirsiniz.",
	},
];

const steps = [
	{
		number: "01",
		title: "Öğretmeni Seç",
		description: "Öğretmen profillerini ve verdiği dersleri inceleyin.",
		icon: Search,
		iconClassName: "bg-accent text-accent-foreground",
	},
	{
		number: "02",
		title: "WhatsApp'tan Yaz",
		description:
			"Öğretmene WhatsApp'tan yazın ya da arayın. Hedefinizi, ücreti ve ders saatlerini öğretmenle doğrudan kararlaştırın.",
		icon: MessageCircle,
		iconClassName: "bg-electric text-white dark:text-ink",
	},
	{
		number: "03",
		title: "Deneme Dersiyle Başla",
		description:
			"Öğretmen ilk dersi ücretsiz verir. Deneme raporunuz varsa gönderin; öğretmeniniz dersi eksik konulardan başlatabilir.",
		icon: GraduationCap,
		iconClassName: "bg-primary text-primary-foreground",
	},
];

/** Saving a member rating refreshes these pages right away; otherwise at most every hour. */
export const revalidate = 3600;

export default async function TutoringPage() {
	const [tutoringProfiles, ratings, contactPage] = await Promise.all([
		getTutoringProfiles(),
		getTutorRatingSummaries(),
		getContactPage().catch(() => null),
	]);

	const structuredData = generateTutoringStructuredData(tutoringProfiles, PAGE_URL);

	return (
		<>
			<MetaViewContent name="Özel ders" category="ozel_ders" />
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{
					__html: JSON.stringify(structuredData).replace(/</g, String.raw`\u003c`),
				}}
			/>

			<PageHeader
				title={
					<>
						Öğretmeninizle <span className="text-primary">birebir özel ders</span>
					</>
				}
				description="Öğretmeninizi seçin, ücretsiz deneme dersinizi planlayın, hedefinize göre çalışın."
				actions={
					<>
						<Button asChild size="lg" variant="glow" className="rounded-xl">
							<a href={`#${tutorsId}`}>
								Öğretmenleri gör
								<ArrowRight className="size-4" aria-hidden="true" />
							</a>
						</Button>
						<ScrollToSectionButton
							sectionId={howItWorksId}
							className="bg-card text-foreground hover:bg-secondary hover:border-primary/60 h-12 rounded-xl border px-6 shadow-none"
						>
							<ArrowDown className="size-4" aria-hidden="true" />
							Nasıl çalışır?
						</ScrollToSectionButton>
					</>
				}
			/>

			<ul aria-label="Özel derste neler var" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
				{highlights.map((item) => (
					<li
						key={item.title}
						className="bg-card flex flex-col items-start gap-3 rounded-2xl border p-4 sm:flex-row sm:gap-4 sm:p-5"
					>
						<span className="bg-secondary text-primary flex size-11 shrink-0 items-center justify-center rounded-xl">
							<item.icon className="size-5" aria-hidden="true" />
						</span>
						<span className="flex flex-col gap-1">
							<span className="font-display font-bold">{item.title}</span>
							{/* Titles only on phones, so the tutors are a short scroll away. */}
							<span className="text-muted-foreground hidden text-sm leading-relaxed sm:inline">
								{item.text}
							</span>
						</span>
					</li>
				))}
			</ul>

			{/* The order we recommend: measure first (free deneme), then teach the weak topics. */}
			<aside className="bg-secondary/60 mt-6 flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:p-6">
				<span className="bg-primary/10 text-primary flex size-11 shrink-0 items-center justify-center rounded-xl">
					<ClipboardCheck className="size-5" aria-hidden="true" />
				</span>
				<div className="min-w-0 flex-1">
					<p className="font-display font-bold">Önce ölçelim: hangi konuda eksik?</p>
					<p className="text-muted-foreground mt-1 text-sm leading-relaxed">
						Ücretsiz denemeyi kayıt olmadan çözün, konu konu raporu alın. Raporu öğretmeninize
						gönderirseniz ilk derse onunla hazırlanabilir.
					</p>
				</div>
				<Button asChild variant="outline" className="group shrink-0 rounded-xl shadow-none">
					<Link href="/deneme-sinavlari">
						Ücretsiz deneme çöz
						<ArrowRight
							className="size-4 transition-transform group-hover:translate-x-1"
							aria-hidden="true"
						/>
					</Link>
				</Button>
			</aside>

			{/* Interactive Content */}
			<div className="mt-10">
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
							3 adımda başlayın
						</h2>
					</div>
					<p className="text-muted-foreground max-w-xl text-base leading-relaxed sm:text-lg lg:justify-self-end">
						Eksik konuyu bulun, doğru öğretmenle kapatın.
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

				<p className="text-muted-foreground mt-8 max-w-3xl text-sm leading-relaxed">
					KetaLearn özel ders vermez; bağımsız öğretmenleri listeler ve sizi onlarla buluşturur.
					Ders ücretini her öğretmen kendisi belirler; ders saatini ve ödemeyi öğretmenle doğrudan
					kararlaştırırsınız. KetaLearn ne sizden ne de öğretmenden ücret ya da komisyon alır.
				</p>
			</section>

			{/* CTA Section */}
			<Reveal className="mt-16 sm:mt-20" amount={0.3}>
				<section className="border-sidebar-border bg-sidebar text-sidebar-foreground rounded-2xl border px-6 py-10 sm:px-10 sm:py-12 lg:px-12">
					<div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
						<div>
							<p className="dark:text-accent font-mono text-[0.62rem] tracking-[0.18em] text-amber-700 uppercase">
								Ücretsiz deneme dersi
							</p>
							<h2 className="mt-4 max-w-3xl text-3xl leading-tight font-semibold tracking-[-0.05em] text-balance sm:text-4xl lg:text-5xl">
								Geleceğiniz için ilk adımı bugün atın.
							</h2>
							<p className="text-sidebar-foreground/70 mt-4 max-w-xl text-base leading-relaxed">
								Öğretmeninizi seçin, ücretsiz deneme dersinizi planlayın ve farkı yaşayın.
							</p>
						</div>
						<Button asChild size="lg" variant="glow" className="w-full shrink-0 sm:w-auto">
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
