import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { BrandMark } from "@/components/ui/brand-mark";
import { pages } from "@/lib/navbar-page-links";
import { getPageCategories, getSettings } from "@/lib/strapi";
import AuthSection from "./auth-section";
import DesktopDropdown from "./desktop-dropdown";
import MobileMenu from "./mobile-menu";

const TICKER = [
	"Öğren",
	"Dene",
	"İlerle",
	"Ücretsiz deneme sınavları",
	"Konu bazlı analiz",
	"Kendi hızında dersler",
	"Veli raporu",
];

function Ticker() {
	// Rendered twice so the -50% marquee loop is seamless.
	const items = [...TICKER, ...TICKER];
	return (
		<div className="relative h-7 overflow-hidden border-b border-white/10 bg-[var(--color-ink)] text-[var(--color-bone)]">
			<div className="marquee-mask absolute inset-0 flex items-center">
				<div className="animate-marquee flex shrink-0 items-center gap-8 pr-8 whitespace-nowrap motion-reduce:animate-none">
					{items.map((item, index) => (
						<span
							// biome-ignore lint/suspicious/noArrayIndexKey: the list is duplicated on purpose, so text alone is not unique.
							key={`${item}-${index}`}
							className="flex items-center gap-8 font-mono text-[0.6rem] tracking-[0.22em] text-white/70 uppercase"
						>
							{item}
							<span className="size-1 rounded-full bg-[var(--color-lime)] shadow-[0_0_8px_var(--color-lime)]" />
						</span>
					))}
				</div>
			</div>
			<Link
				href="/deneme-sinavlari"
				className="absolute inset-y-0 right-0 hidden items-center gap-1.5 bg-[var(--color-lime)] px-4 font-mono text-[0.6rem] font-semibold tracking-[0.16em] text-[var(--color-ink)] uppercase transition-[padding] hover:pr-5 sm:flex"
			>
				Ücretsiz denemeler <ArrowUpRight className="size-3" aria-hidden="true" />
			</Link>
		</div>
	);
}

export default async function Navbar() {
	const [settings, pageCategories] = await Promise.all([
		getSettings().catch(() => ({ siteName: "KetaLearn" })),
		getPageCategories().catch(() => []),
	]);

	return (
		<header className="sticky top-0 z-50">
			<Ticker />
			<div className="pointer-events-none px-3 pt-3 sm:px-5 lg:px-8">
				<div className="glass-strong pointer-events-auto relative mx-auto flex h-[60px] max-w-[1400px] items-center justify-between rounded-full py-2 pr-2 pl-3 sm:pl-4">
					<Link
						href="/"
						className="group flex items-center gap-2.5 rounded-full pr-2"
						aria-label="KetaLearn ana sayfa"
					>
						<BrandMark className="transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 group-hover:rotate-[-8deg]" />
						<span className="font-display text-[1.05rem] font-semibold tracking-[-0.04em]">
							{settings.siteName}
						</span>
						<span className="border-electric/30 text-electric hidden rounded-full border px-1.5 py-0.5 font-mono text-[0.5rem] tracking-[0.18em] uppercase sm:inline">
							OS 27
						</span>
					</Link>

					<nav
						className="bg-foreground/[0.04] hidden min-w-0 items-center gap-0.5 rounded-full p-1 lg:flex"
						aria-label="Ana menü"
					>
						{pages.map((page) => (
							<Link
								key={page.id}
								href={page.href}
								className="text-muted-foreground hover:text-foreground hover:bg-card rounded-full px-4 py-2 text-[0.82rem] font-semibold transition-[color,background-color,box-shadow] hover:shadow-[0_4px_14px_-6px_rgb(0_0_0/0.25)]"
							>
								{page.displayName}
							</Link>
						))}
						{pageCategories.map((category) => (
							<DesktopDropdown key={category.id} category={category} />
						))}
					</nav>

					<div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
						<div className="hidden lg:block">
							<AuthSection />
						</div>
						<ThemeToggle />
						<MobileMenu pageCategories={pageCategories} />
					</div>
				</div>
			</div>
		</header>
	);
}
