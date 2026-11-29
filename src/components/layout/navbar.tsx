import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { BrandMark } from "@/components/ui/brand-mark";
import { pages } from "@/lib/navbar-page-links";
import { getPageCategories, getSettings } from "@/lib/strapi";
import AuthSection from "./auth-section";
import DesktopDropdown from "./desktop-dropdown";
import MobileMenu from "./mobile-menu";

export default async function Navbar() {
	const [settings, pageCategories] = await Promise.all([
		getSettings().catch(() => ({ siteName: "KetaLearn" })),
		getPageCategories().catch(() => []),
	]);

	return (
		<header className="sticky top-0 z-50">
			<div className="bg-primary text-primary-foreground">
				<div className="mx-auto flex h-7 max-w-[1440px] items-center justify-center px-4 sm:justify-between sm:px-6 lg:px-10">
					<p className="font-mono text-[0.6rem] tracking-[0.14em] uppercase">
						Öğren. Dene. İlerle.
					</p>
					<Link
						href="/deneme-sinavlari"
						className="hidden min-h-6 items-center gap-1.5 px-2 font-mono text-[0.6rem] tracking-[0.12em] uppercase hover:underline sm:flex"
					>
						Ücretsiz denemeler <ArrowUpRight className="size-3" aria-hidden="true" />
					</Link>
				</div>
			</div>
			<div className="border-border bg-background/90 border-b backdrop-blur-xl">
				<div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-10">
					<Link
						href="/"
						className="group flex items-center gap-2.5"
						aria-label="KetaLearn ana sayfa"
					>
						<BrandMark className="transition-transform duration-300 group-hover:-rotate-6" />
						<span className="text-xl font-extrabold tracking-[-0.045em]">{settings.siteName}</span>
					</Link>

					<nav className="hidden min-w-0 items-center gap-1 lg:flex xl:gap-2" aria-label="Ana menü">
						{pages.map((page) => (
							<Link
								key={page.id}
								href={page.href}
								className="text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg px-3 py-2 text-[0.82rem] font-semibold transition-colors"
							>
								{page.displayName}
							</Link>
						))}
						{pageCategories.map((category) => (
							<DesktopDropdown key={category.id} category={category} />
						))}
					</nav>

					<div className="flex shrink-0 items-center gap-1 sm:gap-2">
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
