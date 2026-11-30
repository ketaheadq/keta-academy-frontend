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
		<footer className="px-3 pb-3 sm:px-5 lg:px-8">
			<div className="console holo-edge relative mx-auto max-w-[1400px] overflow-hidden rounded-[2rem] px-5 pt-14 sm:rounded-[2.5rem] sm:px-10 sm:pt-20 lg:px-14">
				<div
					aria-hidden="true"
					className="pointer-events-none absolute -right-20 -bottom-40 size-[36rem] rounded-full bg-[radial-gradient(circle,rgb(201_246_111/0.22),transparent_65%)] blur-3xl"
				/>
				<div className="relative grid gap-12 border-b border-white/10 pb-14 lg:grid-cols-[1.4fr_0.8fr_1fr_0.8fr] lg:gap-10">
					<section>
						<Link href="/" className="inline-flex items-center gap-3">
							<BrandMark />
							<span className="font-display text-2xl font-semibold tracking-[-0.05em]">
								{settings.siteName}
							</span>
						</Link>
						<p className="mt-5 max-w-sm text-sm leading-relaxed text-white/60">
							Ücretsiz dersler, deneme sınavları ve net bir öğrenme rotası. Kendi hızında ilerle,
							ilerlemeni gör.
						</p>
						<Link
							href="/kurslar"
							className="mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-[#c9f66f] px-5 text-sm font-semibold text-[#171a15] shadow-[0_10px_36px_-8px_rgb(201_246_111/0.6)] transition-transform hover:-translate-y-0.5"
						>
							Öğrenmeye başla <ArrowUpRight className="size-4" aria-hidden="true" />
						</Link>
					</section>

					{footerSubjects.length > 0 && (
						<nav>
							<h2 className="font-mono text-[0.6rem] tracking-[0.22em] text-[#c9f66f]/80 uppercase">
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
						<h2 className="font-mono text-[0.6rem] tracking-[0.22em] text-[#c9f66f]/80 uppercase">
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
						<h2 className="font-mono text-[0.6rem] tracking-[0.22em] text-[#c9f66f]/80 uppercase">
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

				<div className="relative flex flex-col gap-6 py-8 sm:flex-row sm:items-center sm:justify-between">
					<p className="text-xs text-white/60">
						© {new Date().getFullYear()} {settings.siteName}. Tüm hakları saklıdır.
					</p>
					<div className="flex items-center gap-2">
						<Link
							href="https://www.instagram.com/keta.akademi/"
							aria-label="KetaLearn Instagram sayfası (yeni sekmede açılır)"
							className="flex size-11 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/70 transition-[color,border-color,box-shadow] hover:border-[#c9f66f] hover:text-[#c9f66f] hover:shadow-[0_0_24px_-4px_rgb(201_246_111/0.6)]"
							target="_blank"
							rel="noopener noreferrer"
						>
							<InstagramIcon className="size-4" />
						</Link>
						<Link
							href="https://www.youtube.com/@ketalearn"
							aria-label="KetaLearn YouTube kanalı (yeni sekmede açılır)"
							className="flex size-11 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/70 transition-[color,border-color,box-shadow] hover:border-[#c9f66f] hover:text-[#c9f66f] hover:shadow-[0_0_24px_-4px_rgb(201_246_111/0.6)]"
							target="_blank"
							rel="noopener noreferrer"
						>
							<YoutubeIcon className="size-4" />
						</Link>
					</div>
				</div>
			</div>
		</footer>
	);
}
