"use client";

import { ChevronDown } from "lucide-react";
import { m } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { isActivePath, navItemClass } from "@/lib/navbar-page-links";
import type { StrapiPageCategory } from "@/lib/strapi";

interface DesktopDropdownProps {
	category: StrapiPageCategory;
}

/** Closing is delayed so moving the pointer across the gap to the panel does not dismiss it. */
const CLOSE_DELAY_MS = 140;

export default function DesktopDropdown({ category }: Readonly<DesktopDropdownProps>) {
	const [open, setOpen] = useState(false);
	const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const menuId = useId();
	const pathname = usePathname();
	const hasCurrentPage = category.pages.some((page) =>
		isActivePath(pathname, `/sayfalar/${page.slug}`),
	);

	const keepOpen = () => {
		clearTimeout(closeTimer.current);
		setOpen(true);
	};
	const scheduleClose = () => {
		closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
	};

	useEffect(() => () => clearTimeout(closeTimer.current), []);

	useEffect(() => {
		if (!open) return;
		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			setOpen(false);
			triggerRef.current?.focus();
		};
		document.addEventListener("keydown", closeOnEscape);
		return () => document.removeEventListener("keydown", closeOnEscape);
	}, [open]);

	return (
		<div className="relative">
			<button
				ref={triggerRef}
				type="button"
				aria-expanded={open}
				aria-haspopup="menu"
				aria-controls={menuId}
				// Hover and focus open the menu too, so a toggling click would shut it again at once
				// (and a tap, which focuses and then clicks, would never open it). Escape, moving
				// away or focusing elsewhere closes it.
				onClick={keepOpen}
				onMouseEnter={keepOpen}
				onMouseLeave={scheduleClose}
				onFocus={keepOpen}
				onBlur={scheduleClose}
				data-active={hasCurrentPage}
				className={`${navItemClass} aria-expanded:bg-secondary aria-expanded:text-foreground`}
			>
				<span>{category.title}</span>
				<m.span
					animate={{ rotate: open ? 180 : 0 }}
					transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
					aria-hidden="true"
					className="flex"
				>
					<ChevronDown className="size-4 opacity-70" />
				</m.span>
			</button>
			{/* Always rendered, so the links are in the server HTML for crawlers; closed, the panel is
			    invisible and inert. The visibility transition keeps it shown while it fades out. */}
			<div
				id={menuId}
				role="menu"
				tabIndex={-1}
				inert={!open}
				data-open={open}
				onMouseEnter={keepOpen}
				onMouseLeave={scheduleClose}
				onFocus={keepOpen}
				onBlur={(e) => {
					if (!e.currentTarget.contains(e.relatedTarget as Node | null)) scheduleClose();
				}}
				onKeyDown={(e) => {
					if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
					const items = Array.from(
						e.currentTarget.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]'),
					);
					if (items.length === 0) return;
					e.preventDefault();
					const currentIndex = items.indexOf(document.activeElement as HTMLAnchorElement);
					let nextIndex: number;
					if (e.key === "Home") nextIndex = 0;
					else if (e.key === "End") nextIndex = items.length - 1;
					else if (e.key === "ArrowDown") nextIndex = (currentIndex + 1) % items.length;
					else nextIndex = (currentIndex - 1 + items.length) % items.length;
					items[nextIndex]?.focus();
				}}
				className="bg-popover text-popover-foreground invisible absolute top-full left-0 z-50 mt-2 w-64 -translate-y-2 overflow-hidden rounded-2xl border p-1.5 opacity-0 shadow-[var(--shadow-float)] transition-[opacity,translate,visibility] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] data-[open=true]:visible data-[open=true]:translate-y-0 data-[open=true]:opacity-100 motion-reduce:transition-none"
			>
				<div className="py-1">
					{category.pages.map((page) => (
						<Link
							key={`page-${page.id}`}
							role="menuitem"
							href={`/sayfalar/${page.slug}`}
							aria-current={isActivePath(pathname, `/sayfalar/${page.slug}`) ? "page" : undefined}
							onClick={() => setOpen(false)}
							className="dropdown-item aria-[current=page]:text-primary block rounded-lg px-3 py-2.5 text-[0.95rem] font-medium"
						>
							{page.title}
						</Link>
					))}
				</div>
				<div className="border-t px-1 pt-1.5">
					<Link
						role="menuitem"
						href="/sayfalar"
						onClick={() => setOpen(false)}
						className="dropdown-item text-primary block rounded-lg px-2 py-2 text-sm font-semibold"
					>
						Tümünü gör →
					</Link>
				</div>
			</div>
		</div>
	);
}
