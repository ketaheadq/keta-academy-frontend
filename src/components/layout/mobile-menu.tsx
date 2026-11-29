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
				className="text-foreground hover:bg-secondary hover:border-border relative flex size-10 items-center justify-center rounded-full border border-transparent transition-colors lg:hidden"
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
						initial={{ opacity: 0, y: -16 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -16 }}
						transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
						className="bg-card fixed inset-x-0 top-[92px] z-50 border-b shadow-2xl lg:hidden"
					>
						<div className="max-h-[calc(100dvh-92px)] overflow-y-auto overscroll-contain px-5 py-6 sm:px-6">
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
											className="text-foreground hover:bg-secondary flex items-center gap-4 rounded-xl px-3 py-3 text-xl font-semibold tracking-[-0.03em]"
										>
											<span className="text-muted-foreground font-mono text-[0.62rem]">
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
