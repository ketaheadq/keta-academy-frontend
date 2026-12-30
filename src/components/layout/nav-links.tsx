"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActivePage, menuPages, navItemClass } from "@/lib/navbar-page-links";

/** The fixed desktop menu items; the current page is marked for sighted and screen reader users. */
export function NavLinks({ hasTopics }: Readonly<{ hasTopics: boolean }>) {
	const pathname = usePathname();
	return menuPages(hasTopics).map((page) => (
		<Link
			key={page.id}
			href={page.href}
			aria-current={isActivePage(pathname, page) ? "page" : undefined}
			className={navItemClass}
		>
			{page.displayName}
		</Link>
	));
}
