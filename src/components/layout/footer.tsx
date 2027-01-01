import { ArrowRight, GraduationCap, type LucideIcon, UsersRound } from "lucide-react";
import Link from "next/link";
import { HideOnDenemeler } from "@/components/layout/hide-on-denemeler";
import { FlyingText } from "@/components/motion/flying-text";
import { CookiePreferencesButton } from "@/components/shared/feedback/cookie-preferences-button";
import { InstagramIcon, YoutubeIcon } from "@/components/ui/brand-icons";
import { getSettings } from "@/lib/content";
import { readOr } from "@/lib/content-cache";
import { SOCIAL_LINKS } from "@/lib/social-links";
import { cn } from "@/lib/utils";

interface Kitle {
	id: string;
	baslik: string;
	Icon: LucideIcon;
	/** Colours are fixed: the block is the same blue in both themes. */
	cardClass: string;
	iconClass: string;
	rowClass: string;
	links: { name: string; href: string }[];
}

/** What each of the two visitors comes for, in their own words. */
const KITLELER: Kitle[] = [
	{
		id: "footer-ogrenci",
		baslik: "Öğrenciyim",
		Icon: GraduationCap,
		cardClass: "bg-white text-[#0f172a] [--color-ring:#2952e3]",
		iconClass: "bg-[#dbe4ff] text-[#2952e3]",
		rowClass: "border-[#d8deea] hover:text-[#2952e3]",
		links: [
			{ name: "Yazılıya hazırlan", href: "/yazili-sorulari" },
			{ name: "Ders izle", href: "/dersler" },
			{ name: "Netimi hesapla", href: "/hesaplama" },
			{ name: "Takdir alıyor muyum?", href: "/hesaplama/takdir-tesekkur-hesaplama" },
		],
	},
	{
		id: "footer-veli",
		baslik: "Veliyim",
		Icon: UsersRound,
		cardClass: "bg-[#0b1120] text-white",
		iconClass: "bg-[#fbbf24] text-[#0f172a]",
		rowClass: "border-[#2b3955] hover:text-[#fbbf24]",
		links: [
			{ name: "Örnek raporu gör", href: "/ornek-deneme-raporu.pdf" },
			{ name: "LGS puanı ve lise tahmini", href: "/hesaplama/lgs-puan-hesaplama" },
			{ name: "Özel ders öğretmenleri", href: "/ozel-ders" },
			{ name: "Bize ulaş", href: "/iletisim" },
		],
	},
];

const altLinks = [
	{ name: "Tüm sayfalar", href: "/blog" },
	{ name: "Sıkça Sorulan Sorular", href: "/sikca-sorulan-sorular" },
	{ name: "Gizlilik Politikası", href: "/gizlilik-politikasi" },
	{ name: "Hizmet Şartları", href: "/hizmet-sartlari" },
];

const altLinkClass =
	"inline-flex min-h-10 items-center text-sm text-white/85 transition-colors hover:text-white";

const socialClass =
	"wiggle-host flex size-14 items-center justify-center rounded-full bg-white transition-[translate,scale] duration-200 hover:-translate-y-1 active:scale-90";

/**
 * The closing block of every page, in the brand's blue: the exam call, then one card for
 * students and one for parents. On the exam pages the call is hidden.
 */
export default async function Footer() {
	const settings = await readOr(getSettings(), null);

	return (
		<footer className="mt-6 rounded-t-[2rem] bg-[#2952e3] text-white [--color-ring:#ffffff] sm:rounded-t-[3rem]">
			<div className="mx-auto w-full max-w-[1440px] px-4 pt-8 pb-6 sm:px-6 sm:pt-14 lg:px-10">
				<HideOnDenemeler>
					<section
						aria-labelledby="footer-cta"
						className="mb-8 flex flex-col gap-6 px-2 pt-2 sm:mb-12 lg:flex-row lg:items-end lg:justify-between"
					>
						<h2
							id="footer-cta"
							className="font-display max-w-[13ch] text-[clamp(2.4rem,6vw,5rem)] leading-none font-extrabold tracking-[-0.05em]"
						>
							<FlyingText text="Bugün bir deneme çöz, eksiğini gör." />
						</h2>
						<div className="flex flex-col items-start gap-5 lg:max-w-xs">
							<p className="text-base leading-relaxed text-white/90 sm:text-lg">
								Ücretsiz, kayıt gerekmez. Bitirince netin ve konu raporun hemen hazır.
							</p>
							<Link
								href="/deneme-sinavlari"
								className="group inline-flex h-14 items-center gap-4 rounded-full bg-[#fbbf24] pr-2 pl-6 text-base font-bold text-[#0f172a] transition-[scale,background-color] duration-200 hover:scale-105 hover:bg-white active:scale-95"
							>
								<span>Denemeye başla</span>
								<span className="grid size-10 place-items-center rounded-full bg-[#0f172a] text-white">
									<ArrowRight
										className="size-5 transition-transform duration-300 group-hover:translate-x-0.5"
										aria-hidden="true"
									/>
								</span>
							</Link>
						</div>
					</section>
				</HideOnDenemeler>

				<div className="grid gap-4 md:grid-cols-2">
					{KITLELER.map(({ id, baslik, Icon, cardClass, iconClass, rowClass, links }) => (
						<nav
							key={id}
							aria-labelledby={id}
							className={cn("wiggle-host rounded-3xl p-5 sm:p-8 lg:rounded-[2rem]", cardClass)}
						>
							<h2
								id={id}
								className="font-display flex items-center gap-3 text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl"
							>
								<span
									className={cn("wiggle grid size-12 place-items-center rounded-full", iconClass)}
								>
									<Icon className="size-6" aria-hidden="true" />
								</span>
								{baslik}
							</h2>
							<ul className="mt-5">
								{links.map((link) => (
									<li key={link.href}>
										<Link
											href={link.href}
											className={cn(
												"group flex min-h-12 items-center justify-between gap-3 border-t font-semibold transition-colors sm:min-h-14 sm:text-lg",
												rowClass,
											)}
										>
											{link.name}
											<ArrowRight
												className="size-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1"
												aria-hidden="true"
											/>
										</Link>
									</li>
								))}
							</ul>
						</nav>
					))}
				</div>

				<div className="mt-10 grid gap-x-12 gap-y-5 px-2 md:grid-cols-[1fr_1fr_auto] md:items-start">
					<p className="font-display max-w-md text-lg leading-snug font-semibold tracking-[-0.02em]">
						5–12. sınıf öğrencileri için ücretsiz konu anlatımları, deneme sınavları ve konu bazlı
						raporlar.
					</p>
					<p className="max-w-md text-sm leading-relaxed text-white/85">
						KetaLearn ücretsizdir; sitede hiçbir şey için ödeme alınmaz. Özel dersi, sitede
						listelenen bağımsız öğretmenler kendi ücretleriyle verir.
					</p>
					<div className="flex gap-3">
						<Link
							href={SOCIAL_LINKS.instagram}
							aria-label="KetaLearn Instagram sayfası (yeni sekmede açılır)"
							className={socialClass}
							target="_blank"
							rel="noopener noreferrer"
						>
							<InstagramIcon className="wiggle size-8" />
						</Link>
						<Link
							href={SOCIAL_LINKS.youtube}
							aria-label="KetaLearn YouTube kanalı (yeni sekmede açılır)"
							className={socialClass}
							target="_blank"
							rel="noopener noreferrer"
						>
							<YoutubeIcon className="wiggle size-9" />
						</Link>
					</div>
				</div>

				<div className="mt-8 flex flex-col gap-x-8 gap-y-3 border-t border-white/25 px-2 pt-5 lg:flex-row lg:items-center lg:justify-between">
					<p className="text-sm text-white/85">
						© {new Date().getFullYear()} {settings?.siteName ?? "KetaLearn"}. Tüm hakları saklıdır.
					</p>
					<nav aria-label="Site ve yasal bilgiler">
						<ul className="flex flex-wrap gap-x-5">
							{altLinks.map((link) => (
								<li key={link.href}>
									<Link href={link.href} className={altLinkClass}>
										{link.name}
									</Link>
								</li>
							))}
							<li>
								<CookiePreferencesButton className={cn(altLinkClass, "cursor-pointer")} />
							</li>
						</ul>
					</nav>
				</div>
			</div>
		</footer>
	);
}
