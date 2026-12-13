"use client";

import { ExternalLink, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/app/admin/actions";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { BrandMark } from "@/components/ui/brand-mark";
import { cn } from "@/lib/utils";

export type AdminNavGroup = {
	group: string;
	items: { href: string; label: string; badge?: number }[];
};

const ITEM =
	"flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[0.9rem] leading-5 transition-colors";
const ITEM_IDLE = "text-foreground/85 hover:bg-muted hover:text-foreground";
const ITEM_ACTIVE = "bg-primary/10 text-primary font-semibold";
const FOOTER_ACTION =
	"text-muted-foreground hover:bg-muted hover:text-foreground flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors";

/** The panel's menu: a fixed column on desktop, a collapsible block under the top bar on mobile. */
export function AdminSidebar({ groups }: Readonly<{ groups: AdminNavGroup[] }>) {
	const pathname = usePathname();
	const [open, setOpen] = useState(false);
	const close = () => setOpen(false);
	// The current page is the menu entry with the longest address the page sits under, so
	// /admin/marketing/huni does not light up /admin/marketing as well.
	const current = groups
		.flatMap((group) => group.items.map((item) => item.href))
		.filter((href) => pathname === href || pathname.startsWith(`${href}/`))
		.sort((a, b) => b.length - a.length)[0];
	const isActive = (href: string) => href === current;
	return (
		<aside className="bg-sidebar border-b md:sticky md:top-0 md:flex md:h-screen md:w-72 md:shrink-0 md:flex-col md:border-r md:border-b-0">
			<div className="flex items-center justify-between gap-3 px-4 py-3 md:px-5 md:py-5">
				<Link href="/admin" onClick={close} className="flex items-center gap-3">
					<BrandMark className="size-9" />
					<span className="leading-tight">
						<span className="font-display block font-semibold">KetaLearn</span>
						<span className="text-muted-foreground block text-xs">Yönetim paneli</span>
					</span>
				</Link>
				<button
					type="button"
					onClick={() => setOpen((value) => !value)}
					aria-expanded={open}
					aria-controls="admin-menu"
					className="hover:bg-muted flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium md:hidden"
				>
					{open ? <X className="size-4" /> : <Menu className="size-4" />}
					Menü
				</button>
			</div>
			<div
				id="admin-menu"
				className={cn("md:flex md:min-h-0 md:flex-1 md:flex-col", open ? "block" : "max-md:hidden")}
			>
				<nav
					aria-label="Yönetim menüsü"
					className="space-y-5 overflow-y-auto px-3 pb-4 max-md:max-h-[65vh] md:flex-1"
				>
					<Link
						href="/admin"
						onClick={close}
						aria-current={pathname === "/admin" ? "page" : undefined}
						className={cn(ITEM, "justify-start", pathname === "/admin" ? ITEM_ACTIVE : ITEM_IDLE)}
					>
						<LayoutDashboard className="size-4" aria-hidden="true" />
						Genel bakış
					</Link>
					{groups.map(({ group, items }) => (
						<div key={group}>
							<p className="text-muted-foreground px-3 pb-1.5 text-xs font-semibold tracking-wider uppercase">
								{group}
							</p>
							<ul className="space-y-0.5">
								{items.map((item) => (
									<li key={item.href}>
										<Link
											href={item.href}
											onClick={close}
											aria-current={isActive(item.href) ? "page" : undefined}
											className={cn(ITEM, isActive(item.href) ? ITEM_ACTIVE : ITEM_IDLE)}
										>
											<span className="truncate">{item.label}</span>
											{item.badge ? (
												<span className="bg-accent text-accent-foreground rounded-full px-2 py-0.5 text-xs font-bold tabular-nums">
													{item.badge}
												</span>
											) : null}
										</Link>
									</li>
								))}
							</ul>
						</div>
					))}
				</nav>
				<div className="flex items-center gap-1 border-t px-3 py-3">
					<a href="/" target="_blank" rel="noreferrer" className={cn(FOOTER_ACTION, "flex-1")}>
						<ExternalLink className="size-4" aria-hidden="true" />
						Siteyi aç
					</a>
					<ThemeToggle />
					<form action={signOut}>
						<button type="submit" className={FOOTER_ACTION}>
							<LogOut className="size-4" aria-hidden="true" />
							Çıkış
						</button>
					</form>
				</div>
			</div>
		</aside>
	);
}
