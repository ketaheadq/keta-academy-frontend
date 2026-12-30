import Link from "next/link";
import { PuanRozeti } from "@/components/features/puan/puan-rozeti";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { BrandMark } from "@/components/ui/brand-mark";
import { toBlogSummary } from "@/lib/blog";
import { getNewestBlogs, getPageCategories, getSettings } from "@/lib/content";
import AuthSection from "./auth-section";
import DesktopDropdown from "./desktop-dropdown";
import MobileMenu from "./mobile-menu";
import { NavLinks } from "./nav-links";
import { SiteSearch } from "./site-search";

/** The blog menu shows the newest four; a few more, in case another category has posts too. */
const MENU_POSTS = 6;

export default async function Navbar() {
	const [settings, pageCategories, newest] = await Promise.all([
		getSettings().catch(() => ({ siteName: "KetaLearn" })),
		getPageCategories().catch(() => []),
		getNewestBlogs(MENU_POSTS).catch(() => []),
	]);
	const latest = newest.map((blog) => toBlogSummary(blog));

	return (
		<header className="site-header sticky top-0 z-50">
			<div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:gap-5 lg:px-10">
				<Link
					href="/"
					className="wiggle-host flex shrink-0 items-center gap-2.5 rounded-xl"
					aria-label="KetaLearn ana sayfa"
				>
					<BrandMark className="wiggle" />
					<span className="font-display text-xl font-extrabold tracking-[-0.03em]">
						{settings.siteName}
					</span>
				</Link>

				<nav className="hidden shrink-0 items-center gap-0.5 lg:flex" aria-label="Ana menü">
					<NavLinks hasTopics={pageCategories.length > 0} />
					{pageCategories.map((category) => (
						<DesktopDropdown key={category.id} category={category} latest={latest} />
					))}
				</nav>

				<div className="ml-auto flex min-w-0 items-center justify-end gap-1.5 sm:gap-2">
					<SiteSearch
						id="site-search"
						size="nav"
						hotkey
						className="hidden md:block md:w-64 lg:w-10 xl:w-64 2xl:w-72"
					/>
					<span aria-hidden="true" className="bg-border mx-1 hidden h-6 w-px lg:block" />
					<PuanRozeti className="hidden sm:inline-flex lg:hidden xl:inline-flex" />
					<div className="hidden lg:block">
						<AuthSection />
					</div>
					<ThemeToggle />
					<MobileMenu pageCategories={pageCategories} latest={latest} />
				</div>
			</div>
		</header>
	);
}
