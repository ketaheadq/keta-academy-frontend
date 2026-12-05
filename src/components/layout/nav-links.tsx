"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActivePage, navItemClass, pages } from "@/lib/navbar-page-links";

/** The fixed desktop menu items; the current page is marked for sighted and screen reader users. */
export function NavLinks() {
	const pathname = usePathname();
	return pages.map((page) => (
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
