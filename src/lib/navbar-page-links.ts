import type { BlogSummary } from "./blog";
import type { CmsPageCategory } from "./cms";

interface Ipages {
	id: string;
	href: string;
	displayName: string;
	/** Other paths that belong to this item, so it shows as the current page there too. */
	match?: string[];
}

const pages: Ipages[] = [
	{
		displayName: "Dersler",
		href: "/kurslar",
		id: "dersler",
		match: ["/konular"],
	},
	{
		displayName: "Denemeler",
		href: "/deneme-sinavlari",
		id: "denemeler",
	},
	{
		displayName: "Hesaplama",
		href: "/hesaplama",
		id: "hesaplama",
	},
	{
		displayName: "Özel Ders",
		href: "/ozel-ders",
		id: "ozel-ders",
	},
];

const blog: Ipages = { displayName: "Blog", href: "/sayfalar", id: "blog" };

/**
 * The fixed menu items. The blog's own menu is built from its topics in the database; when those
 * can't be read, a plain link takes its place so the blog never drops out of the menu.
 */
export function menuPages(hasTopics: boolean): Ipages[] {
	return hasTopics ? pages : [...pages, blog];
}

/** The newest of `latest` that belong to one of the category's topics. */
export function latestPostsOf(
	category: CmsPageCategory,
	latest: BlogSummary[],
	count: number,
): BlogSummary[] {
	const topics = new Set(category.pages.map((page) => `/sayfalar/${page.slug}`));
	return latest.filter((post) => post.topic && topics.has(post.topic.href)).slice(0, count);
}

/** How many posts the category's topics hold together. */
export function postTotalOf(category: CmsPageCategory): number {
	return category.pages.reduce((total, page) => total + (page.postCount ?? 0), 0);
}

/** True when `pathname` is `href` itself or a page below it. */
export function isActivePath(pathname: string | null, href: string): boolean {
	if (!pathname) return false;
	return pathname === href || pathname.startsWith(`${href}/`);
}

/** True when `pathname` is the page of this menu item or one that belongs to it. */
export function isActivePage(pathname: string | null, page: Ipages): boolean {
	return [page.href, ...(page.match ?? [])].some((href) => isActivePath(pathname, href));
}

/** Desktop navigation item: a pill that turns blue for the current page. */
export const navItemClass =
	"text-foreground/75 hover:text-foreground hover:bg-secondary aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary data-[active=true]:bg-primary/10 data-[active=true]:text-primary flex items-center gap-1 rounded-full px-3.5 py-2 text-[0.95rem] font-semibold whitespace-nowrap transition-colors";
