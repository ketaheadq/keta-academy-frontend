interface Ipages {
	id: string;
	href: string;
	displayName: string;
	/** Other paths that belong to this item, so it shows as the current page there too. */
	match?: string[];
}

export const pages: Ipages[] = [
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
		displayName: "Grup Dersleri",
		href: "/programlar",
		id: "programlar",
	},
	{
		displayName: "Özel Ders",
		href: "/ozel-ders",
		id: "ozel-ders",
	},
];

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
