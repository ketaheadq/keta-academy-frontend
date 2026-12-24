import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { HideOnDenemeler } from "@/components/layout/hide-on-denemeler";
import { CookiePreferencesButton } from "@/components/shared/feedback/cookie-preferences-button";
import { InstagramIcon, YoutubeIcon } from "@/components/ui/brand-icons";
import { BrandMark } from "@/components/ui/brand-mark";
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
	"bg-card hover:border-primary hover:text-primary flex size-11 items-center justify-center rounded-full border transition-colors";

const linkClass =
	"text-muted-foreground hover:text-foreground inline-flex min-h-10 items-center text-[0.95rem] font-medium transition-colors";

export default async function Footer() {
	const settings = await getSettings().catch(() => ({ siteName: "KetaLearn" }));

	return (
		<footer className="mx-auto w-full max-w-[1440px] px-4 pb-8 sm:px-6 lg:px-10">
			<HideOnDenemeler>
				<section
					aria-labelledby="footer-cta"
					className="bg-primary text-primary-foreground relative isolate flex flex-col gap-6 overflow-hidden rounded-3xl p-8 sm:p-10 md:flex-row md:items-center md:justify-between lg:px-12"
				>
					{/* Two soft rings for depth; decorative only. */}
					<span
						aria-hidden="true"
						className="border-primary-foreground/15 absolute -top-24 -right-16 -z-10 size-72 rounded-full border-[40px]"
					/>
					<span
						aria-hidden="true"
						className="bg-accent/25 absolute -bottom-20 left-1/3 -z-10 size-48 rounded-full blur-3xl"
					/>
					<div className="flex flex-col gap-2">
						<h2
							id="footer-cta"
							className="font-display text-2xl font-extrabold tracking-[-0.02em] text-balance sm:text-3xl"
						>
							Bugün bir deneme çöz, eksiğini gör.
						</h2>
						<p className="text-primary-foreground/90 text-base sm:text-lg">
							Ücretsiz, kayıt gerekmez. Bitirince netin ve konu raporun hazır.
						</p>
					</div>
					<Link
						href="/deneme-sinavlari"
						className="bg-accent text-accent-foreground group inline-flex h-14 shrink-0 items-center gap-2.5 self-start rounded-full px-7 text-base font-semibold shadow-[0_14px_30px_-14px_rgb(15_23_42/0.6)] transition-transform hover:-translate-y-0.5 md:self-auto"
					>
						Denemeye başla
						<ArrowRight
							className="size-5 transition-transform group-hover:translate-x-1"
							aria-hidden="true"
						/>
					</Link>
				</section>
			</HideOnDenemeler>

			<div className="mt-14 grid grid-cols-2 gap-x-6 gap-y-10 border-b pb-10 sm:grid-cols-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:gap-8">
				<div className="col-span-2 flex flex-col gap-5 sm:col-span-3 lg:col-span-1">
					<Link
						href="/"
						className="flex w-fit shrink-0 items-center gap-2.5 rounded-xl"
						aria-label="KetaLearn ana sayfa"
					>
						<BrandMark className="size-8" />
						<span className="font-display text-lg font-extrabold tracking-[-0.03em]">
							{settings.siteName}
						</span>
					</Link>
					<p className="text-muted-foreground max-w-xs text-[0.95rem] leading-relaxed">
						5–12. sınıf öğrencileri için ücretsiz konu anlatımları, deneme sınavları ve konu bazlı
						raporlar.
					</p>
					<p className="text-muted-foreground max-w-xs text-sm leading-relaxed">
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
							<InstagramIcon className="size-4" />
						</Link>
						<Link
							href={SOCIAL_LINKS.youtube}
							aria-label="KetaLearn YouTube kanalı (yeni sekmede açılır)"
							className={socialClass}
							target="_blank"
							rel="noopener noreferrer"
						>
							<YoutubeIcon className="size-4" />
						</Link>
					</div>
				</div>

				{linkGroups.map((group) => (
					<nav key={group.title} aria-labelledby={`footer-${group.title}`}>
						<h2 id={`footer-${group.title}`} className="mb-2 text-sm font-bold">
							{group.title}
						</h2>
						<ul>
							{group.links.map((link) => (
								<li key={link.href}>
									<Link href={link.href} className={linkClass}>
										{link.name}
									</Link>
								</li>
							))}
						</ul>
					</nav>
				))}

				<nav aria-labelledby="footer-yasal">
					<h2 id="footer-yasal" className="mb-2 text-sm font-bold">
						Yasal
					</h2>
					<ul>
						{legalLinks.map((link) => (
							<li key={link.href}>
								<Link href={link.href} className={linkClass}>
									{link.name}
								</Link>
							</li>
						))}
						<li>
							<CookiePreferencesButton className={`${linkClass} cursor-pointer`} />
						</li>
					</ul>
				</nav>
			</div>

			<p className="text-muted-foreground pt-6 text-sm">
				© {new Date().getFullYear()} {settings.siteName}. Tüm hakları saklıdır.
			</p>
		</footer>
	);
}
