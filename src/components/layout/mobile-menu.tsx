"use client";

import { ChevronDown, Menu, X } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { pages } from "@/lib/navbar-page-links";
import type { StrapiPageCategory } from "@/lib/strapi";
import AuthSection from "./auth-section";

interface MobileMenuProps {
	pageCategories: StrapiPageCategory[];
}

const linkRow = {
	hidden: { opacity: 0, x: -14 },
	shown: { opacity: 1, x: 0, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] as const } },
	exit: { opacity: 0, transition: { duration: 0.1 } },
};

export default function MobileMenu({ pageCategories }: Readonly<MobileMenuProps>) {
	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
	const [openCategory, setOpenCategory] = useState<number | null>(null);

	const closeMobileMenu = useCallback(() => {
		setIsMobileMenuOpen(false);
		setOpenCategory(null);
		document.body.style.overflow = "";
	}, []);

	const toggleMobileMenu = useCallback(() => {
		setIsMobileMenuOpen((current) => {
			const next = !current;
			document.body.style.overflow = next ? "hidden" : "";
			if (!next) setOpenCategory(null);
			return next;
		});
	}, []);

	useEffect(() => {
		const handleEscape = (event: KeyboardEvent) => {
			if (event.key === "Escape" && isMobileMenuOpen) closeMobileMenu();
		};
		document.addEventListener("keydown", handleEscape);
		return () => document.removeEventListener("keydown", handleEscape);
	}, [isMobileMenuOpen, closeMobileMenu]);

	useEffect(
		() => () => {
			document.body.style.overflow = "";
		},
		[],
	);

	return (
		<>
			<button
				type="button"
				onClick={toggleMobileMenu}
				className="text-foreground bg-foreground/[0.06] hover:bg-foreground/10 relative flex size-10 items-center justify-center rounded-full transition-colors lg:hidden"
				aria-label={isMobileMenuOpen ? "Menüyü kapat" : "Menüyü aç"}
				aria-expanded={isMobileMenuOpen}
				aria-controls="mobile-navigation"
			>
				<AnimatePresence mode="wait" initial={false}>
					{isMobileMenuOpen ? (
						<m.span
							key="close"
							className="absolute inset-0 flex items-center justify-center"
							initial={{ opacity: 0, rotate: -90 }}
							animate={{ opacity: 1, rotate: 0 }}
							exit={{ opacity: 0, rotate: 90 }}
							transition={{ duration: 0.16 }}
						>
							<X className="size-5" />
						</m.span>
					) : (
						<m.span
							key="open"
							className="absolute inset-0 flex items-center justify-center"
							initial={{ opacity: 0, rotate: 90 }}
							animate={{ opacity: 1, rotate: 0 }}
							exit={{ opacity: 0, rotate: -90 }}
							transition={{ duration: 0.16 }}
						>
							<Menu className="size-5" />
						</m.span>
					)}
				</AnimatePresence>
			</button>

			<AnimatePresence>
				{isMobileMenuOpen && (
					<m.div
						id="mobile-navigation"
						key="panel"
						initial={{ opacity: 0, y: -16, scale: 0.98 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: -12, scale: 0.98 }}
						transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
						className="bg-popover/95 holo-edge fixed inset-x-3 top-[108px] z-50 overflow-hidden rounded-3xl border shadow-[0_40px_100px_-20px_rgb(0_0_0/0.6)] backdrop-blur-2xl sm:inset-x-5 lg:hidden"
					>
						<div className="max-h-[calc(100dvh-124px)] overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
							<m.nav
								className="space-y-1"
								variants={{
									hidden: {},
									shown: { transition: { staggerChildren: 0.035, delayChildren: 0.04 } },
								}}
								initial="hidden"
								animate="shown"
								exit="exit"
								aria-label="Mobil menü"
							>
								{pages.map((page, index) => (
									<m.div key={page.id} variants={linkRow}>
										<Link
											href={page.href}
											onClick={closeMobileMenu}
											className="text-foreground hover:bg-foreground/[0.05] font-display flex items-center gap-4 rounded-2xl px-3 py-3.5 text-xl font-semibold tracking-[-0.03em]"
										>
											<span className="text-electric font-mono text-[0.62rem]">
												{String(index + 1).padStart(2, "0")}
											</span>
											{page.displayName}
										</Link>
									</m.div>
								))}

								{pageCategories.map((category) => {
									const isOpen = openCategory === category.id;
									return (
										<m.div
											key={category.id}
											variants={linkRow}
											className="border-border border-b last:border-0"
										>
											<button
												type="button"
												onClick={() => setOpenCategory(isOpen ? null : category.id)}
												className="text-foreground focus:ring-ring flex w-full items-center justify-between rounded-xl px-3 py-3 text-lg font-semibold focus:ring-1 focus:outline-none"
												aria-expanded={isOpen}
												aria-controls={`mobile-submenu-${category.id}`}
											>
												<span>{category.title}</span>
												<ChevronDown
													className={`size-4 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
													aria-hidden="true"
												/>
											</button>

											<div
												id={`mobile-submenu-${category.id}`}
												inert={!isOpen}
												className={`border-border ml-6 grid overflow-hidden border-l pl-4 transition-[grid-template-rows,opacity] duration-300 ease-out ${
													isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
												}`}
											>
												<div className="min-h-0 space-y-1 py-1">
													{category.pages.map((page) => (
														<Link
															key={page.id}
															href={`/sayfalar/${page.slug}`}
															onClick={closeMobileMenu}
															className="dropdown-item text-muted-foreground block rounded-lg py-2.5 pr-3 pl-4 text-sm"
														>
															{page.title}
														</Link>
													))}
												</div>
											</div>
										</m.div>
									);
								})}
							</m.nav>

							<m.div variants={linkRow} className="border-border mt-6 border-t pt-5">
								<AuthSection mobile onNavigate={closeMobileMenu} />
							</m.div>
						</div>
					</m.div>
				)}
			</AnimatePresence>
		</>
	);
}
