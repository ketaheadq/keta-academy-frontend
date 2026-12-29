import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { HideOnDenemeler } from "@/components/layout/hide-on-denemeler";
import { CookiePreferencesButton } from "@/components/shared/feedback/cookie-preferences-button";
import { InstagramIcon, YoutubeIcon } from "@/components/ui/brand-icons";
import { getSettings } from "@/lib/content";
import { SOCIAL_LINKS } from "@/lib/social-links";

const linkGroups = [
	{
		title: "Öğren",
		links: [
			{ name: "Dersler", href: "/kurslar" },
			{ name: "Denemeler", href: "/deneme-sinavlari" },
			{ name: "Yazılı Soruları", href: "/yazili-sorulari" },
			{ name: "Hesaplama Araçları", href: "/hesaplama" },
			{ name: "Özel Ders", href: "/ozel-ders" },
		],
	},
	{
		title: "Keşfet",
		links: [
			{ name: "Tüm sayfalar", href: "/sayfalar" },
			{ name: "Sıkça Sorulan Sorular", href: "/sikca-sorulan-sorular" },
			{ name: "İletişim", href: "/iletisim" },
		],
	},
];

const legalLinks = [
	{ name: "Gizlilik Politikası", href: "/gizlilik-politikasi" },
	{ name: "Hizmet Şartları", href: "/hizmet-sartlari" },
];

const socialClass =
	"flex size-12 items-center justify-center rounded-full border border-white/25 transition-colors hover:border-white hover:bg-white hover:text-[#2952e3]";

const legalClass =
	"inline-flex min-h-10 items-center text-sm text-white/85 transition-colors hover:text-white";

/**
 * The closing block of every page: one slab in the brand's blue, the same in both themes, that
 * ends on the site's name set as wide as the screen, with the amber dot of the logo.
 */
export default async function Footer() {
	const settings = await getSettings().catch(() => ({ siteName: "KetaLearn" }));

	return (
		<footer className="relative mt-6 overflow-hidden rounded-t-[2rem] bg-linear-to-b from-[#2952e3] to-[#1a36a6] text-white [--color-ring:#ffffff] sm:rounded-t-[3rem]">
			<div className="mx-auto w-full max-w-[1440px] px-5 pt-14 sm:px-8 sm:pt-20 lg:px-14">
				<HideOnDenemeler>
					<section
						aria-labelledby="footer-cta"
						className="mb-14 flex flex-col gap-8 border-b border-white/20 pb-14 sm:mb-16 sm:pb-20 lg:flex-row lg:items-end lg:justify-between"
					>
						<h2
							id="footer-cta"
							className="font-display max-w-[13ch] text-[clamp(2.6rem,7vw,6rem)] leading-[0.98] font-extrabold tracking-[-0.05em]"
						>
							Bugün bir deneme çöz, eksiğini gör.
						</h2>
						<div className="flex flex-col items-start gap-6 lg:max-w-xs lg:pb-2">
							<p className="text-lg leading-relaxed text-white/90">
								Ücretsiz, kayıt gerekmez. Bitirince netin hemen hazır.
							</p>
							<Link
								href="/deneme-sinavlari"
								className="group inline-flex h-16 items-center gap-4 rounded-full bg-[#fbbf24] pr-2.5 pl-7 text-lg font-bold text-[#0f172a] transition-colors hover:bg-white"
							>
								Denemeye başla
								<span className="grid size-11 place-items-center rounded-full bg-[#0f172a] text-white">
									<ArrowRight
										className="size-5 transition-transform duration-300 group-hover:-rotate-45"
										aria-hidden="true"
									/>
								</span>
							</Link>
						</div>
					</section>
				</HideOnDenemeler>

				<div className="grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
					<div className="flex flex-col items-start gap-6">
						<p className="font-display max-w-md text-xl leading-snug font-semibold tracking-[-0.02em] text-balance sm:text-2xl">
							5–12. sınıf öğrencileri için ücretsiz konu anlatımları, deneme sınavları ve konu bazlı
							raporlar.
						</p>
						<p className="max-w-md text-sm leading-relaxed text-white/85">
							KetaLearn ücretsizdir; sitede hiçbir şey için ödeme alınmaz. Özel dersi, sitede
							listelenen bağımsız öğretmenler kendi ücretleriyle verir.
						</p>
						<div className="flex gap-2">
							<Link
								href={SOCIAL_LINKS.instagram}
								aria-label="KetaLearn Instagram sayfası (yeni sekmede açılır)"
								className={socialClass}
								target="_blank"
								rel="noopener noreferrer"
							>
								<InstagramIcon className="size-5" />
							</Link>
							<Link
								href={SOCIAL_LINKS.youtube}
								aria-label="KetaLearn YouTube kanalı (yeni sekmede açılır)"
								className={socialClass}
								target="_blank"
								rel="noopener noreferrer"
							>
								<YoutubeIcon className="size-5" />
							</Link>
						</div>
					</div>

					<div className="grid grid-cols-2 gap-5 sm:gap-8">
						{linkGroups.map((group) => (
							<nav key={group.title} aria-labelledby={`footer-${group.title}`}>
								<h2
									id={`footer-${group.title}`}
									className="mb-2 text-sm font-semibold text-[#fcd34d]"
								>
									{group.title}
								</h2>
								<ul>
									{group.links.map((link) => (
										<li key={link.href}>
											<Link
												href={link.href}
												className="group font-display flex min-h-12 items-center justify-between gap-3 border-b border-white/15 py-2 leading-tight font-semibold tracking-[-0.02em] transition-colors hover:border-white sm:text-lg"
											>
												{link.name}
												<ArrowUpRight
													className="hidden size-5 shrink-0 text-white/60 transition duration-300 group-hover:rotate-45 group-hover:text-white sm:block"
													aria-hidden="true"
												/>
											</Link>
										</li>
									))}
								</ul>
							</nav>
						))}
					</div>
				</div>

				<div className="mt-14 flex flex-col gap-x-8 gap-y-2 md:flex-row md:items-center md:justify-between">
					<nav aria-label="Yasal" className="md:order-2">
						<ul className="flex flex-wrap gap-x-6">
							{legalLinks.map((link) => (
								<li key={link.href}>
									<Link href={link.href} className={legalClass}>
										{link.name}
									</Link>
								</li>
							))}
							<li>
								<CookiePreferencesButton className={`${legalClass} cursor-pointer`} />
							</li>
						</ul>
					</nav>
					<p className="text-sm text-white/85">
						© {new Date().getFullYear()} {settings.siteName}. Tüm hakları saklıdır.
					</p>
				</div>
			</div>

			{/* The name again, as a picture: the line above already says it to screen readers. */}
			<div
				aria-hidden="true"
				className="pointer-events-none mt-6 flex justify-center select-none sm:mt-10"
			>
				<span className="reveal font-display relative text-[20.4vw] leading-[0.95] font-extrabold tracking-[-0.06em] whitespace-nowrap">
					{settings.siteName}
					<span className="absolute top-[0.12em] -right-[0.13em] size-[0.15em] rounded-full bg-[#fbbf24]" />
				</span>
			</div>
		</footer>
	);
}
