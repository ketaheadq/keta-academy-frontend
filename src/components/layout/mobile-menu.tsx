"use client";

import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { PostAge } from "@/components/features/blog/post-age";
import type { BlogSummary } from "@/lib/blog";
import type { CmsPageCategory } from "@/lib/cms";
import {
	isActivePage,
	isActivePath,
	latestPostsOf,
	menuPages,
	postTotalOf,
} from "@/lib/navbar-page-links";
import AuthSection from "./auth-section";
import { SiteSearch } from "./site-search";
import { useBlogMenu } from "./use-blog-menu";

interface MobileMenuProps {
	pageCategories: CmsPageCategory[];
	/** The site's newest posts; each category shows the ones under its topics. */
	latest: BlogSummary[];
}

const LATEST_COUNT = 2;
const groupLabel =
	"text-muted-foreground pt-2 pb-1 pl-4 text-[0.7rem] font-semibold tracking-[0.08em] uppercase";

const linkRow = {
	hidden: { opacity: 0, x: -14 },
	shown: { opacity: 1, x: 0, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] as const } },
	exit: { opacity: 0, transition: { duration: 0.1 } },
};

export default function MobileMenu(props: Readonly<MobileMenuProps>) {
	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
	const menu = useBlogMenu(isMobileMenuOpen);
	const pageCategories = menu?.categories ?? props.pageCategories;
	const latest = menu?.latest ?? props.latest;
	const [openCategory, setOpenCategory] = useState<number | null>(null);
	const pathname = usePathname();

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
						className="bg-popover fixed inset-x-3 top-[76px] z-50 overflow-hidden rounded-3xl border shadow-[0_40px_100px_-30px_rgb(0_0_0/0.45)] sm:inset-x-5 lg:hidden"
					>
						<div className="max-h-[calc(100dvh-92px)] overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
							<SiteSearch id="mobile-site-search" className="mb-4 md:hidden" />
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
								{menuPages(pageCategories.length > 0).map((page) => (
									<m.div key={page.id} variants={linkRow}>
										<Link
											href={page.href}
											onClick={closeMobileMenu}
											aria-current={isActivePage(pathname, page) ? "page" : undefined}
											className="text-foreground hover:bg-secondary aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary font-display flex items-center rounded-2xl px-3 py-3.5 text-xl font-bold tracking-[-0.02em]"
										>
											{page.displayName}
										</Link>
									</m.div>
								))}

								{pageCategories.map((category) => {
									const isOpen = openCategory === category.id;
									const posts = latestPostsOf(category, latest, LATEST_COUNT);
									const postTotal = postTotalOf(category);
									return (
										<m.div
											key={category.id}
											variants={linkRow}
											className="border-border border-b last:border-0"
										>
											<button
												type="button"
												onClick={() => setOpenCategory(isOpen ? null : category.id)}
												className="text-foreground focus:ring-ring font-display flex w-full items-center justify-between rounded-2xl px-3 py-3.5 text-xl font-bold tracking-[-0.02em] focus:ring-1 focus:outline-none"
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
													{posts.length > 0 && <p className={groupLabel}>Son yazılar</p>}
													{posts.map((post) => (
														<Link
															key={post.id}
															href={post.href}
															onClick={closeMobileMenu}
															className="hover:bg-secondary block rounded-lg py-2 pr-3 pl-4"
														>
															<span className="line-clamp-2 text-[0.95rem] leading-snug font-semibold">
																{post.title}
															</span>
															<PostAge
																publishedAt={post.publishedAt}
																dateLabel={post.dateLabel}
																className="text-muted-foreground mt-0.5 block text-xs font-medium"
															/>
														</Link>
													))}
													{posts.length > 0 && <p className={groupLabel}>Konular</p>}
													{category.pages.map((page) => (
														<Link
															key={page.id}
															href={`/blog/${page.slug}`}
															onClick={closeMobileMenu}
															aria-current={
																isActivePath(pathname, `/blog/${page.slug}`) ? "page" : undefined
															}
															className="dropdown-item aria-[current=page]:text-primary flex items-baseline justify-between gap-3 rounded-lg py-2.5 pr-3 pl-4 text-base font-medium"
														>
															<span>{page.title}</span>
															{page.postCount ? (
																<>
																	<span
																		aria-hidden="true"
																		className="text-muted-foreground text-xs tabular-nums"
																	>
																		{page.postCount}
																	</span>
																	<span className="sr-only">, {page.postCount} yazı</span>
																</>
															) : null}
														</Link>
													))}
													<Link
														href="/blog"
														onClick={closeMobileMenu}
														className="text-primary hover:bg-secondary flex min-h-11 items-center gap-1.5 rounded-lg pr-3 pl-4 text-base font-semibold"
													>
														{postTotal > 0 ? `Tüm yazılar (${postTotal})` : "Tümünü gör"}
														<ArrowRight className="size-4" aria-hidden="true" />
													</Link>
												</div>
											</div>
										</m.div>
									);
								})}
							</m.nav>

							<m.div variants={linkRow} className="border-border mt-6 border-t pt-5">
								<AuthSection mobile onNavigate={closeMobileMenu} />
							</m.div>
							<m.div
								variants={linkRow}
								className="text-muted-foreground mt-4 flex flex-wrap gap-x-5 px-1 text-sm font-medium"
							>
								<Link
									href="/sikca-sorulan-sorular"
									onClick={closeMobileMenu}
									className="hover:text-foreground inline-flex min-h-11 items-center"
								>
									Sıkça sorulan sorular
								</Link>
								<Link
									href="/iletisim"
									onClick={closeMobileMenu}
									className="hover:text-foreground inline-flex min-h-11 items-center"
								>
									İletişim
								</Link>
							</m.div>
						</div>
					</m.div>
				)}
			</AnimatePresence>
		</>
	);
}
