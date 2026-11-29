import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { InstagramIcon, YoutubeIcon } from "@/components/ui/brand-icons";
import { BrandMark } from "@/components/ui/brand-mark";
import { getBlogs, getSettings, getSubjects } from "@/lib/strapi";

const supportLinks = [
	{ name: "Sıkça Sorulan Sorular", href: "/sikca-sorulan-sorular" },
	{ name: "İletişim", href: "/iletisim" },
	{ name: "Gizlilik Politikası", href: "/gizlilik-politikasi" },
	{ name: "Hizmet Şartları", href: "/hizmet-sartlari" },
];

export default async function Footer() {
	const [settings, subjects, blogs] = await Promise.all([
		getSettings().catch(() => ({ siteName: "KetaLearn" })),
		getSubjects().catch(() => []),
		getBlogs().catch(() => []),
	]);
	const footerSubjects = subjects.slice(0, 5);
	const popularBlogs = blogs.filter((blog) => blog.isPopular).slice(0, 4);

	return (
		<footer className="bg-[#171a15] text-[#f7f9f2]">
			<div className="mx-auto max-w-[1440px] px-4 pt-14 sm:px-6 sm:pt-20 lg:px-10">
				<div className="grid gap-12 border-b border-white/15 pb-14 lg:grid-cols-[1.4fr_0.8fr_1fr_0.8fr] lg:gap-10">
					<section>
						<Link href="/" className="inline-flex items-center gap-3">
							<BrandMark />
							<span className="text-2xl font-extrabold tracking-[-0.05em]">
								{settings.siteName}
							</span>
						</Link>
						<p className="mt-5 max-w-sm text-sm leading-relaxed text-white/60">
							Ücretsiz dersler, deneme sınavları ve net bir öğrenme rotası. Kendi hızında ilerle,
							ilerlemeni gör.
						</p>
						<Link
							href="/kurslar"
							className="mt-7 inline-flex items-center gap-2 border-b border-[#c9f66f] pb-1 text-sm font-semibold text-[#c9f66f]"
						>
							Öğrenmeye başla <ArrowUpRight className="size-4" aria-hidden="true" />
						</Link>
					</section>

					{footerSubjects.length > 0 && (
						<nav>
							<h2 className="font-mono text-[0.65rem] tracking-[0.18em] text-white/60 uppercase">
								Konular
							</h2>
							<ul className="mt-5 space-y-3">
								{footerSubjects.map((subject) => (
									<li key={subject.slug}>
										<Link
											href={`/konular/${subject.slug}`}
											className="text-sm text-white/70 transition-colors hover:text-[#c9f66f]"
										>
											{subject.title}
										</Link>
									</li>
								))}
							</ul>
						</nav>
					)}

					<nav>
						<h2 className="font-mono text-[0.65rem] tracking-[0.18em] text-white/60 uppercase">
							Popüler yazılar
						</h2>
						<ul className="mt-5 space-y-3">
							{popularBlogs.map((blog) => (
								<li key={blog.slug}>
									<Link
										href={`/sayfalar/${blog.page?.slug}/${blog.slug}`}
										className="line-clamp-2 text-sm text-white/70 transition-colors hover:text-[#c9f66f]"
									>
										{blog.title}
									</Link>
								</li>
							))}
						</ul>
					</nav>

					<nav>
						<h2 className="font-mono text-[0.65rem] tracking-[0.18em] text-white/60 uppercase">
							Destek
						</h2>
						<ul className="mt-5 space-y-3">
							{supportLinks.map((link) => (
								<li key={link.href}>
									<Link
										href={link.href}
										className="text-sm text-white/70 transition-colors hover:text-[#c9f66f]"
									>
										{link.name}
									</Link>
								</li>
							))}
						</ul>
					</nav>
				</div>

				<div className="flex flex-col gap-6 py-8 sm:flex-row sm:items-center sm:justify-between">
					<p className="text-xs text-white/60">
						© {new Date().getFullYear()} {settings.siteName}. Tüm hakları saklıdır.
					</p>
					<div className="flex items-center gap-2">
						<Link
							href="https://www.instagram.com/keta.akademi/"
							aria-label="KetaLearn Instagram sayfası (yeni sekmede açılır)"
							className="flex size-10 items-center justify-center rounded-full border border-white/15 text-white/60 transition-colors hover:border-[#c9f66f] hover:text-[#c9f66f]"
							target="_blank"
							rel="noopener noreferrer"
						>
							<InstagramIcon className="size-4" />
						</Link>
						<Link
							href="https://www.youtube.com/@ketalearn"
							aria-label="KetaLearn YouTube kanalı (yeni sekmede açılır)"
							className="flex size-10 items-center justify-center rounded-full border border-white/15 text-white/60 transition-colors hover:border-[#c9f66f] hover:text-[#c9f66f]"
							target="_blank"
							rel="noopener noreferrer"
						>
							<YoutubeIcon className="size-4" />
						</Link>
					</div>
				</div>

				<p
					aria-hidden="true"
					className="truncate border-t border-white/10 pt-5 pb-6 text-[clamp(4rem,14vw,13rem)] leading-none font-extrabold tracking-[-0.08em] text-white/35"
				>
					KETALEARN
				</p>
			</div>
		</footer>
	);
}
