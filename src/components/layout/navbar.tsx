import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { BrandMark } from "@/components/ui/brand-mark";
import { pages } from "@/lib/navbar-page-links";
import { getPageCategories, getSettings } from "@/lib/strapi";
import AuthSection from "./auth-section";
import DesktopDropdown from "./desktop-dropdown";
import MobileMenu from "./mobile-menu";
import { SiteSearch } from "./site-search";

export default async function Navbar() {
	const [settings, pageCategories] = await Promise.all([
		getSettings().catch(() => ({ siteName: "KetaLearn" })),
		getPageCategories().catch(() => []),
	]);

	return (
		<header className="bg-card/95 sticky top-0 z-50 border-b backdrop-blur">
			<div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 sm:px-6 lg:gap-6 lg:px-10">
				<Link
					href="/"
					className="flex shrink-0 items-center gap-2.5"
					aria-label="KetaLearn ana sayfa"
				>
					<BrandMark />
					<span className="font-display text-xl font-extrabold tracking-[-0.03em]">
						{settings.siteName}
					</span>
				</Link>

				<SiteSearch id="site-search" className="hidden max-w-md min-w-36 grow md:block" />

				<nav className="hidden shrink-0 items-center gap-0.5 lg:flex" aria-label="Ana menü">
					{pages.map((page) => (
						<Link
							key={page.id}
							href={page.href}
							className="hover:bg-secondary rounded-lg px-3 py-2.5 text-[0.95rem] font-semibold whitespace-nowrap transition-colors"
						>
							{page.displayName}
						</Link>
					))}
					{pageCategories.map((category) => (
						<DesktopDropdown key={category.id} category={category} />
					))}
				</nav>

				<div className="ml-auto flex shrink-0 items-center gap-1.5">
					<div className="hidden lg:block">
						<AuthSection />
					</div>
					<ThemeToggle />
					<MobileMenu pageCategories={pageCategories} />
				</div>
			</div>
		</header>
	);
}
