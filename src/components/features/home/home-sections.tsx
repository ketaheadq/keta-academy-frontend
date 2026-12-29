import {
	ArrowRight,
	ArrowUpRight,
	ClipboardList,
	type LucideIcon,
	MessageCircle,
	PencilLine,
	Target,
} from "lucide-react";
import Link from "next/link";
import { DenemeCard } from "@/components/features/deneme/deneme-card";
import { MeterBar } from "@/components/motion/meter-bar";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { SectionHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import type { BlogSummary } from "@/lib/blog";
import type { DenemeSummary } from "@/lib/deneme";
import { sinifLabel, YAZILI_BASE_PATH, type Yazili, yaziliLabel, yaziliPath } from "@/lib/yazili";

/** What happens after a student opens a deneme; every step is something the runner really does. */
const DENEME_ADIMLARI: { icon: LucideIcon; baslik: string; metin: string }[] = [
	{
		icon: PencilLine,
		baslik: "Süreyle çöz",
		metin: "Kayıt olmadan başla. Süre, sen başla dediğinde işler.",
	},
	{
		icon: ClipboardList,
		baslik: "Netini hemen gör",
		metin: "Bitirdiğin an netin, cevaplar ve konu konu başarın ekranda.",
	},
	{
		icon: Target,
		baslik: "Eksiğini kapat",
		metin: "Eksik konuların için izlemen gereken dersler listelenir.",
	},
];

const seeAllArrow = (
	<ArrowRight
		className="size-4 transition-transform group-hover:translate-x-1"
		aria-hidden="true"
	/>
);

export function HomeDenemeler({ denemeler }: Readonly<{ denemeler: DenemeSummary[] }>) {
	if (!denemeler.length) return null;
	const shown = denemeler.slice(0, 3);
	// The "all exams" tile fills the grid: it takes a full row when it would otherwise sit alone.
	const tileSpansRow = shown.length % 2 === 0;
	return (
		<section aria-labelledby="home-denemeler" className="mt-4 sm:mt-6">
			<div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)] lg:gap-14">
				<Reveal>
					<SectionHeader
						id="home-denemeler"
						eyebrow="Deneme sınavları"
						title="Hazır olduğunda, sınava gir."
						description="LGS ve okul sınavlarına göre hazırlanmış denemeler. Hepsi ücretsiz."
						className="mb-8 sm:mb-8"
					/>
					<ol className="space-y-5">
						{DENEME_ADIMLARI.map((adim, index) => (
							<li key={adim.baslik} className="flex gap-4">
								<span className="bg-primary/10 text-primary pop-in-scroll relative flex size-11 shrink-0 items-center justify-center rounded-2xl">
									<adim.icon className="size-5" aria-hidden="true" />
									<span className="bg-accent text-accent-foreground absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full text-[0.7rem] font-bold">
										{index + 1}
									</span>
								</span>
								<span className="flex flex-col pt-0.5">
									<span className="font-display font-bold tracking-[-0.01em]">{adim.baslik}</span>
									<span className="text-muted-foreground text-sm leading-relaxed">
										{adim.metin}
									</span>
								</span>
							</li>
						))}
					</ol>
				</Reveal>
				<RevealGroup className="grid content-start gap-4 sm:grid-cols-2">
					{shown.map((deneme) => (
						<RevealItem key={deneme.documentId}>
							<DenemeCard deneme={deneme} />
						</RevealItem>
					))}
					<RevealItem className={tileSpansRow ? "sm:col-span-2" : undefined}>
						<Link
							href="/deneme-sinavlari"
							className="group border-primary/30 bg-primary/[0.04] hover:border-primary hover:bg-primary/[0.07] flex h-full min-h-40 flex-col justify-between gap-6 rounded-3xl border border-dashed p-6 transition-colors"
						>
							<span className="bg-primary text-primary-foreground wiggle flex size-11 items-center justify-center rounded-2xl">
								<ClipboardList className="size-5" aria-hidden="true" />
							</span>
							<span>
								<span className="font-display block text-lg font-bold tracking-[-0.02em]">
									Tüm denemeler
								</span>
								<span className="text-primary mt-1 inline-flex items-center gap-1.5 text-sm font-semibold">
									Sınıfına uygun olanı seç {seeAllArrow}
								</span>
							</span>
						</Link>
					</RevealItem>
				</RevealGroup>
			</div>
		</section>
	);
}

/** Links to the maths page of the yazılı students are preparing for now, one per grade. */
export function HomeYazililar({ yazililar }: Readonly<{ yazililar: Yazili[] }>) {
	if (!yazililar.length) return null;
	return (
		<section aria-labelledby="home-yazililar" className="mt-20 sm:mt-28">
			<SectionHeader
				id="home-yazililar"
				eyebrow="Yazılı hazırlık"
				title={`${yaziliLabel(yazililar[0])} soruları`}
				description="Sınıfını seç, matematik yazılısına kayıt olmadan ücretsiz hazırlan."
			/>
			<ul className="flex flex-wrap gap-2">
				{yazililar.map((yazili) => (
					<li key={yaziliPath(yazili)}>
						<Link
							href={yaziliPath(yazili)}
							className="border-border hover:bg-secondary inline-flex rounded-full border px-4 py-2 text-sm font-medium transition-colors"
						>
							{sinifLabel(yazili.sinif)} {yazili.ders}
						</Link>
					</li>
				))}
				<li>
					<Link
						href={YAZILI_BASE_PATH}
						className="text-primary group inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold"
					>
						Tüm dersler {seeAllArrow}
					</Link>
				</li>
			</ul>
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
			className="bg-card relative mt-20 mb-4 overflow-hidden rounded-[2rem] border p-6 shadow-[var(--shadow-float)] sm:mt-28 sm:rounded-[2.5rem] sm:p-10 lg:p-14"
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
							Örnek yorum
						</span>
						<span>“Önce kareköklü ifadelere odaklan. Ardından sadeleştirme videosunu izle.”</span>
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

/**
 * Plain links to the guides, in the server HTML: the navbar only reaches them through a menu,
 * so this is how the home page passes its weight on to them.
 */
export function HomeRehberler({ posts }: Readonly<{ posts: BlogSummary[] }>) {
	if (!posts.length) return null;
	return (
		<section aria-labelledby="home-rehberler" className="mt-20 sm:mt-28">
			<SectionHeader
				id="home-rehberler"
				eyebrow="Rehberler"
				title="Popüler rehberler"
				description="LGS, YKS ve okul sınavlarına hazırlanırken en çok okunan yazılar."
				action={
					<Button asChild variant="outline" className="group rounded-xl shadow-none">
						<Link href="/sayfalar">Tüm yazılar {seeAllArrow}</Link>
					</Button>
				}
			/>
			<ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
				{posts.map((post) => (
					<li key={post.id}>
						<Link
							href={post.href}
							className="bg-card hover:border-primary group flex h-full flex-col justify-between gap-4 rounded-2xl border p-5 transition-colors"
						>
							<span>
								{post.category && (
									<span className="text-primary mb-2 block text-xs font-semibold tracking-[0.08em] uppercase">
										{post.category}
									</span>
								)}
								<span className="font-display block text-base leading-snug font-bold tracking-[-0.02em] text-balance">
									{post.title}
								</span>
							</span>
							<span className="text-muted-foreground group-hover:text-primary flex items-center gap-1.5 text-sm font-medium transition-colors">
								{post.minutes} dk okuma
								<ArrowUpRight className="size-4" aria-hidden="true" />
							</span>
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}
