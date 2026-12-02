import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CookiePreferencesButton } from "@/components/shared/feedback/cookie-preferences-button";
import { InstagramIcon, YoutubeIcon } from "@/components/ui/brand-icons";
import { BrandMark } from "@/components/ui/brand-mark";
import { getSettings } from "@/lib/strapi";

const siteLinks = [
	{ name: "Dersler", href: "/kurslar" },
	{ name: "Denemeler", href: "/deneme-sinavlari" },
	{ name: "Grup Dersleri", href: "/programlar" },
	{ name: "Özel Ders", href: "/ozel-ders" },
	{ name: "SSS", href: "/sikca-sorulan-sorular" },
	{ name: "İletişim", href: "/iletisim" },
];

const legalLinks = [
	{ name: "Gizlilik Politikası", href: "/gizlilik-politikasi" },
	{ name: "Hizmet Şartları", href: "/hizmet-sartlari" },
];

const socialClass =
	"hover:border-primary hover:text-primary flex size-11 items-center justify-center rounded-xl border transition-colors";

export default async function Footer() {
	const settings = await getSettings().catch(() => ({ siteName: "KetaLearn" }));

	return (
		<footer className="mx-auto w-full max-w-[1440px] px-4 pb-8 sm:px-6 lg:px-10">
			<section
				aria-labelledby="footer-cta"
				className="bg-primary text-primary-foreground flex flex-col gap-6 rounded-3xl p-8 sm:p-10 md:flex-row md:items-center md:justify-between lg:px-12"
			>
				<div className="flex flex-col gap-2">
					<h2
						id="footer-cta"
						className="font-display text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl"
					>
						Bugün bir deneme çöz, eksiğini gör.
					</h2>
					<p className="text-primary-foreground/90 text-base sm:text-lg">
						Ücretsiz, kayıt gerekmez. Bitirince netin ve konu raporun hazır.
					</p>
				</div>
				<Link
					href="/deneme-sinavlari"
					className="bg-accent text-accent-foreground inline-flex h-14 shrink-0 items-center gap-2.5 self-start rounded-2xl px-6 text-base font-semibold transition-transform hover:-translate-y-0.5 md:self-auto"
				>
					Denemeye başla
					<ArrowRight className="size-5" aria-hidden="true" />
				</Link>
			</section>

			<div className="mt-10 flex flex-col gap-6 border-b pb-8 lg:flex-row lg:items-center lg:gap-10">
				<Link
					href="/"
					className="flex shrink-0 items-center gap-2.5"
					aria-label="KetaLearn ana sayfa"
				>
					<BrandMark className="size-8" />
					<span className="font-display text-lg font-extrabold tracking-[-0.03em]">
						{settings.siteName}
					</span>
				</Link>
				<nav aria-label="Alt menü">
					<ul className="flex flex-wrap gap-x-6 gap-y-1">
						{siteLinks.map((link) => (
							<li key={link.href}>
								<Link
									href={link.href}
									className="hover:text-primary inline-flex min-h-11 items-center text-[0.95rem] font-medium transition-colors"
								>
									{link.name}
								</Link>
							</li>
						))}
					</ul>
				</nav>
				<div className="flex gap-2 lg:ml-auto">
					<Link
						href="https://www.instagram.com/keta.akademi/"
						aria-label="KetaLearn Instagram sayfası (yeni sekmede açılır)"
						className={socialClass}
						target="_blank"
						rel="noopener noreferrer"
					>
						<InstagramIcon className="size-4" />
					</Link>
					<Link
						href="https://www.youtube.com/@ketalearn"
						aria-label="KetaLearn YouTube kanalı (yeni sekmede açılır)"
						className={socialClass}
						target="_blank"
						rel="noopener noreferrer"
					>
						<YoutubeIcon className="size-4" />
					</Link>
				</div>
			</div>

			<div className="text-muted-foreground flex flex-col gap-3 pt-6 text-sm sm:flex-row sm:items-center sm:justify-between">
				<p>
					© {new Date().getFullYear()} {settings.siteName}. Tüm hakları saklıdır.
				</p>
				<ul className="flex flex-wrap gap-x-5">
					{legalLinks.map((link) => (
						<li key={link.href}>
							<Link
								href={link.href}
								className="hover:text-foreground inline-flex min-h-11 items-center"
							>
								{link.name}
							</Link>
						</li>
					))}
					<li>
						<CookiePreferencesButton className="hover:text-foreground inline-flex min-h-11 cursor-pointer items-center" />
					</li>
				</ul>
			</div>
		</footer>
	);
}
